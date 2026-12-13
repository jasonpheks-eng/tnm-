import React, { useState } from 'react';
import {
  CalendarClock,
  ChevronRight,
  DollarSign,
  Fingerprint,
  Gift,
  Globe,
  KeyRound,
  QrCode,
  RotateCcw,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Smartphone,
  Store,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScreenRoute } from '../types';

interface DirectoryItem {
  id: string;
  section: string;
  label: string;
  icon: React.ReactNode;
  route?: ScreenRoute;
  onAction?: () => void;
}

export const ServicesScreen: React.FC = () => {
  const { navigate, state, resetDemoData, adminSwitchRole } = useApp();
  const [query, setQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const items: DirectoryItem[] = [
    {
      id: 'yanga',
      section: 'Offers & Rewards',
      label: 'Yanga Dynamic Tariffs',
      icon: <Zap className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'yanga' },
    },
    {
      id: 'promotions-rewards',
      section: 'Offers & Rewards',
      label: 'Promotions & Rewards',
      icon: <Gift className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'service-detail', serviceId: 'promotions-rewards' },
    },
    {
      id: 'bundle-sharing',
      section: 'GSM',
      label: 'Bundle sharing',
      icon: <Share2 className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'bundle-sharing' },
    },
    {
      id: 'keep-number',
      section: 'GSM',
      label: 'Keep my number',
      icon: <Smartphone className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'service-detail', serviceId: 'sim-management' },
    },
    {
      id: 'airtime-sharing',
      section: 'GSM',
      label: 'Airtime sharing & recharge',
      icon: <Smartphone className="w-5 h-5 text-[#111111]" />,
      route: { name: 'buy-airtime', targetMode: 'other' },
    },
    {
      id: 'pasavute',
      section: 'GSM',
      label: 'Pasavute advance',
      icon: <Smartphone className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'pasavute' },
    },
    {
      id: 'account-switching',
      section: 'GSM',
      label: 'Account switching',
      icon: <Smartphone className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'accounts' },
    },
    {
      id: 'biometric',
      section: 'MobiWallet',
      label: 'Biometric payment setup',
      icon: <Fingerprint className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'service-detail', serviceId: 'biometric-setup' },
    },
    {
      id: 'self-reversal',
      section: 'MobiWallet',
      label: 'Self reversal',
      icon: <RotateCcw className="w-5 h-5 text-[#111111]" />,
      route: { name: 'service-detail', serviceId: 'self-reversal' },
    },
    {
      id: 'standing-orders',
      section: 'MobiWallet',
      label: 'Schedule payments',
      icon: <CalendarClock className="w-5 h-5 text-[#111111]" />,
      route: { name: 'service-detail', serviceId: 'standing-orders' },
    },
    {
      id: 'pin-security',
      section: 'MobiWallet',
      label: 'PIN reset & Change PIN',
      icon: <KeyRound className="w-5 h-5 text-[#111111]" />,
      route: { name: 'service-detail', serviceId: 'pin-security' },
    },
    {
      id: 'fees',
      section: 'MobiWallet',
      label: 'Fees',
      icon: <DollarSign className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'service-detail', serviceId: 'fees-schedule' },
    },
    {
      id: 'merchant-dir',
      section: 'MobiWallet',
      label: 'Merchant directory',
      icon: <Store className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'service-detail', serviceId: 'merchant-directory' },
    },
    {
      id: 'qr-pay',
      section: 'MobiWallet',
      label: 'Scan to pay',
      icon: <QrCode className="w-5 h-5 text-[#111111]" />,
      route: { name: 'scan-pay' },
    },
    {
      id: 'insurance-info',
      section: 'Other services',
      label: 'Insurance information',
      icon: <Shield className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'service-detail', serviceId: 'insurance-info' },
    },
    {
      id: 'third-party',
      section: 'Other services',
      label: 'Supported third-party services',
      icon: <Globe className="w-5 h-5 text-[#28A322]" />,
      route: { name: 'service-detail', serviceId: 'third-party-services' },
    },
    {
      id: 'admin-console',
      section: 'Other services',
      label: 'Admin Console',
      icon: <ShieldCheck className="w-5 h-5 text-[#28A322]" />,
      onAction: () => {
        if (state.currentUser.role !== 'admin') adminSwitchRole('admin');
        navigate({ name: 'admin' });
      },
    },
    {
      id: 'reset-demo',
      section: 'Other services',
      label: 'Reset Demo Environment',
      icon: <RotateCcw className="w-5 h-5 text-[#FF3B30]" />,
      onAction: resetDemoData,
    },
  ];

  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter(
        (i) => i.label.toLowerCase().includes(q) || i.section.toLowerCase().includes(q)
      )
    : items;

  const sections = Array.from(new Set(filtered.map((i) => i.section)));

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain no-scrollbar bg-[#F3F4F6] pb-28">
      <div className="px-4 pt-3.5 space-y-4">
        {showSearch && (
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services..."
              autoFocus
              className="w-full h-11 rounded-[14px] bg-white border border-[#E5E7EB] pl-10 pr-10 text-[14px] focus:outline-none focus:border-[#2CA824]"
            />
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setShowSearch(false);
              }}
              aria-label="Close search"
              className="absolute right-2.5 w-7 h-7 rounded-full hover:bg-[#F3F4F6] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4 text-[#6B7280]" />
            </button>
          </div>
        )}

        {sections.length === 0 ? (
          <div className="bg-white rounded-[16px] p-6 text-center text-[13px] text-[#6B7280]">
            No services matched &ldquo;{query}&rdquo;.
          </div>
        ) : (
          sections.map((section, idx) => (
            <section key={section} aria-label={section}>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[16px] font-bold text-[#111111]">{section}</h2>
                {idx === 0 && !showSearch && (
                  <button
                    type="button"
                    onClick={() => setShowSearch(true)}
                    aria-label="Search services"
                    className="w-8 h-8 rounded-full hover:bg-white text-[#6B7280] flex items-center justify-center cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] divide-y divide-[#ECEEF1] overflow-hidden">
                {filtered
                  .filter((i) => i.section === section)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => (item.onAction ? item.onAction() : item.route && navigate(item.route))}
                      className="w-full px-4 py-4 flex items-center justify-between gap-3 hover:bg-[#F3F4F6]/60 text-left transition-colors cursor-pointer min-h-[54px]"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-7 h-7 flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <p className="text-[15px] font-normal text-[#111111] truncate">
                          {item.label}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                    </button>
                  ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
};
