import React from 'react';
import { useApp } from '../context/AppContext';
import { PrimaryTab } from '../types';
import { NavHomeIcon, NavServicesIcon, NavWalletIcon } from './VideoIcons';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, t } = useApp();

  const tabs: { id: PrimaryTab; label: string; icon: (active: boolean) => React.ReactNode }[] = [
    {
      id: 'home',
      label: t('Home', 'Pakhomo'),
      icon: (active) => <NavHomeIcon active={active} />,
    },
    {
      id: 'wallet',
      label: t('Wallet', 'Chikwama'),
      icon: (active) => <NavWalletIcon active={active} />,
    },
    {
      id: 'services',
      label: t('Services', 'Ntchito'),
      icon: (active) => <NavServicesIcon active={active} />,
    },
  ];

  return (
    <div className="pointer-events-none absolute bottom-4 left-0 right-0 z-30 flex justify-center px-6">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto w-full max-w-[332px] bg-white/95 backdrop-blur-md rounded-full shadow-[0_8px_28px_rgba(17,17,17,0.12)] border border-white/80 p-1.5 grid grid-cols-3 items-center gap-1"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[50px] rounded-full flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                isActive ? 'bg-[#ECECED]' : 'bg-transparent hover:bg-[#F3F4F6]/60'
              }`}
            >
              {tab.icon(isActive)}
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-semibold text-[#2CA824]' : 'font-medium text-[#111111]'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
