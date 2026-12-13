import React from 'react';
import { ChevronLeft, Share } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatKwacha } from '../utils/format';
import { downloadTransactionReceiptPdf } from '../utils/receiptPdf';
import { formatLocalPhoneCompact } from '../utils/security';

function formatReceiptDateTime(timestamp: string): string {
  const parsed = new Date(timestamp.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return timestamp;
  const day = parsed.getDate();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[parsed.getMonth()];
  const year = parsed.getFullYear();
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}

export const ReceiptModal: React.FC = () => {
  const { activeAccount, state, receiptTx, setReceiptTx, showToast } = useApp();

  if (!receiptTx) return null;

  const sourceAccount =
    receiptTx.sourceAccount || formatLocalPhoneCompact(activeAccount.phoneNumber);
  const sourceName = (
    receiptTx.sourceName ||
    activeAccount.holderName ||
    state.currentUser.fullName
  ).toUpperCase();
  const destAccount = receiptTx.recipient
    ? formatLocalPhoneCompact(receiptTx.recipient)
    : receiptTx.title;
  const destName = (
    receiptTx.destinationName || receiptTx.title.replace(/^Sent to\s+/i, '')
  ).toUpperCase();
  const totalDeduction = receiptTx.amount + receiptTx.fee;
  const description = receiptTx.descriptionText || receiptTx.categoryLabel || 'Send Money';
  const dateDisplay = formatReceiptDateTime(receiptTx.timestamp);

  const handleShare = async () => {
    const shareText = [
      `TNM Mpamba Receipt`,
      `Source account: ${sourceAccount}`,
      `Account name: ${sourceName}`,
      `Destination account: ${destAccount}`,
      `Destination name: ${destName}`,
      `Transaction fee: ${formatKwacha(receiptTx.fee)}`,
      `Transaction ID: ${receiptTx.ref}`,
      `Description: ${description}`,
      `Date and time: ${dateDisplay}`,
      `Total deduction: ${formatKwacha(totalDeduction)}`,
      `Amount: ${formatKwacha(receiptTx.amount)}`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Receipt ${receiptTx.ref}`,
          text: shareText,
        });
        return;
      } catch {
        // Fallback to copy + PDF download
      }
    }
    navigator.clipboard?.writeText(shareText).catch(() => {});
    downloadTransactionReceiptPdf(receiptTx);
    showToast(`Receipt ${receiptTx.ref} copied & downloaded`);
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-[#2BA823]">
      {/* Top Green Header matching image_54751596.png */}
      <header className="bg-[#2BA823] text-white px-5 pt-2 pb-4 shrink-0">
        <div className="flex items-center justify-between gap-2 min-h-[44px]">
          <button
            type="button"
            onClick={() => setReceiptTx(null)}
            aria-label="Back"
            className="w-10 h-10 rounded-full bg-[#A3F59B] hover:bg-[#92EC8A] active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 text-[#111111]" strokeWidth={2.5} />
          </button>

          <h1 className="text-[17px] font-semibold tracking-tight text-center flex-1">
            Receipt
          </h1>

          <div className="w-10 shrink-0" aria-hidden="true" />
        </div>
      </header>

      {/* Scrollable Receipt Body matching image_54751596.png */}
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] px-4 pt-4 pb-6 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          {/* Payment Details Card */}
          <div className="bg-white rounded-[16px] px-5 pt-5 pb-6 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
            {/* Centered TNM Logo matching image_54751596.png */}
            <div className="flex flex-col items-center justify-center mb-3">
              <svg viewBox="0 0 64 56" className="w-12 h-11" fill="none" aria-hidden="true">
                <path
                  d="M16 10L50 6L44 34L10 38L16 10Z"
                  stroke="#2BA823"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M20 17H44M32 17V34M24 23C26 20 38 20 40 23"
                  stroke="#2BA823"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <text
                  x="32"
                  y="52"
                  textAnchor="middle"
                  fill="#2BA823"
                  fontSize="15"
                  fontWeight="800"
                  fontFamily="system-ui, sans-serif"
                >
                  tnm
                </text>
              </svg>
            </div>

            <div className="border-t border-[#ECEEF1] my-3.5" />

            <h2 className="text-[17.5px] font-normal text-[#111111] mb-4">
              Payment details
            </h2>

            <div className="space-y-3 text-[13.5px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Source account</span>
                <span className="font-medium text-[#007AFF] tabular-nums text-right">
                  {sourceAccount}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Account name</span>
                <span className="font-semibold text-[#111111] uppercase text-right">
                  {sourceName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Destination account</span>
                <span className="font-medium text-[#007AFF] tabular-nums text-right">
                  {destAccount}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Destination name</span>
                <span className="font-semibold text-[#111111] uppercase text-right">
                  {destName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Transaction fee</span>
                <span className="font-semibold text-[#111111] tabular-nums text-right">
                  {formatKwacha(receiptTx.fee)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Transaction ID</span>
                <span className="font-semibold text-[#007AFF] tracking-wide text-right">
                  {receiptTx.ref}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Description</span>
                <span className="font-semibold text-[#111111] text-right truncate max-w-[55%]">
                  {description}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Date and time</span>
                <span className="font-semibold text-[#111111] tabular-nums text-right">
                  {dateDisplay}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#8E8E93]">Total deduction</span>
                <span className="font-semibold text-[#111111] tabular-nums text-right">
                  {formatKwacha(totalDeduction)}
                </span>
              </div>
            </div>

            <div className="border-t border-[#ECEEF1] my-4" />

            <div className="flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-[#111111]">Amount</span>
              <span className="text-[21px] font-bold text-[#111111] tabular-nums">
                {formatKwacha(receiptTx.amount)}
              </span>
            </div>

            <div className="mt-5 text-center text-[12px] italic text-[#6B7280] leading-snug">
              <p>Generated by TNM Smart App</p>
              <p>TNM, Always with you</p>
            </div>
          </div>

          {/* Share Card matching image_54751596.png */}
          <div className="bg-white rounded-[16px] py-4 px-5 shadow-[0_1px_4px_rgba(0,0,0,0.04)] flex flex-col items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share receipt"
              className="w-12 h-12 rounded-full bg-[#DCEBDD] hover:bg-[#CEE3CE] active:scale-95 transition-all flex items-center justify-center text-[#111111] cursor-pointer"
            >
              <Share className="w-5 h-5" strokeWidth={1.8} />
            </button>
            <span className="text-[13px] font-medium text-[#111111]">Share</span>
          </div>
        </div>

        {/* Bottom Close Button matching image_54751596.png */}
        <button
          type="button"
          onClick={() => setReceiptTx(null)}
          className="w-full h-12 rounded-[10px] bg-[#2CA824] hover:bg-[#1E7E17] text-white text-[15.5px] font-medium cursor-pointer shrink-0 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
};
