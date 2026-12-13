import React from 'react';
import { useApp } from '../context/AppContext';

export const IphoneSmsNotificationBanner: React.FC = () => {
  const { smsBanner, dismissSmsBanner, openIphoneMessages } = useApp();

  if (!smsBanner) return null;

  return (
    <div className="absolute top-2 inset-x-0 z-[75] px-2.5 pointer-events-none">
      <div
        role="button"
        tabIndex={0}
        onClick={openIphoneMessages}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openIphoneMessages();
          }
        }}
        className="pointer-events-auto w-full rounded-[22px] bg-[#1C1C1E]/95 backdrop-blur-xl text-white px-3.5 pt-3 pb-2 shadow-[0_16px_38px_rgba(0,0,0,0.5)] border border-white/15 cursor-pointer active:scale-[0.985] transition-transform"
      >
        <div className="flex items-start gap-3">
          {/* Authentic iPhone green Messages app icon */}
          <div className="w-9 h-9 rounded-[9px] bg-gradient-to-b from-[#65E572] to-[#2BC44D] flex items-center justify-center shrink-0 shadow-inner mt-0.5">
            <svg viewBox="0 0 24 24" className="w-5.5 h-5.5 text-white fill-white" aria-hidden="true">
              <path d="M12 3C6.48 3 2 6.84 2 11.58c0 2.52 1.28 4.78 3.31 6.33-.17 1.3-.79 2.47-1.69 3.34-.22.21-.09.58.22.6 1.72.09 3.35-.47 4.62-1.39 1.11.33 2.3.52 3.54.52 5.52 0 10-3.84 10-8.58S17.52 3 12 3z" />
            </svg>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-semibold text-white tracking-tight">
                {smsBanner.senderTitle}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11.5px] text-[#8E8E93]">{smsBanner.timeLabel}</span>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissSmsBanner();
                  }}
                  className="text-[11px] text-[#8E8E93] hover:text-white px-1 leading-none cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <p className="text-[13px] text-white/95 leading-[1.32] line-clamp-2 mt-0.5 whitespace-pre-line">
              {smsBanner.preview}
            </p>
          </div>
        </div>

        {/* iOS notification grabber bar */}
        <div className="w-9 h-[3.5px] rounded-full bg-white/25 mx-auto mt-2" />
      </div>
    </div>
  );
};
