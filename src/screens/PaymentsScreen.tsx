import React, { useState } from 'react';
import {
  Building2,
  ChevronRight,
  Droplets,
  GraduationCap,
  HeartPulse,
  MoreHorizontal,
  Search,
  Store,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { PAYMENT_CATEGORIES } from '../data/seedData';
import { PaymentCategoryId, PaymentProvider } from '../types';
import { formatKwacha } from '../utils/format';

export const PaymentsScreen: React.FC<{ initialCategory?: PaymentCategoryId }> = ({
  initialCategory,
}) => {
  const { state, payProvider, requestPin } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<PaymentCategoryId | null>(
    initialCategory || null
  );
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [reference, setReference] = useState('');
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [error, setError] = useState('');

  const categoryIcon = (id: PaymentCategoryId) => {
    switch (id) {
      case 'electricity':
        return <Zap className="w-5 h-5 text-[#1E7E17]" />;
      case 'water':
        return <Droplets className="w-5 h-5 text-[#1E7E17]" />;
      case 'television':
        return <Tv className="w-5 h-5 text-[#1E7E17]" />;
      case 'internet':
        return <Wifi className="w-5 h-5 text-[#1E7E17]" />;
      case 'school_fees':
        return <GraduationCap className="w-5 h-5 text-[#1E7E17]" />;
      case 'merchant':
        return <Store className="w-5 h-5 text-[#1E7E17]" />;
      case 'government':
        return <Building2 className="w-5 h-5 text-[#1E7E17]" />;
      case 'insurance':
        return <HeartPulse className="w-5 h-5 text-[#1E7E17]" />;
      default:
        return <MoreHorizontal className="w-5 h-5 text-[#1E7E17]" />;
    }
  };

  const providers = state.paymentProviders.filter((p) => {
    if (!p.active) return false;
    if (selectedCategory && p.categoryId !== selectedCategory) return false;
    if (searchQuery.trim()) {
      return p.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    }
    return true;
  });

  const numericAmount = Number(amount) || 0;

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedProvider) return;
    if (!reference.trim()) return setError('Enter account or reference number.');
    if (numericAmount < 200) return setError('Minimum bill payment is K200.');
    if (state.walletBalance < numericAmount + selectedProvider.fee) {
      return setError('Insufficient demo wallet balance.');
    }
    setStep('confirm');
  };

  const handleConfirmPay = async () => {
    if (!selectedProvider) return;
    const ok = await requestPin({
      title: 'Confirm Demo Payment',
      subtitle: `Pay ${formatKwacha(numericAmount)} to ${selectedProvider.name}`,
    });
    if (!ok) return;

    const res = payProvider({
      provider: selectedProvider,
      reference: reference.trim(),
      amount: numericAmount,
    });
    if (!res.ok) {
      setError(res.error || 'Payment failed.');
      setStep('form');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader
        title={
          selectedProvider
            ? selectedProvider.name
            : selectedCategory
              ? PAYMENT_CATEGORIES.find((c) => c.id === selectedCategory)?.name || 'Payments'
              : 'Payments'
        }
      />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-6 py-5 space-y-4">
        {selectedProvider ? (
          step === 'form' ? (
            <form onSubmit={handleReview} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedProvider(null);
                  setError('');
                }}
                className="text-[13px] font-bold text-[#28A322] hover:underline cursor-pointer"
              >
                ← Back to providers
              </button>

              <div className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-[#111111]">{selectedProvider.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#E2F4E0] text-[#1E7E17]">
                    {selectedProvider.integrationStatus}
                  </span>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                    Account / Reference Number
                  </label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder={selectedProvider.referencePlaceholder}
                    className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px] font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                    Amount (MWK)
                  </label>
                  <input
                    type="number"
                    min={200}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter MWK amount"
                    className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[15px] font-bold tabular-nums"
                  />
                </div>

                <div className="pt-2 border-t border-[#D9DDE3]/70 flex justify-between text-[13px]">
                  <span className="text-[#777777]">Service Charge</span>
                  <span className="font-semibold tabular-nums">{formatKwacha(selectedProvider.fee)}</span>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#FF3B30]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#28A322] hover:bg-[#1E7E17] text-white text-[15px] font-bold cursor-pointer"
              >
                Review Payment
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="text-[13px] font-bold text-[#28A322] hover:underline cursor-pointer"
              >
                ← Edit payment
              </button>

              <div className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-3 text-[13.5px]">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-bold text-[#111111]">Payment Summary</h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F4B740]/20 text-[#92600A]">
                    SIMULATED DEMO
                  </span>
                </div>
                <div className="divide-y divide-[#D9DDE3]/70">
                  <div className="py-2 flex justify-between">
                    <span className="text-[#777777]">Provider</span>
                    <span className="font-bold">{selectedProvider.name}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-[#777777]">Account / Ref</span>
                    <span className="font-mono-num font-semibold">{reference}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-[#777777]">Amount</span>
                    <span className="font-bold tabular-nums">{formatKwacha(numericAmount)}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-[#777777]">Fee</span>
                    <span className="font-semibold tabular-nums">{formatKwacha(selectedProvider.fee)}</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-[15px] font-extrabold">
                    <span>Total Debit</span>
                    <span className="text-[#1E7E17] tabular-nums">
                      {formatKwacha(numericAmount + selectedProvider.fee)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmPay}
                  className="w-full h-12 rounded-xl bg-[#28A322] hover:bg-[#1E7E17] text-white text-[15px] font-bold cursor-pointer"
                >
                  Confirm & Pay (DEMO)
                </button>
              </div>
            </div>
          )
        ) : (
          <>
            <div className="relative">
              <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search providers (ESCOM, Water, DStv, School...)"
                className="w-full h-11 rounded-xl bg-white border border-[#D9DDE3] pl-10 pr-3.5 text-[13.5px]"
              />
            </div>

            {selectedCategory || searchQuery.trim() ? (
              <div className="space-y-3">
                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="text-[13px] font-bold text-[#28A322] hover:underline cursor-pointer"
                  >
                    ← All 9 payment categories
                  </button>
                )}
                <div className="bg-white rounded-2xl border border-[#D9DDE3] divide-y divide-[#D9DDE3]/60 overflow-hidden">
                  {providers.length === 0 ? (
                    <p className="p-6 text-center text-[13px] text-[#777777]">No matching providers found.</p>
                  ) : (
                    providers.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedProvider(p);
                          setReference(p.id === 'prov-1' ? '04218890124' : '');
                          setStep('form');
                        }}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F2F3F6]/60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-[14px] font-bold text-[#111111] truncate">{p.name}</p>
                            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#E2F4E0] text-[#1E7E17] shrink-0">
                              {p.integrationStatus}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[#777777]">
                            Charge: {formatKwacha(p.fee)}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#777777] shrink-0" />
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#D9DDE3] divide-y divide-[#D9DDE3]/60 overflow-hidden">
                {PAYMENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F2F3F6]/60 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#E2F4E0] flex items-center justify-center shrink-0">
                        {categoryIcon(cat.id)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-bold text-[#111111] truncate">{cat.name}</p>
                        <p className="text-[11.5px] text-[#777777] truncate">{cat.description}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#777777] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
