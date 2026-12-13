import React from 'react';
import { useApp } from '../context/AppContext';
import { IphoneMessagesModal } from './IphoneMessagesModal';
import { IphoneSmsNotificationBanner } from './IphoneSmsNotificationBanner';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useApp();

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#E5E7EB] lg:bg-[#E9ECEF] text-[#111111] flex items-center justify-center lg:py-4">
      {/* Mobile Phone Frame on Desktop / Fullscreen on Mobile */}
      <div className="w-full h-full lg:w-[404px] lg:h-[852px] lg:max-h-[94vh] lg:rounded-[44px] lg:border-[10px] lg:border-[#18181B] lg:shadow-[0_28px_80px_rgba(17,17,17,0.24)] bg-[#2BA823] relative overflow-hidden flex flex-col shrink-0">

        {state.settings.maintenanceBanner && (
          <div className="bg-[#F4B740] text-[#111111] text-[11px] font-bold px-4 py-1 text-center shrink-0">
            {state.settings.maintenanceBanner}
          </div>
        )}

        <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden">
          {children}
        </div>

        <IphoneSmsNotificationBanner />
        <IphoneMessagesModal />
      </div>
    </div>
  );
};
