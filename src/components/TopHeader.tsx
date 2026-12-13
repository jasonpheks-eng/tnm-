import React, { useState } from 'react';
import { Bell, Check, ChevronDown, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatLocalPhoneCompact } from '../utils/security';
import { SimCardOutlineIcon } from './VideoIcons';

function deriveInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'MW'
  );
}

export const TopHeader: React.FC = () => {
  const { activeAccount, state, navigate, updateActiveIdentity } = useApp();
  const [showIdentityModal, setShowIdentityModal] = useState(false);
  const [initials, setInitials] = useState(activeAccount.initials);
  const [fullName, setFullName] = useState(activeAccount.holderName);
  const [phoneNumber, setPhoneNumber] = useState(
    formatLocalPhoneCompact(activeAccount.phoneNumber)
  );
  const [balanceInput, setBalanceInput] = useState(state.walletBalance.toFixed(2));
  const [formError, setFormError] = useState('');

  const unreadCount = state.notifications.filter((n) => n.unread).length;
  const badgeText = unreadCount > 99 ? '99+' : unreadCount > 0 ? String(unreadCount) : null;

  const openEditor = () => {
    setInitials(activeAccount.initials);
    setFullName(activeAccount.holderName);
    setPhoneNumber(formatLocalPhoneCompact(activeAccount.phoneNumber));
    setBalanceInput(state.walletBalance.toFixed(2));
    setFormError('');
    setShowIdentityModal(true);
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedBalance = balanceInput.replace(/,/g, '').trim();
    const parsedBalance = cleanedBalance === '' ? NaN : Number(cleanedBalance);
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0 || parsedBalance > 10000000000) {
      setFormError('Enter a valid account balance between 0 and 10,000,000,000 MWK.');
      return;
    }

    const res = updateActiveIdentity({
      initials,
      fullName,
      phoneNumber,
      walletBalance: parsedBalance,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not update details.');
      return;
    }
    setShowIdentityModal(false);
  };

  return (
    <>
      <header className="sticky top-0 z-20 bg-[#2BA823] text-white px-5 pt-3 pb-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Light mint translucent profile initials circle matching image_5ff24833.png */}
          <button
            type="button"
            onClick={openEditor}
            aria-label="Edit initials, name and phone number"
            className="w-12 h-12 rounded-full bg-white/45 hover:bg-white/55 active:scale-95 transition-all flex items-center justify-center text-[15px] font-medium tracking-tight shrink-0 cursor-pointer"
          >
            {activeAccount.initials}
          </button>

          {/* Center: Active Phone Dropdown pill with SIM icon */}
          <button
            type="button"
            onClick={() => navigate({ name: 'accounts' })}
            aria-label="Switch associated account"
            className="h-10 px-4 rounded-full bg-black/10 hover:bg-black/15 active:scale-[0.98] transition-all flex items-center gap-2 text-[13.5px] font-normal tabular-nums min-w-0 cursor-pointer"
          >
            <SimCardOutlineIcon className="w-4 h-4 shrink-0 opacity-95" />
            <span className="truncate">{formatLocalPhoneCompact(activeAccount.phoneNumber)}</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-90" />
          </button>

          {/* Right: Outline Notification Bell with 99+ red badge */}
          <button
            type="button"
            onClick={() => navigate({ name: 'notifications' })}
            aria-label="Notifications"
            className="relative w-12 h-12 rounded-full bg-black/10 hover:bg-black/15 active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Bell className="w-5 h-5 text-white" strokeWidth={1.8} />
            {badgeText && (
              <span className="absolute -top-0.5 -right-1 min-w-[26px] h-[18px] px-1.5 rounded-full bg-[#FF3B30] text-white text-[10.5px] font-bold flex items-center justify-center leading-none shadow-sm tabular-nums">
                {badgeText}
              </span>
            )}
          </button>
        </div>
      </header>

      {showIdentityModal && (
        <div
          onClick={() => setShowIdentityModal(false)}
          className="absolute inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveIdentity}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white text-[#111111] rounded-3xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#2BA823] text-white font-bold text-[15px] flex items-center justify-center shrink-0">
                  {initials.trim().toUpperCase().slice(0, 4) || deriveInitials(fullName)}
                </div>
                <div>
                  <h2 className="text-[16px] font-bold text-[#111111]">Account Details</h2>
                  <p className="text-[12px] text-[#6B7280]">Choose initials, name &amp; phone number</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIdentityModal(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {state.accounts.length > 1 && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#6B7280] mb-1.5">
                  Quick Fill from Saved Accounts
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {state.accounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        setInitials(acc.initials);
                        setFullName(acc.holderName);
                        setPhoneNumber(formatLocalPhoneCompact(acc.phoneNumber));
                        setFormError('');
                      }}
                      className="px-2.5 py-1 rounded-full bg-[#F3F4F6] hover:bg-[#E2F4E0] text-[11.5px] font-semibold text-[#111111] cursor-pointer"
                    >
                      {acc.initials} · {formatLocalPhoneCompact(acc.phoneNumber)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11.5px] font-bold text-[#6B7280]">Initials</label>
                <input
                  type="text"
                  maxLength={4}
                  value={initials}
                  onChange={(e) =>
                    setInitials(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))
                  }
                  placeholder="JP"
                  className="mt-1 w-full h-11 rounded-xl border border-[#D4D6DC] px-3 text-[15px] font-bold uppercase text-center tracking-wider focus:outline-none focus:border-[#28A322]"
                />
              </div>

              <div className="col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11.5px] font-bold text-[#6B7280]">Full Name</label>
                  <button
                    type="button"
                    onClick={() => setInitials(deriveInitials(fullName))}
                    className="text-[11px] font-semibold text-[#28A322] cursor-pointer"
                  >
                    Auto initials
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Phiri"
                  className="mt-1 w-full h-11 rounded-xl border border-[#D4D6DC] px-3 text-[14px] focus:outline-none focus:border-[#28A322]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-bold text-[#6B7280]">Phone Number (+265)</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. 0888 201 944 or +265 888 201 944"
                className="mt-1 w-full h-11 rounded-xl border border-[#D4D6DC] px-3 text-[14.5px] tabular-nums focus:outline-none focus:border-[#28A322]"
              />
            </div>

            <div>
              <label className="text-[11.5px] font-bold text-[#6B7280]">Account Balance (MWK)</label>
              <input
                type="number"
                min={0}
                max={10000000000}
                step="0.01"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                placeholder="e.g. 50000"
                className="mt-1 w-full h-11 rounded-xl border border-[#D4D6DC] px-3 text-[14.5px] font-semibold tabular-nums focus:outline-none focus:border-[#28A322]"
              />
            </div>

            {formError && (
              <p className="text-[12px] font-semibold text-[#FF3B30] bg-[#FF3B30]/10 rounded-xl px-3 py-2">
                {formError}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowIdentityModal(false);
                  navigate({ name: 'profile' });
                }}
                className="h-11 px-3.5 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111111] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <User className="w-3.5 h-3.5 text-[#6B7280]" />
                Profile
              </button>
              <button
                type="submit"
                className="flex-1 h-11 rounded-xl bg-[#28A322] hover:bg-[#1E7E17] text-white text-[14px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
