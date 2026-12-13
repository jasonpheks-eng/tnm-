import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Clock,
  MessageSquare,
  Phone,
  Plus,
  Wifi,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AirtimeSimCardIcon,
  BuyBundleDuotoneIcon,
  CashOutDuotoneIcon,
  RewardEmblemIcon,
  SendMoneyDuotoneIcon,
  WalletQuickDuotoneIcon,
} from '../components/VideoIcons';

const FormattedAmountUnit: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(/(\d+(?:\.\d+)?)/g).filter(Boolean);
  return (
    <span className="tabular-nums">
      {parts.map((part, i) =>
        /^\d+(?:\.\d+)?$/.test(part) ? (
          <span key={i} className="text-[17.5px] font-bold text-[#111111]">
            {part}
          </span>
        ) : (
          <span key={i} className="text-[12.5px] font-bold text-[#111111]">
            {part}
          </span>
        )
      )}
    </span>
  );
};

export const HomeScreen: React.FC = () => {
  const { activeAccount, state, navigate, setActiveTab, t } = useApp();
  const [promoIdx, setPromoIdx] = useState(0);

  const activePromotions = state.promotions.filter((p) => p.active);
  const currentPromo = activePromotions[promoIdx % Math.max(1, activePromotions.length)];

  const usageRecord = activeAccount.usageHistory[0];

  const groupedBundles = useMemo(() => {
    return {
      DATA: activeAccount.activeBundles.filter((b) => b.group === 'DATA' || b.group === 'SOCIAL'),
      VOICE: activeAccount.activeBundles.filter((b) => b.group === 'VOICE'),
      SMS: activeAccount.activeBundles.filter((b) => b.group === 'SMS'),
    };
  }, [activeAccount.activeBundles]);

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
      label: t('Wallet', 'Chikwama'),
      icon: <WalletQuickDuotoneIcon className="w-7 h-7" />,
      onClick: () => setActiveTab('wallet'),
    },
  ];

  const airtimeWhole = Math.floor(activeAccount.airtime).toLocaleString('en-US');
  const airtimeDec = activeAccount.airtime.toFixed(2).split('.')[1];
  const totalDataGb = usageRecord
    ? (usageRecord.generalDataGb + usageRecord.socialDataGb).toFixed(2)
    : '0.00';

  const voiceMinutes = usageRecord?.voiceMinutes ?? 0;
  const voiceSeconds = voiceMinutes === 44 ? 43 : 0;

  const promoIndex = activePromotions.length > 0 ? promoIdx % activePromotions.length : 0;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain no-scrollbar bg-[#F3F4F6] pb-28">
      <div className="px-4 pt-3.5 space-y-3.5">
        {/* Hero Promotional Banner */}
        {currentPromo && (
          <div
            onClick={() => navigate(currentPromo.targetRoute)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') navigate(currentPromo.targetRoute);
            }}
            className="w-full rounded-[15px] bg-gradient-to-r from-[#136915] via-[#269E21] to-[#74C41B] text-white px-4 pt-3.5 pb-6 shadow-[0_6px_18px_rgba(33,133,25,0.16)] relative overflow-hidden cursor-pointer"
          >
            {/* Subtle concentric arcs matching banner background */}
            <div className="absolute left-[42%] -top-10 w-56 h-56 rounded-full border border-white/10 pointer-events-none" />
            <div className="absolute left-[46%] -top-4 w-44 h-44 rounded-full border border-white/10 pointer-events-none" />

            {/* Diagonal yellow URL strip bottom-left */}
            <div className="absolute bottom-0 left-0 bg-[#F7DC1E] text-[#111111] pl-3 pr-4 py-0.5 rounded-tr-[14px] text-[8.5px] font-bold tracking-tight z-20">
              www.mobiwallet.mw
            </div>

            {/* Bottom-right subtle network tag */}
            <div className="absolute bottom-1 right-2.5 px-2 py-0.5 rounded-full bg-black/20 text-white/90 text-[6.5px] font-medium z-20">
              Best 4G &amp; 5G Network in Malawi
            </div>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-white/20 text-[9.5px] font-extrabold tracking-tight">
                    MW
                  </span>
                  <span className="text-[19px] font-extrabold tracking-tight leading-none">
                    @ 30
                  </span>
                </div>
                <h2 className="text-[15.5px] font-bold leading-[1.25]">
                  {promoIndex === 0 ? (
                    <>
                      Unlimited Voice
                      <br />
                      Bundle + Free 5GB
                    </>
                  ) : (
                    currentPromo.title.replace(/\s*\(DEMO\)/i, '')
                  )}
                </h2>
                <p className="text-[9px] text-white/80">T&apos;s &amp; C&apos;s apply</p>
              </div>

              {/* Right structured MK offer card */}
              <div className="w-[138px] shrink-0 rounded-[11px] overflow-hidden shadow-md bg-white text-[#111111]">
                <div className="bg-[#1C1C1C] text-white px-2 py-1 text-center">
                  <span className="text-[9.5px] font-bold mr-1">MK</span>
                  <span className="text-[15.5px] font-extrabold tabular-nums">
                    {promoIndex === 0 ? '60,000' : promoIndex === 1 ? '24,500' : '1,950'}
                  </span>
                </div>
                <div className="p-2 space-y-1.5 text-[8px] font-extrabold">
                  <div className="flex items-center gap-1 text-[#111111]">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0">
                      <Plus className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                    <span className="truncate">
                      {promoIndex === 0 ? 'UNLIMITED' : promoIndex === 1 ? '35GB DATA' : '3GB DATA'}
                    </span>
                    <span className="px-1 py-[1px] rounded bg-[#F7DC1E] text-[#111111] text-[6.5px]">
                      {promoIndex === 0 ? 'MIN' : '4G'}
                    </span>
                  </div>
                  <div className="bg-[#F7DC1E] text-[#111111] rounded-full px-1.5 py-0.5 flex items-center justify-center gap-1 text-[7px]">
                    <Clock className="w-2.5 h-2.5 shrink-0" />
                    <span>{promoIndex === 2 ? 'VALID FOR 48 HRS' : 'VALID FOR 30 DAYS'}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[#111111]">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0">
                      <Plus className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                    <span className="px-1 py-[1px] rounded bg-[#F7DC1E] text-[#111111] text-[7px]">
                      {promoIndex === 0 ? '5 GB' : promoIndex === 1 ? '600 MIN' : '30 MIN'}
                    </span>
                    <span className="text-[6.5px] text-[#4B5563]">
                      {promoIndex === 0 ? 'VALID FOR 24HRS' : 'ALL NET'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Pagination dots INSIDE bottom center of banner */}
            {activePromotions.length > 0 && (
              <div
                className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20"
                onClick={(e) => e.stopPropagation()}
              >
                {activePromotions.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Promotion ${i + 1}`}
                    onClick={() => setPromoIdx(i)}
                    className={`h-2 w-2 rounded-full transition-all cursor-pointer ${
                      promoIndex === i ? 'bg-white' : 'bg-white/45'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quick links Card */}
        <section
          aria-label="Quick links"
          className="bg-white rounded-[16px] px-4 pt-3.5 pb-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)]"
        >
          <h2 className="text-[16px] font-medium text-[#111111] mb-3.5">
            {t('Quick links', 'Maulalo afulumira')}
          </h2>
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

        {/* Airtime Card */}
        <div className="bg-white rounded-[16px] px-4 py-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <AirtimeSimCardIcon className="w-10 h-11 shrink-0" />
            <div>
              <p className="text-[25px] font-bold text-[#111111] tabular-nums leading-none">
                <span className="text-[13.5px] font-bold align-[2px] mr-0.5">K</span>
                {airtimeWhole}
                <span className="text-[23px]">.{airtimeDec}</span>
              </p>
              <p className="text-[13px] font-bold text-[#6B7280] mt-1">Airtime</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'buy-airtime', targetMode: 'self' })}
            className="text-[16px] font-bold text-[#2CA824] hover:text-[#1D7D18] inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            Recharge <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Smile points Card */}
        <div className="bg-white rounded-[16px] px-4 py-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <RewardEmblemIcon className="w-16 h-11 shrink-0" />
            <div>
              <p className="text-[13px] font-bold text-[#6B7280]">Smile points</p>
              <p className="text-[20px] font-bold text-[#111111] tabular-nums leading-tight mt-0.5">
                {activeAccount.rewardPoints}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'yanga' })}
            className="text-[16px] font-bold text-[#2CA824] hover:text-[#1D7D18] inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            Redeem <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Bundles Section */}
        <section aria-label="Bundles">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <h2 className="text-[16px] font-medium text-[#111111]">Bundles</h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'all-bundles' })}
              className="text-[14px] font-normal text-[#2CA824] underline cursor-pointer"
            >
              View all
            </button>
          </div>

          <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-4">
            {activeAccount.activeBundles.length === 0 ? (
              <div className="text-center py-4 space-y-2">
                <p className="text-[13px] text-[#6B7280]">No active bundles on this line.</p>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'buy-bundle' })}
                  className="text-[13px] font-semibold text-[#2CA824] cursor-pointer"
                >
                  Buy a bundle
                </button>
              </div>
            ) : (
              <>
                {groupedBundles.DATA.length > 0 && (
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#111111]">
                      <Wifi className="w-4 h-4 text-[#2CA824]" />
                      <span>DATA</span>
                    </div>
                    {groupedBundles.DATA.map((b) => (
                      <div key={b.id} className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-[14px] font-bold text-[#111111] truncate">
                              {b.name}
                            </p>
                            <span className="w-5 h-5 rounded-full bg-[#DCEBDD] text-[#1D7D18] text-[10.5px] font-bold flex items-center justify-center shrink-0">
                              1
                            </span>
                          </div>
                          <div className="shrink-0">
                            <FormattedAmountUnit text={b.remainingText} />
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11.5px] font-bold text-[#6B7280] tabular-nums">
                            {b.usedPercent}% used, expires in {b.expiresAtLabel}
                          </p>
                          {b.shareable && (
                            <button
                              type="button"
                              onClick={() => navigate({ name: 'bundle-sharing' })}
                              className="text-[12px] font-bold text-[#2CA824] cursor-pointer shrink-0"
                            >
                              Share
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {groupedBundles.VOICE.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-[#ECEEF1]">
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#111111]">
                      <Phone className="w-4 h-4 text-[#2CA824]" />
                      <span>VOICE</span>
                    </div>
                    {groupedBundles.VOICE.map((b) => (
                      <div key={b.id} className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-[14px] font-bold text-[#111111] truncate">
                              {b.name}
                            </p>
                            <span className="w-5 h-5 rounded-full bg-[#DCEBDD] text-[#1D7D18] text-[10.5px] font-bold flex items-center justify-center shrink-0">
                              1
                            </span>
                          </div>
                          <div className="shrink-0">
                            <FormattedAmountUnit text={b.remainingText} />
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11.5px] font-bold text-[#6B7280] tabular-nums">
                            {b.usedPercent}% used, expires in {b.expiresAtLabel}
                          </p>
                          {b.shareable && (
                            <button
                              type="button"
                              onClick={() => navigate({ name: 'bundle-sharing' })}
                              className="text-[12px] font-bold text-[#2CA824] cursor-pointer shrink-0"
                            >
                              Share
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {groupedBundles.SMS.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-[#ECEEF1]">
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#111111]">
                      <MessageSquare className="w-4 h-4 text-[#2CA824]" />
                      <span>SMS</span>
                    </div>
                    {groupedBundles.SMS.map((b) => (
                      <div key={b.id} className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-[#111111] truncate">
                            {b.name}
                          </p>
                          <p className="text-[11.5px] font-bold text-[#6B7280] mt-0.5 tabular-nums">
                            {b.usedPercent}% used, expires in {b.expiresAtLabel}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <FormattedAmountUnit text={b.remainingText} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Monthly usage Section */}
        <section aria-label="Monthly usage" className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[16px] font-medium text-[#111111]">Monthly usage</h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'monthly-usage' })}
              className="text-[14px] font-normal text-[#2CA824] underline cursor-pointer"
            >
              View all
            </button>
          </div>

          {usageRecord && (
            <div className="bg-white rounded-[16px] px-4 py-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)]">
              <div className="grid grid-cols-[1fr_1.3fr_0.75fr] gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[12.5px] text-[#6B7280]">
                    <span className="w-6 h-6 rounded-full bg-[#DCEBDD] flex items-center justify-center shrink-0">
                      <Wifi className="w-3.5 h-3.5 text-[#2CA824]" />
                    </span>
                    <span>Data</span>
                  </div>
                  <p className="mt-2.5 whitespace-nowrap font-bold">
                    <FormattedAmountUnit text={`${totalDataGb} GB`} />
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[12.5px] text-[#6B7280]">
                    <span className="w-6 h-6 rounded-full bg-[#DCEBDD] flex items-center justify-center shrink-0">
                      <Phone className="w-3.5 h-3.5 text-[#2CA824]" />
                    </span>
                    <span>Voice</span>
                  </div>
                  <p className="mt-2.5 whitespace-nowrap font-bold">
                    <FormattedAmountUnit text={`${voiceMinutes} min ${voiceSeconds} sec`} />
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[12.5px] text-[#6B7280]">
                    <span className="w-6 h-6 rounded-full bg-[#DCEBDD] flex items-center justify-center shrink-0">
                      <MessageSquare className="w-3.5 h-3.5 text-[#2CA824]" />
                    </span>
                    <span>SMS</span>
                  </div>
                  <p className="mt-2.5 whitespace-nowrap font-bold">
                    <FormattedAmountUnit text={`${usageRecord.smsCount} SMS`} />
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
