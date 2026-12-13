import React, { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  DollarSign,
  Fingerprint,
  Gift,
  Globe,
  KeyRound,
  RotateCcw,
  Shield,
  Smartphone,
  Store,
} from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { DEMO_MERCHANTS } from '../data/seedData';
import { ServiceId } from '../types';
import { formatKwacha } from '../utils/format';

export const ServiceDetailScreen: React.FC<{ serviceId: ServiceId }> = ({ serviceId }) => {
  const {
    state,
    navigate,
    submitSelfReversal,
    addStandingOrder,
    toggleStandingOrder,
    toggleBiometric,
    requestPin,
    showToast,
  } = useApp();

  const [soTitle, setSoTitle] = useState('');
  const [soRecipient, setSoRecipient] = useState('+265 ');
  const [soAmount, setSoAmount] = useState('5000');
  const [soFreq, setSoFreq] = useState<'Weekly' | 'Monthly'>('Monthly');
  const [revReason, setRevReason] = useState('Wrong recipient number entered');
  const [simSwapNote, setSimSwapNote] = useState('');

  const eligibleReversals = state.transactions.filter(
    (tx) =>
      tx.status === 'Successful' &&
      tx.direction === 'debit' &&
      (tx.category === 'money_sent' || tx.category === 'merchant_payment')
  );

  const titles: Record<ServiceId, string> = {
    'merchant-directory': 'Merchant Directory',
    'qr-payments': 'QR Merchant Payments',
    'airtime-sharing': 'Airtime Sharing',
    'data-sharing': 'Data Sharing',
    'yanga-tariffs': 'Yanga Dynamic Tariffs',
    'pasavute-advance': 'Pasavute Advance',
    'insurance-info': 'Insurance Information',
    'standing-orders': 'Standing Orders',
    'self-reversal': 'Self-Reversal',
    'promotions-rewards': 'Promotions & Rewards',
    'sim-management': 'SIM Management',
    'account-switching': 'Account Switching',
    'third-party-services': 'Third-Party Integrations',
    'biometric-setup': 'Biometric Setup',
    'pin-security': 'PIN Security',
    'fees-schedule': 'Demo Fees Schedule',
  };

  return (
    <div className="flex flex-col h-full bg-[#2BA823]">
      <SubScreenHeader title={titles[serviceId] || 'Service Details'} showPhonePill />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-6 pt-5 pb-10 space-y-4">
        {serviceId === 'merchant-directory' && (
          <>
            <div className="bg-[#E2F4E0] rounded-2xl p-3.5 text-[12px] text-[#1E7E17]">
              Verified Malawi sample merchant tills for Scan to Pay simulation.
            </div>
            {DEMO_MERCHANTS.map((m) => (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-[#D9DDE3] p-4 shadow-xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#E2F4E0] flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5 text-[#1E7E17]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[#111111] truncate">{m.name}</p>
                    <p className="text-[12px] text-[#777777]">
                      Till #{m.code} · {m.category} · {m.location}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'scan-pay' })}
                  className="px-3 h-9 rounded-xl bg-[#28A322] text-white text-[12px] font-bold shrink-0 cursor-pointer"
                >
                  Pay
                </button>
              </div>
            ))}
          </>
        )}

        {serviceId === 'standing-orders' && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!soTitle.trim() || Number(soAmount) < 500) return;
                addStandingOrder({
                  title: soTitle.trim(),
                  recipient: soRecipient.trim(),
                  amount: Number(soAmount),
                  frequency: soFreq,
                  nextRun: '2026-07-01',
                  active: true,
                });
                setSoTitle('');
              }}
              className="bg-white rounded-2xl border border-[#D9DDE3] p-4 shadow-xs space-y-3"
            >
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#28A322]" />
                <h2 className="text-[14px] font-bold text-[#111111]">
                  Schedule Demo Standing Order
                </h2>
              </div>
              <input
                type="text"
                value={soTitle}
                onChange={(e) => setSoTitle(e.target.value)}
                placeholder="Order name (e.g. Monthly Rent Support)"
                className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={soRecipient}
                  onChange={(e) => setSoRecipient(e.target.value)}
                  placeholder="+265 888 ..."
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
                  required
                />
                <input
                  type="number"
                  min={500}
                  value={soAmount}
                  onChange={(e) => setSoAmount(e.target.value)}
                  placeholder="Amount (MWK)"
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
                  required
                />
              </div>
              <div className="flex gap-2">
                {(['Weekly', 'Monthly'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSoFreq(f)}
                    className={`flex-1 h-9 rounded-xl text-[12px] font-bold border cursor-pointer ${
                      soFreq === f
                        ? 'bg-[#E2F4E0] border-[#28A322] text-[#1E7E17]'
                        : 'bg-[#F2F3F6] border-transparent text-[#777777]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
              >
                Create Demo Standing Order
              </button>
            </form>

            <div className="space-y-2.5">
              {state.standingOrders.map((so) => (
                <div
                  key={so.id}
                  className="bg-white rounded-2xl border border-[#D9DDE3] p-4 shadow-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-[13.5px] font-bold text-[#111111]">{so.title}</p>
                    <p className="text-[12px] text-[#777777] tabular-nums">
                      {formatKwacha(so.amount, false)} · {so.frequency} · Next {so.nextRun}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleStandingOrder(so.id)}
                    className={`px-3 h-8 rounded-full text-[11px] font-bold cursor-pointer ${
                      so.active
                        ? 'bg-[#E2F4E0] text-[#1E7E17]'
                        : 'bg-[#F2F3F6] text-[#777777]'
                    }`}
                  >
                    {so.active ? 'Active' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {serviceId === 'self-reversal' && (
          <>
            <div className="bg-[#F4B740]/20 border border-[#F4B740]/50 rounded-2xl p-3.5 text-[12px] text-[#92600A]">
              DEMO Self-Reversal: Eligible recent outgoing demo transfers can be reversed with PIN
              confirmation.
            </div>
            <div>
              <label className="text-[12px] font-semibold text-[#777777]">Reversal Reason</label>
              <input
                type="text"
                value={revReason}
                onChange={(e) => setRevReason(e.target.value)}
                className="w-full h-10 mt-1 rounded-xl bg-white border border-[#D9DDE3] px-3 text-[13px]"
              />
            </div>

            {eligibleReversals.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#D9DDE3] p-6 text-center text-[13px] text-[#777777]">
                No eligible completed outgoing demo transfers available to reverse.
              </div>
            ) : (
              <div className="space-y-2.5">
                {eligibleReversals.map((tx) => (
                  <div
                    key={tx.id}
                    className="bg-white rounded-2xl border border-[#D9DDE3] p-4 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-bold text-[#111111] truncate">{tx.title}</p>
                      <p className="text-[11.5px] text-[#777777] tabular-nums">
                        {tx.ref} · {formatKwacha(tx.amount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await requestPin({
                          title: 'Confirm Demo Reversal',
                          subtitle: `Reverse ${formatKwacha(tx.amount)} (${tx.ref})`,
                        });
                        if (!ok) return;
                        submitSelfReversal(tx.id, revReason);
                      }}
                      className="px-3 h-9 rounded-xl bg-[#28A322] text-white text-[12px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reverse
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {serviceId === 'promotions-rewards' && (
          <div className="space-y-3">
            {state.promotions
              .filter((p) => p.active)
              .map((promo) => (
                <div
                  key={promo.id}
                  className="bg-white rounded-2xl border border-[#D9DDE3] p-4 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-extrabold px-2 py-0.5 rounded bg-[#E2F4E0] text-[#1E7E17]">
                      {promo.badgeText}
                    </span>
                    <Gift className="w-4 h-4 text-[#28A322]" />
                  </div>
                  <h3 className="text-[15px] font-bold text-[#111111]">{promo.title}</h3>
                  <p className="text-[12.5px] text-[#777777]">{promo.subtitle}</p>
                  <button
                    type="button"
                    onClick={() => navigate(promo.targetRoute)}
                    className="h-9 px-4 rounded-xl bg-[#28A322] text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    {promo.ctaLabel}
                  </button>
                </div>
              ))}
          </div>
        )}

        {serviceId === 'sim-management' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#28A322]" />
              <h2 className="text-[14px] font-bold text-[#111111]">SIM Lifecycle & 4G Swap (DEMO)</h2>
            </div>
            <p className="text-[12.5px] text-[#777777]">
              Submit a simulated Keep My Number, SIM replacement, or eSIM upgrade request. Real SIM
              provisioning requires telco KYC integration.
            </p>
            <input
              type="text"
              value={simSwapNote}
              onChange={(e) => setSimSwapNote(e.target.value)}
              placeholder="Reason or ICCID reference (DEMO)"
              className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
            />
            <button
              type="button"
              onClick={() => {
                showToast('Demo SIM request logged');
                setSimSwapNote('');
              }}
              className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
            >
              Submit Demo SIM Request
            </button>
          </div>
        )}

        {serviceId === 'insurance-info' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <Shield className="w-6 h-6 text-[#28A322]" />
              <span className="text-[10.5px] font-extrabold px-2 py-0.5 rounded bg-[#F4B740]/20 text-[#92600A]">
                COMING SOON
              </span>
            </div>
            <h2 className="text-[15.5px] font-bold text-[#111111]">
              Micro-Insurance Underwriting
            </h2>
            <p className="text-[13px] text-[#777777] leading-relaxed">
              Hospital cash, funeral cover, and device protection plans will be enabled once an
              authorised Malawi insurance partner API is connected.
            </p>
          </div>
        )}

        {serviceId === 'third-party-services' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <Globe className="w-6 h-6 text-[#28A322]" />
              <span className="text-[10.5px] font-extrabold px-2 py-0.5 rounded bg-[#F4B740]/20 text-[#92600A]">
                INTEGRATION ROADMAP
              </span>
            </div>
            <h2 className="text-[15.5px] font-bold text-[#111111]">
              Third-Party Financial & Telecom Integrations
            </h2>
            <ul className="text-[12.5px] text-[#777777] space-y-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#28A322] shrink-0" />
                <span>National Switch / Bank Rails — Awaiting production gateway</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#28A322] shrink-0" />
                <span>ESCOM & Water Board Real-Time Vending — Simulated in DEMO</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#28A322] shrink-0" />
                <span>MNO USSD & Airtime Provisioning — Simulated in DEMO</span>
              </li>
            </ul>
          </div>
        )}

        {serviceId === 'biometric-setup' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <Fingerprint className="w-6 h-6 text-[#28A322]" />
              <h2 className="text-[15px] font-bold text-[#111111]">Biometric Payment Preference</h2>
            </div>
            <p className="text-[13px] text-[#777777]">
              Status:{' '}
              <strong className="text-[#111111]">
                {state.currentUser.biometricEnabled ? 'Enabled' : 'Disabled'}
              </strong>
            </p>
            <button
              type="button"
              onClick={toggleBiometric}
              className="w-full h-11 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
            >
              {state.currentUser.biometricEnabled ? 'Disable Biometric' : 'Enable Biometric'}
            </button>
          </div>
        )}

        {serviceId === 'pin-security' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-6 h-6 text-[#28A322]" />
              <h2 className="text-[15px] font-bold text-[#111111]">Demo PIN Management</h2>
            </div>
            <p className="text-[13px] text-[#777777]">
              Manage or rotate your salted SHA-256 Demo PIN directly in Profile & Settings.
            </p>
            <button
              type="button"
              onClick={() => navigate({ name: 'profile' })}
              className="w-full h-11 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
            >
              Open Profile Security
            </button>
          </div>
        )}

        {serviceId === 'fees-schedule' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-[#28A322]" />
              <h2 className="text-[15px] font-bold text-[#111111]">MWK Demo Fees Schedule</h2>
            </div>
            <div className="divide-y divide-[#D9DDE3]/60 text-[12.5px]">
              <div className="py-2 flex justify-between">
                <span className="text-[#777777]">MobiWallet Transfer (up to K2,000)</span>
                <strong className="tabular-nums">K50</strong>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#777777]">MobiWallet Transfer (K2,001 – K10,000)</span>
                <strong className="tabular-nums">K150</strong>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#777777]">MobiWallet Transfer (K10,001 – K50,000)</span>
                <strong className="tabular-nums">K350</strong>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#777777]">Agent Cash Out (up to K2,500)</span>
                <strong className="tabular-nums">K150</strong>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#777777]">Agent Cash Out (K2,501 – K10,000)</span>
                <strong className="tabular-nums">K450</strong>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#777777]">Bundle Purchase & Scan to Pay</span>
                <strong className="text-[#1E7E17]">Free</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
