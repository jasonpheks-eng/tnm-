import React from 'react';
import {
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Landmark,
  PiggyBank,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatKwacha } from '../utils/format';
import {
  BuyBundleDuotoneIcon,
  CashOutDuotoneIcon,
  ScanToPayDuotoneIcon,
  SendMoneyDuotoneIcon,
} from '../components/VideoIcons';

export const WalletScreen: React.FC = () => {
  const { state, toggleWalletVisibility, navigate, setReceiptTx, t } = useApp();

  const quickLinks = [
    {
      label: t('Buy bundle', 'Gulani bandulo'),
      icon: <BuyBundleDuotoneIcon className="w-7 h-7" />,
      onClick: () => navigate({ name: 'buy-bundle' }),
    },
    {
      label: t('Send Money', 'Tumizani'),
      icon: <SendMoneyDuotoneIcon className="w-7 h-7" />,
      onClick: () => navigate({ name: 'send-money' }),
    },
    {
      label: t('Cash out', 'Tulutsani'),
      icon: <CashOutDuotoneIcon className="w-7 h-7" />,
      onClick: () => navigate({ name: 'cash-out' }),
    },
    {
      label: t('Scan to pay', 'Jambulani QR'),
      icon: <ScanToPayDuotoneIcon className="w-7 h-7" />,
      onClick: () => navigate({ name: 'scan-pay' }),
    },
  ];

  const servicesGrid = [
    {
      label: t('Payments', 'Malipiro'),
      icon: <CreditCard className="w-4.5 h-4.5 text-[#28A322]" />,
      onClick: () => navigate({ name: 'payments' }),
    },
    {
      label: t('History', 'Mbiri'),
      icon: <Clock className="w-4.5 h-4.5 text-[#28A322]" />,
      onClick: () => navigate({ name: 'history' }),
    },
    {
      label: t('Savings', 'Kusunga'),
      icon: <PiggyBank className="w-4.5 h-4.5 text-[#28A322]" />,
      onClick: () => navigate({ name: 'savings' }),
    },
    {
      label: t('Lending', 'Ngongole'),
      icon: <Landmark className="w-4.5 h-4.5 text-[#28A322]" />,
      onClick: () => navigate({ name: 'lending' }),
    },
  ];

  const wholePart = Math.floor(state.walletBalance).toLocaleString('en-US');
  const decimalPart = state.walletBalance.toFixed(2).split('.')[1];
  const recentTxs = state.transactions.slice(0, 3);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain no-scrollbar bg-[#F3F4F6] pb-28">
      <div className="px-4 pt-3.5 space-y-4">
        {/* Main Wallet Card */}
        <div className="rounded-[18px] bg-gradient-to-r from-[#1A7818] via-[#2AA523] to-[#34B82B] text-white p-5 shadow-[0_10px_24px_rgba(30,126,23,0.22)] relative overflow-hidden">
          <div className="absolute -right-8 -bottom-14 w-44 h-44 rounded-full border-[22px] border-white/10 pointer-events-none" />
          <div className="absolute right-8 -bottom-6 w-24 h-24 rounded-full bg-white/8 pointer-events-none" />

          <div className="flex items-start justify-between gap-3 relative z-10">
            <div>
              <h2 className="text-[24px] font-bold tracking-tight leading-none">Wallet</h2>
              <div className="flex items-center gap-1.5 text-[12.5px] text-white/95 mt-2">
                <Wallet className="w-3.5 h-3.5" />
                <span>Main wallet</span>
              </div>
            </div>

            <div className="text-right shrink-0">
              {state.walletUnlocked ? (
                <p className="text-[23px] font-bold tracking-tight tabular-nums leading-none whitespace-nowrap">
                  <span className="text-[13.5px] font-semibold align-top mr-0.5">K</span>
                  {wholePart}
                  <span className="text-[13px] font-semibold">.{decimalPart}</span>
                </p>
              ) : (
                <p className="text-[23px] font-bold tracking-tight tabular-nums leading-none whitespace-nowrap">
                  X,XXX<span className="text-[14px] font-semibold">.xx</span>
                </p>
              )}
              <p className="text-[12.5px] text-white/95 mt-1.5">Balance</p>
            </div>
          </div>

          <div className="mt-7 flex items-center relative z-10">
            <button
              type="button"
              onClick={toggleWalletVisibility}
              className="h-9 px-4 rounded-full bg-black/25 hover:bg-black/35 active:scale-95 transition-all inline-flex items-center gap-2 text-[13px] font-semibold cursor-pointer"
            >
              {state.walletUnlocked ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  <span>Show</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4 Circular Quick Links matching HomeScreen card layout */}
        <section
          aria-label="Quick links"
          className="bg-white rounded-[16px] px-4 pt-3.5 pb-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)]"
        >
          <h3 className="text-[16px] font-medium text-[#111111] mb-3.5">
            {t('Quick links', 'Maulalo afulumira')}
          </h3>
          <div className="grid grid-cols-4 gap-1.5">
            {quickLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex flex-col items-center gap-2 py-0.5 group cursor-pointer"
              >
                <div className="w-[54px] h-[54px] rounded-full bg-[#DCEBDD] group-hover:bg-[#CEE3CE] group-active:scale-95 transition-all flex items-center justify-center">
                  {item.icon}
                </div>
                <span className="text-[11.5px] font-normal text-[#111111] text-center leading-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 2x2 Services Grid */}
        <section aria-label="Financial services">
          <h3 className="text-[16px] font-medium text-[#111111] mb-2 px-0.5">
            {t('Services', 'Ntchito')}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {servicesGrid.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="bg-white rounded-[14px] px-3.5 py-3.5 shadow-[0_1px_6px_rgba(0,0,0,0.03)] flex items-center justify-between hover:ring-1 hover:ring-[#2CA824] active:scale-[0.98] transition-all cursor-pointer min-h-[62px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#DCEBDD] flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <span className="text-[14px] font-medium text-[#111111] truncate">
                    {item.label}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
              </button>
            ))}
          </div>
        </section>

        {/* Recent Receipts accessible right inside mobile Wallet view */}
        <section aria-label="Recent receipts" className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-[15px] font-medium text-[#111111]">Recent activity</h3>
            <button
              type="button"
              onClick={() => navigate({ name: 'history' })}
              className="text-[13px] font-medium text-[#2CA824] underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] divide-y divide-[#ECEEF1] overflow-hidden">
            {recentTxs.map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => setReceiptTx(tx)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F3F4F6]/60 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#DCEBDD] text-[#1D7D18] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-[#111111] truncate">{tx.title}</p>
                    <p className="text-[11.5px] text-[#6B7280] tabular-nums">
                      {tx.ref} · {tx.status}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[13.5px] font-bold tabular-nums shrink-0 ${
                    tx.direction === 'credit' ? 'text-[#2CA824]' : 'text-[#111111]'
                  }`}
                >
                  {tx.direction === 'credit' ? '+' : '-'}
                  {formatKwacha(tx.amount)}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
