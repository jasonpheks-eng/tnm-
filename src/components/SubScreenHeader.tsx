import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatLocalPhoneCompact } from '../utils/security';

interface SubScreenHeaderProps {
  title: string;
  showPhonePill?: boolean;
  rightSlot?: React.ReactNode;
}

export const SubScreenHeader: React.FC<SubScreenHeaderProps> = ({
  title,
  showPhonePill = false,
  rightSlot,
}) => {
  const { goBack, activeAccount } = useApp();

  return (
    <header className="bg-[#2BA823] text-white px-5 pt-2 pb-4 shrink-0">
      <div className="flex items-center justify-between gap-2 min-h-[44px]">
        <button
          type="button"
          onClick={goBack}
          aria-label="Back"
          className="w-10 h-10 rounded-full bg-white/30 hover:bg-white/40 active:scale-95 transition-all flex items-center justify-center shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 text-white" strokeWidth={2.5} />
        </button>

        <h1 className="text-[16.5px] font-semibold tracking-tight text-center truncate flex-1">
          {title}
        </h1>

        <div className="min-w-[40px] flex justify-end shrink-0">
          {rightSlot ? (
            rightSlot
          ) : showPhonePill ? (
            <span className="px-3 py-1.5 rounded-full bg-white/20 text-white text-[12px] font-medium tabular-nums whitespace-nowrap">
              {formatLocalPhoneCompact(activeAccount.phoneNumber)}
            </span>
          ) : null}
        </div>
      </div>
    </header>
  );
};
