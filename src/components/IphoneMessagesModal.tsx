import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight, ChevronUp, Copy, Mic, Plus, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatLocalPhoneCompact, normalizeMalawiPhone } from '../utils/security';

interface ThreadBubble {
  id: string;
  direction: 'incoming' | 'outgoing';
  body: string;
  timestamp: string;
  targetPhone?: string;
}

function renderIphoneSmsText(body: string): React.ReactNode {
  return body.split('\n').map((line, i) => {
    const parts = line.split(/(265\d{9}|\b\d{6,13}\b)/g);
    return (
      <div key={i}>
        {parts.map((part, j) =>
          /^(265\d{9}|\d{6,13})$/.test(part) ? (
            <span key={j} className="text-[#0A84FF] underline underline-offset-2">
              {part}
            </span>
          ) : (
            <React.Fragment key={j}>{part}</React.Fragment>
          )
        )}
      </div>
    );
  });
}

function formatLiveClock(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatFallbackSmsDate(timestamp: string): string {
  const parsed = new Date(timestamp.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return timestamp;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(parsed.getDate())}/${pad(parsed.getMonth() + 1)}/${parsed.getFullYear()} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}:00`;
}

export const IphoneMessagesModal: React.FC = () => {
  const {
    activeAccount,
    state,
    iphoneMessagesOpen,
    setIphoneMessagesOpen,
    showToast,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [outgoingReplies, setOutgoingReplies] = useState<ThreadBubble[]>([]);
  const [selectedBubble, setSelectedBubble] = useState<ThreadBubble | null>(null);
  const [showContactInfo, setShowContactInfo] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const threadMessages = useMemo<ThreadBubble[]>(() => {
    const mpambaNotifs = state.notifications.filter((n) =>
      n.title.startsWith('MPAMBA SMS to ')
    );

    const chronological: ThreadBubble[] = [];

    if (mpambaNotifs.length > 0) {
      const ordered = [...mpambaNotifs].reverse();
      for (const n of ordered) {
        chronological.push({
          id: n.id,
          direction: 'incoming',
          body: n.fullBody,
          timestamp: n.timestamp,
          targetPhone: n.title.replace('MPAMBA SMS to ', '').trim(),
        });
      }
    } else {
      // Fallback: reconstruct from any money_sent transactions
      const sentTxs = [...state.transactions]
        .filter((tx) => tx.category === 'money_sent')
        .reverse();

      for (const tx of sentTxs) {
        if (tx.smsMessages && tx.smsMessages.length > 0) {
          tx.smsMessages.forEach((sms, idx) => {
            chronological.push({
              id: `${tx.id}-${idx}`,
              direction: 'incoming',
              body: sms.body,
              timestamp: sms.timestamp,
              targetPhone: sms.to,
            });
          });
        } else {
          const smsTime = formatFallbackSmsDate(tx.timestamp);
          const amountMwk = tx.amount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
          const feeMwk = tx.fee.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
          const vatMwk = (tx.fee * 0.175).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
          const balMwk = state.walletBalance.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
          const destDigits = tx.recipient
            ? normalizeMalawiPhone(tx.recipient).replace(/^\+/, '')
            : tx.title;
          const senderName = (
            tx.sourceName ||
            activeAccount.holderName ||
            state.currentUser.fullName
          ).toUpperCase();

          chronological.push({
            id: `${tx.id}-sender`,
            direction: 'incoming',
            body: [
              `Sent ${amountMwk}MWK`,
              `to ${destDigits}`,
              `on ${smsTime}.`,
              `Fee:${feeMwk}MWK.`,
              `VAT: MWK${vatMwk}`,
              `Ref: ${tx.ref}`,
              `Bal: ${balMwk}MWK`,
            ].join('\n'),
            timestamp: smsTime,
            targetPhone: formatLocalPhoneCompact(activeAccount.phoneNumber),
          });
          chronological.push({
            id: `${tx.id}-receiver`,
            direction: 'incoming',
            body: [
              `You have recieved`,
              `${amountMwk}MWK`,
              `from ${senderName}`,
              `on ${smsTime}.`,
              `Ref: ${tx.ref}`,
              `Balance: ${amountMwk}MWK`,
            ].join('\n'),
            timestamp: smsTime,
            targetPhone: tx.recipient ? formatLocalPhoneCompact(tx.recipient) : destDigits,
          });
        }
      }
    }

    return [...chronological, ...outgoingReplies];
  }, [
    activeAccount.holderName,
    activeAccount.phoneNumber,
    outgoingReplies,
    state.currentUser.fullName,
    state.notifications,
    state.transactions,
    state.walletBalance,
  ]);

  useEffect(() => {
    if (!iphoneMessagesOpen) return;
    const id = window.requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [iphoneMessagesOpen, threadMessages.length]);

  if (!iphoneMessagesOpen) return null;

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setOutgoingReplies((prev) => [
      ...prev,
      {
        id: `out-${Date.now()}`,
        direction: 'outgoing',
        body: trimmed,
        timestamp: formatLiveClock(),
      },
    ]);
    setDraft('');
  };

  return (
    <div className="absolute inset-0 z-[80] bg-black text-white flex flex-col select-none">
      {/* Authentic iPhone dark-mode status bar matching PHOTO-2026-12-13-13-19-37_86a5842f.jpg */}
      <div className="px-7 pt-3 pb-1 flex items-center justify-between text-[13px] font-semibold bg-black shrink-0 z-20">
        <span className="text-white tabular-nums tracking-tight">{formatLiveClock()}</span>
        <div className="flex items-center gap-1.5 text-white">
          <svg viewBox="0 0 18 12" className="w-4 h-3 fill-white" aria-hidden="true">
            <rect x="0" y="8" width="2.8" height="4" rx="0.8" />
            <rect x="4.5" y="5.5" width="2.8" height="6.5" rx="0.8" />
            <rect x="9" y="3" width="2.8" height="9" rx="0.8" />
            <rect x="13.5" y="0.5" width="2.8" height="11.5" rx="0.8" />
          </svg>
          <span className="text-[11px] font-bold tracking-tight">LTE</span>
          <div className="flex items-center px-1.5 py-[2px] rounded-[5px] bg-[#FACC15] text-[#111111] text-[10px] font-extrabold leading-none tabular-nums">
            27
          </div>
        </div>
      </div>

      {/* Floating iOS Messages Header matching PHOTO-2026-12-13-13-19-37_86a5842f.jpg */}
      <div className="px-4 pt-1 pb-2.5 flex items-center justify-between relative bg-black/80 backdrop-blur-md shrink-0 z-20">
        <button
          type="button"
          onClick={() => {
            setShowContactInfo(false);
            setSelectedBubble(null);
            setIphoneMessagesOpen(false);
          }}
          aria-label="Back"
          className="w-10 h-10 rounded-full bg-[#1C1C1E]/95 border border-white/10 hover:bg-[#2C2C2E] active:scale-95 transition-all flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 text-white" strokeWidth={2.3} />
        </button>

        <button
          type="button"
          onClick={() => setShowContactInfo(true)}
          className="flex flex-col items-center cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-11 h-11 rounded-full bg-gradient-to-b from-[#9A9AA4] to-[#6D6D76] flex items-center justify-center shadow-md -mb-2 z-10">
            <User className="w-6 h-6 text-white fill-white" />
          </div>
          <div className="px-3.5 pt-2 pb-1 rounded-full bg-[#1C1C1E]/95 border border-white/12 inline-flex items-center gap-0.5 text-[13px] font-semibold tracking-wide text-white">
            <span>MPAMBA</span>
            <ChevronRight className="w-3.5 h-3.5 text-white/55" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (scrollRef.current) {
              scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          aria-label="Scroll to top"
          className="w-10 h-10 rounded-full bg-[#1C1C1E]/95 border border-white/10 hover:bg-[#2C2C2E] active:scale-95 transition-all flex items-center justify-center cursor-pointer"
        >
          <ChevronUp className="w-5 h-5 text-white" strokeWidth={2.2} />
        </button>
      </div>

      {/* Scrollable iPhone SMS Conversation */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1 pb-4 space-y-3"
      >
        {threadMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 text-[#8E8E93] space-y-1.5">
            <p className="text-[14px] font-medium text-white/80">No MPAMBA messages yet</p>
            <p className="text-[12.5px]">
              Send money to see MPAMBA SMS alerts appear here like iPhone Messages.
            </p>
          </div>
        ) : (
          <>
            <div className="text-center text-[11px] font-medium text-[#8E8E93] py-1">
              Text Message • SMS
            </div>

            {threadMessages.map((msg) =>
              msg.direction === 'incoming' ? (
                <div key={msg.id} className="flex flex-col items-start">
                  <button
                    type="button"
                    onClick={() => setSelectedBubble(msg)}
                    className="relative max-w-[78%] rounded-[20px] bg-[#262629] px-3.5 py-2.5 text-left text-[15px] leading-[1.3] text-white font-normal tracking-tight cursor-pointer active:opacity-85 transition-opacity"
                  >
                    {renderIphoneSmsText(msg.body)}
                    {/* Classic iPhone bottom-left SMS bubble tail */}
                    <svg
                      viewBox="0 0 12 16"
                      className="w-3 h-4 text-[#262629] fill-current absolute -left-[5px] bottom-0 pointer-events-none"
                      aria-hidden="true"
                    >
                      <path d="M12 0v16H0c4.2-1.1 6.4-4.2 6.8-8.8L12 0z" />
                    </svg>
                  </button>
                </div>
              ) : (
                <div key={msg.id} className="flex flex-col items-end">
                  <div className="relative max-w-[78%] rounded-[20px] bg-[#34C759] px-3.5 py-2.5 text-[15px] leading-[1.3] text-white font-normal tracking-tight">
                    <span>{msg.body}</span>
                    {/* Classic iPhone bottom-right green SMS tail */}
                    <svg
                      viewBox="0 0 12 16"
                      className="w-3 h-4 text-[#34C759] fill-current absolute -right-[5px] bottom-0 pointer-events-none"
                      aria-hidden="true"
                    >
                      <path d="M0 0v16h12c-4.2-1.1-6.4-4.2-6.8-8.8L0 0z" />
                    </svg>
                  </div>
                </div>
              )
            )}
          </>
        )}
      </div>

      {/* Bottom iMessage/SMS Composer matching PHOTO-2026-12-13-13-19-37_86a5842f.jpg */}
      <form
        onSubmit={handleSendReply}
        className="px-4 pt-2 pb-1.5 flex items-center gap-2.5 bg-black shrink-0"
      >
        <button
          type="button"
          onClick={() => setDraft('BAL')}
          aria-label="Quick SMS command"
          className="w-9 h-9 rounded-full bg-[#1C1C1E] border border-white/10 flex items-center justify-center text-white/85 shrink-0 cursor-pointer hover:bg-[#2C2C2E]"
        >
          <Plus className="w-5 h-5" />
        </button>

        <div className="flex-1 min-h-[38px] rounded-full border border-[#3A3A3C] bg-[#1C1C1E]/70 pl-3.5 pr-1.5 flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Text Message • SMS"
            className="flex-1 bg-transparent text-[14.5px] text-white placeholder-[#8E8E93] focus:outline-none py-1.5"
          />
          {draft.trim() ? (
            <button
              type="submit"
              aria-label="Send SMS"
              className="w-7 h-7 rounded-full bg-[#34C759] flex items-center justify-center text-white shrink-0 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            </button>
          ) : (
            <span className="w-7 h-7 flex items-center justify-center text-[#8E8E93] shrink-0">
              <Mic className="w-4 h-4" />
            </span>
          )}
        </div>
      </form>

      {/* Bottom iPhone Home Indicator */}
      <div className="pb-2 pt-1 bg-black shrink-0 flex justify-center">
        <div className="w-32 h-[4.5px] rounded-full bg-white/85" />
      </div>

      {/* Bubble Tap iOS Action Sheet */}
      {selectedBubble && (
        <div
          onClick={() => setSelectedBubble(null)}
          className="absolute inset-0 z-30 bg-black/60 backdrop-blur-xs flex flex-col justify-end p-3 gap-2"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl bg-[#1C1C1E] border border-white/10 overflow-hidden divide-y divide-white/10"
          >
            {selectedBubble.targetPhone && (
              <div className="px-4 py-2.5 text-center text-[12px] text-[#8E8E93]">
                MPAMBA SMS • {selectedBubble.targetPhone}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(selectedBubble.body).catch(() => {});
                showToast('Copied SMS message');
                setSelectedBubble(null);
              }}
              className="w-full py-3.5 text-[16px] text-[#0A84FF] font-medium flex items-center justify-center gap-2 hover:bg-white/5 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              Copy Message
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSelectedBubble(null)}
            className="w-full py-3.5 rounded-2xl bg-[#2C2C2E] text-[16px] font-semibold text-[#0A84FF] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* MPAMBA Contact Info Sheet */}
      {showContactInfo && (
        <div
          onClick={() => setShowContactInfo(false)}
          className="absolute inset-0 z-30 bg-black/70 backdrop-blur-sm flex items-center justify-center p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-3xl bg-[#1C1C1E] border border-white/12 p-5 text-center space-y-3"
          >
            <div className="w-16 h-16 rounded-full bg-gradient-to-b from-[#9A9AA4] to-[#6D6D76] mx-auto flex items-center justify-center">
              <User className="w-9 h-9 text-white fill-white" />
            </div>
            <div>
              <h3 className="text-[19px] font-bold text-white">MPAMBA</h3>
              <p className="text-[12.5px] text-[#8E8E93]">TNM Mpamba SMS Alerts • Malawi</p>
            </div>
            <div className="rounded-2xl bg-[#262629] px-4 py-3 text-left text-[12.5px] text-white/85 space-y-1">
              <div className="flex justify-between">
                <span className="text-[#8E8E93]">Active number</span>
                <span className="tabular-nums font-medium">
                  {formatLocalPhoneCompact(activeAccount.phoneNumber)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8E8E93]">Total SMS alerts</span>
                <span className="tabular-nums font-medium">{threadMessages.length}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowContactInfo(false)}
              className="w-full py-2.5 rounded-xl bg-[#0A84FF] text-white text-[14.5px] font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
