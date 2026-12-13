import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock,
  Flame,
  Plus,
  Search,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  Wallet,
  Zap,
} from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { BUNDLE_CATEGORIES } from '../data/seedData';
import { BundleCategoryId, BundleOffer, YangaOffer } from '../types';
import { formatKwacha, formatMK } from '../utils/format';
import { formatMalawiPhoneDisplay, isValidMalawiPhone } from '../utils/security';

type VideoBundleGroup = {
  id: string;
  label: string;
  categories: BundleCategoryId[];
};

const VIDEO_BUNDLE_GROUPS: VideoBundleGroup[] = [
  { id: 'superflex', label: 'Mixit SuperFlex', categories: ['custom', 'monthly'] },
  { id: 'mixit', label: 'Mixit', categories: ['daily', 'weekly', 'social', 'mifi_router'] },
  { id: 'internet', label: 'Internet', categories: ['internet'] },
  { id: 'voice', label: 'Voice', categories: ['voice'] },
  { id: 'sms', label: 'SMS', categories: ['sms'] },
];

export const BuyBundleScreen: React.FC<{ initialCategory?: BundleCategoryId }> = ({
  initialCategory,
}) => {
  const { state, activeAccount, buyBundle, requestPin } = useApp();
  const [loading, setLoading] = useState(true);
  const [activeGroup, setActiveGroup] = useState<string | null>(
    initialCategory ? 'all' : null
  );
  const [categoryFilter, setCategoryFilter] = useState<BundleCategoryId | 'all'>(
    initialCategory || 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOffer, setSelectedOffer] = useState<BundleOffer | null>(null);
  const [recipientMode, setRecipientMode] = useState<'self' | 'other'>('self');
  const [otherPhone, setOtherPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'airtime'>('wallet');
  const [error, setError] = useState('');

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 240);
    return () => window.clearTimeout(t);
  }, []);

  const activeBundles = state.bundleCatalogue.filter((b) => b.active);
  const groupObj = VIDEO_BUNDLE_GROUPS.find((g) => g.id === activeGroup);

  const filtered = activeBundles.filter((b) => {
    if (categoryFilter !== 'all') {
      if (b.categoryId !== categoryFilter) return false;
    } else if (groupObj && !groupObj.categories.includes(b.categoryId)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        b.name.toLowerCase().includes(q) ||
        b.allowanceText.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const recommended = activeBundles.filter((b) => b.recommended);
  const popular = activeBundles.filter((b) => b.popular);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffer) return;
    setError('');
    const targetPhone = recipientMode === 'self' ? activeAccount.phoneNumber : otherPhone;
    if (recipientMode === 'other' && !isValidMalawiPhone(targetPhone)) {
      return setError('Enter a valid +265 Malawi number.');
    }

    if (paymentMethod === 'wallet') {
      if (state.walletBalance < selectedOffer.price) {
        return setError('Insufficient wallet balance.');
      }
      const ok = await requestPin({
        title: 'Wallet PIN',
        subtitle: `Confirm ${selectedOffer.name} (${formatMK(selectedOffer.price)})`,
      });
      if (!ok) return;
    }

    const res = buyBundle(selectedOffer, targetPhone, paymentMethod);
    if (!res.ok) return setError(res.error || 'Could not complete purchase.');
    setSelectedOffer(null);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader
        title={selectedOffer ? 'Bundle Confirmation' : 'Buy bundle'}
        showPhonePill
      />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 py-5 space-y-4">
        {loading ? (
          /* Skeleton shimmer matching video 00:02 */
          <div className="space-y-3">
            <h2 className="text-[16px] font-bold text-[#111111]">Bundles</h2>
            <div className="bg-white rounded-[16px] overflow-hidden divide-y divide-[#ECEEF1]">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="px-4 py-4">
                  <div className="h-5 w-2/3 rounded-md skeleton-shimmer" />
                </div>
              ))}
            </div>
          </div>
        ) : selectedOffer ? (
          <form onSubmit={handleCheckout} className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setSelectedOffer(null);
                setError('');
              }}
              className="text-[13px] font-semibold text-[#28A322] hover:underline cursor-pointer"
            >
              ← Back to bundles
            </button>

            <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-2">
              <h2 className="text-[18px] font-bold text-[#111111]">{selectedOffer.name}</h2>
              <p className="text-[13px] text-[#6B7280]">{selectedOffer.description}</p>
              <div className="pt-2 border-t border-[#ECEEF1] flex items-center justify-between text-[13.5px]">
                <span className="text-[#6B7280]">
                  {selectedOffer.allowanceText} · {selectedOffer.validity}
                </span>
                <span className="text-[19px] font-extrabold text-[#1D7D18] tabular-nums">
                  {formatMK(selectedOffer.price)}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-3">
              <p className="text-[13px] font-bold text-[#111111]">Recipient Number (+265)</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRecipientMode('self')}
                  className={`h-10 rounded-xl text-[12.5px] font-semibold border cursor-pointer ${
                    recipientMode === 'self'
                      ? 'bg-[#DFF3DE] border-[#28A322] text-[#1D7D18]'
                      : 'bg-[#F3F4F6] border-transparent text-[#6B7280]'
                  }`}
                >
                  My Active Line
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientMode('other')}
                  className={`h-10 rounded-xl text-[12.5px] font-semibold border cursor-pointer ${
                    recipientMode === 'other'
                      ? 'bg-[#DFF3DE] border-[#28A322] text-[#1D7D18]'
                      : 'bg-[#F3F4F6] border-transparent text-[#6B7280]'
                  }`}
                >
                  Another +265 Line
                </button>
              </div>
              {recipientMode === 'self' ? (
                <p className="text-[13px] font-semibold text-[#111111] bg-[#F3F4F6] px-3 py-2.5 rounded-xl tabular-nums">
                  {activeAccount.alias} · {formatMalawiPhoneDisplay(activeAccount.phoneNumber)}
                </p>
              ) : (
                <input
                  type="tel"
                  value={otherPhone}
                  onChange={(e) => setOtherPhone(e.target.value)}
                  placeholder="+265 888 123 456"
                  className="w-full h-11 rounded-xl border border-[#E5E7EB] px-3.5 text-[14px] tabular-nums"
                />
              )}
            </div>

            <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-2.5">
              <p className="text-[13px] font-bold text-[#111111]">Payment Source</p>
              <button
                type="button"
                onClick={() => setPaymentMethod('wallet')}
                className={`w-full p-3 rounded-xl border flex items-center justify-between cursor-pointer ${
                  paymentMethod === 'wallet' ? 'border-[#28A322] bg-[#DFF3DE]/50' : 'border-[#E5E7EB]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Wallet className="w-4.5 h-4.5 text-[#1D7D18]" />
                  <span className="text-[13.5px] font-semibold">MobiWallet Balance</span>
                </div>
                {paymentMethod === 'wallet' && <Check className="w-4 h-4 text-[#28A322]" />}
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('airtime')}
                className={`w-full p-3 rounded-xl border flex items-center justify-between cursor-pointer ${
                  paymentMethod === 'airtime' ? 'border-[#28A322] bg-[#DFF3DE]/50' : 'border-[#E5E7EB]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Smartphone className="w-4.5 h-4.5 text-[#1D7D18]" />
                  <span className="text-[13.5px] font-semibold">
                    Airtime ({formatKwacha(activeAccount.airtime)})
                  </span>
                </div>
                {paymentMethod === 'airtime' && <Check className="w-4 h-4 text-[#28A322]" />}
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#FF3B30]">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#28A322] hover:bg-[#1D7D18] text-white text-[15px] font-bold cursor-pointer"
            >
              Confirm Purchase ({formatMK(selectedOffer.price)})
            </button>
          </form>
        ) : !activeGroup ? (
          /* Clean 5-category list matching video 00:03 */
          <div className="space-y-3">
            <h2 className="text-[16px] font-bold text-[#111111]">Bundles</h2>
            <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] divide-y divide-[#ECEEF1] overflow-hidden">
              {VIDEO_BUNDLE_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setActiveGroup(g.id);
                    setCategoryFilter(g.categories.length === 1 ? g.categories[0] : 'all');
                  }}
                  className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#F3F4F6]/60 transition-colors cursor-pointer min-h-[56px]"
                >
                  <span className="text-[15px] font-normal text-[#111111]">{g.label}</span>
                  <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveGroup('all');
                setCategoryFilter('all');
              }}
              className="w-full py-2.5 text-[13px] font-medium text-[#28A322] hover:underline cursor-pointer"
            >
              View all bundle categories
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setActiveGroup(null);
                  setCategoryFilter('all');
                  setSearchQuery('');
                }}
                className="text-[13px] font-semibold text-[#28A322] hover:underline cursor-pointer"
              >
                ← Bundle categories
              </button>
              {groupObj && (
                <span className="text-[12.5px] font-semibold text-[#6B7280]">
                  {groupObj.label}
                </span>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search daily, social, MiFi, voice..."
                className="w-full h-11 rounded-xl bg-white border border-[#E5E7EB] pl-10 pr-3.5 text-[13.5px]"
              />
            </div>

            {/* Category Filter Buttons */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => {
                  setActiveGroup('all');
                  setCategoryFilter('all');
                }}
                className={`h-8 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === 'all' && activeGroup === 'all'
                    ? 'bg-[#28A322] text-white'
                    : 'bg-white border border-[#E5E7EB] text-[#111111]'
                }`}
              >
                All Categories
              </button>
              {BUNDLE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveGroup('all');
                    setCategoryFilter(cat.id);
                  }}
                  className={`h-8 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-[#28A322] text-white'
                      : 'bg-white border border-[#E5E7EB] text-[#111111]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {activeGroup === 'all' && categoryFilter === 'all' && !searchQuery.trim() && (
              <>
                <section className="space-y-2">
                  <h2 className="text-[13px] font-bold text-[#111111] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#28A322]" /> Recommended Bundles
                  </h2>
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                    {recommended.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedOffer(b)}
                        className="w-[215px] shrink-0 bg-white rounded-[16px] p-3.5 shadow-[0_1px_6px_rgba(0,0,0,0.03)] text-left hover:ring-1 hover:ring-[#28A322] cursor-pointer space-y-1.5"
                      >
                        <p className="text-[11px] font-semibold text-[#28A322]">Recommended</p>
                        <p className="text-[14px] font-bold text-[#111111] truncate">{b.name}</p>
                        <p className="text-[12px] text-[#6B7280]">{b.allowanceText} · {b.validity}</p>
                        <p className="text-[15px] font-extrabold text-[#1D7D18] tabular-nums">
                          {formatMK(b.price)}
                        </p>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="space-y-2">
                  <h2 className="text-[13px] font-bold text-[#111111] flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-[#F4B740]" /> Most Popular
                  </h2>
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {popular.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedOffer(b)}
                        className="px-3 py-2 rounded-xl bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#111111] whitespace-nowrap shrink-0 hover:border-[#28A322] cursor-pointer"
                      >
                        {b.name} · <span className="text-[#28A322]">{formatMK(b.price)}</span>
                      </button>
                    ))}
                  </div>
                </section>
              </>
            )}

            <section className="space-y-2.5">
              <h2 className="text-[13.5px] font-bold text-[#111111]">
                {categoryFilter === 'all'
                  ? groupObj?.label || 'All Bundles'
                  : BUNDLE_CATEGORIES.find((c) => c.id === categoryFilter)?.name}
              </h2>
              {filtered.length === 0 ? (
                <div className="bg-white rounded-[16px] p-6 text-center text-[13px] text-[#6B7280]">
                  No bundles found matching your filter.
                </div>
              ) : (
                filtered.map((b) => (
                  <div
                    key={b.id}
                    className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[14.5px] font-bold text-[#111111]">{b.name}</p>
                      <p className="text-[12px] font-semibold text-[#1D7D18]">
                        {b.allowanceText} · Valid {b.validity}
                      </p>
                      <p className="text-[11.5px] text-[#6B7280] line-clamp-2">{b.description}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-1.5">
                      <p className="text-[14.5px] font-extrabold text-[#111111] tabular-nums">
                        {formatMK(b.price)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedOffer(b)}
                        className="px-3.5 h-9 rounded-xl bg-[#28A322] hover:bg-[#1D7D18] text-white text-[12px] font-bold cursor-pointer"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export const BuyAirtimeScreen: React.FC<{ targetMode?: 'self' | 'other' }> = ({
  targetMode = 'self',
}) => {
  const { activeAccount, state, buyAirtime, requestPin } = useApp();
  const [mode, setMode] = useState<'self' | 'other'>(targetMode);
  const [phone, setPhone] = useState(
    targetMode === 'self' ? activeAccount.phoneNumber : state.beneficiaries[0]?.phoneNumber || ''
  );
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'wallet' | 'bank_demo'>('wallet');
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [error, setError] = useState('');

  const numericAmount = Number(amount) || 0;
  const effectivePhone = mode === 'self' ? activeAccount.phoneNumber : phone;

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidMalawiPhone(effectivePhone)) return setError('Enter a valid +265 number.');
    if (numericAmount < 50) return setError('Minimum airtime amount is K50.');
    if (method === 'wallet' && state.walletBalance < numericAmount) {
      return setError('Insufficient wallet balance.');
    }
    setStep('confirm');
  };

  const handleConfirm = async () => {
    if (method === 'wallet') {
      const ok = await requestPin({
        title: 'Wallet PIN',
        subtitle: `Buy ${formatKwacha(numericAmount)} airtime for ${formatMalawiPhoneDisplay(effectivePhone)}`,
      });
      if (!ok) return;
    }
    const res = buyAirtime(numericAmount, effectivePhone, method);
    if (!res.ok) {
      setError(res.error || 'Top-up failed.');
      setStep('form');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Recharge airtime" showPhonePill />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 py-5 space-y-4">
        {step === 'form' ? (
          <form onSubmit={handleReview} className="space-y-4">
            <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('self')}
                  className={`h-10 rounded-xl text-[12.5px] font-semibold border cursor-pointer ${
                    mode === 'self'
                      ? 'bg-[#DFF3DE] border-[#28A322] text-[#1D7D18]'
                      : 'bg-[#F3F4F6] border-transparent text-[#6B7280]'
                  }`}
                >
                  For Myself
                </button>
                <button
                  type="button"
                  onClick={() => setMode('other')}
                  className={`h-10 rounded-xl text-[12.5px] font-semibold border cursor-pointer ${
                    mode === 'other'
                      ? 'bg-[#DFF3DE] border-[#28A322] text-[#1D7D18]'
                      : 'bg-[#F3F4F6] border-transparent text-[#6B7280]'
                  }`}
                >
                  Another +265 Number
                </button>
              </div>

              {mode === 'other' && (
                <>
                  <div>
                    <p className="text-[11.5px] font-semibold text-[#6B7280] mb-1.5">Saved Contacts</p>
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                      {state.beneficiaries.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setPhone(b.phoneNumber)}
                          className="px-3 py-1.5 rounded-lg bg-[#DFF3DE] text-[#1D7D18] text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {b.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+265 888 201 944"
                    className="w-full h-11 rounded-xl border border-[#E5E7EB] px-3.5 text-[14px] tabular-nums"
                  />
                </>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                  Airtime Amount (MWK)
                </label>
                <input
                  type="number"
                  min={50}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter custom MWK amount"
                  className="w-full h-11 rounded-xl border border-[#E5E7EB] px-3.5 text-[15px] font-bold tabular-nums"
                />
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {[200, 500, 1000, 2500].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setAmount(String(v))}
                      className="h-9 rounded-lg bg-[#DFF3DE] text-[#1D7D18] text-[12px] font-bold tabular-nums cursor-pointer"
                    >
                      K{v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[12px] font-semibold text-[#111111] mb-1.5">Payment Method</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMethod('wallet')}
                    className={`p-2.5 rounded-xl border text-[12.5px] font-semibold cursor-pointer ${
                      method === 'wallet'
                        ? 'border-[#28A322] bg-[#DFF3DE]/50 text-[#1D7D18]'
                        : 'border-[#E5E7EB] text-[#6B7280]'
                    }`}
                  >
                    MobiWallet
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod('bank_demo')}
                    className={`p-2.5 rounded-xl border text-[12.5px] font-semibold cursor-pointer ${
                      method === 'bank_demo'
                        ? 'border-[#28A322] bg-[#DFF3DE]/50 text-[#1D7D18]'
                        : 'border-[#E5E7EB] text-[#6B7280]'
                    }`}
                  >
                    Bank Card
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#FF3B30]">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#28A322] hover:bg-[#1D7D18] text-white text-[15px] font-bold cursor-pointer"
            >
              Next
            </button>
          </form>
        ) : (
          <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-3 text-[13.5px]">
            <h2 className="text-[16px] font-bold text-[#111111]">Confirm Airtime Purchase</h2>
            <div className="divide-y divide-[#ECEEF1]">
              <div className="py-2 flex justify-between">
                <span className="text-[#6B7280]">Recipient</span>
                <span className="font-mono-num font-bold">{formatMalawiPhoneDisplay(effectivePhone)}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#6B7280]">Amount</span>
                <span className="font-bold tabular-nums">{formatKwacha(numericAmount)}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#6B7280]">Payment Method</span>
                <span className="font-semibold">{method === 'wallet' ? 'MobiWallet' : 'Linked Bank'}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="h-11 rounded-xl border border-[#E5E7EB] font-semibold cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="h-11 rounded-xl bg-[#28A322] text-white font-bold cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const BundleSharingScreen: React.FC = () => {
  const { activeAccount, state, shareBundle, addBeneficiary, removeBeneficiary } = useApp();
  const shareable = activeAccount.activeBundles.filter((b) => b.shareable);
  const [bundleId, setBundleId] = useState(shareable[0]?.id || '');
  const [recipientPhone, setRecipientPhone] = useState(state.beneficiaries[0]?.phoneNumber || '');
  const [shareAmt, setShareAmt] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [error, setError] = useState('');

  const shareBeneficiaries = state.beneficiaries.filter((b) => b.forBundleSharing);

  const handleShare = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!bundleId) return setError('No shareable bundle selected.');
    const res = shareBundle(bundleId, recipientPhone, Number(shareAmt) || 0);
    if (!res.ok) return setError(res.error || 'Could not share bundle.');
    setShareAmt('');
  };

  const handleAddBen = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = addBeneficiary({
      name: newName,
      phoneNumber: newPhone,
      channel: 'MobiWallet',
      forBundleSharing: true,
    });
    if (!res.ok) return setError(res.error || 'Could not add beneficiary.');
    setNewName('');
    setNewPhone('');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Bundle sharing" showPhonePill />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 py-5 space-y-5">
        <form onSubmit={handleShare} className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#111111]">Share Eligible Bundle</h2>
            <Share2 className="w-4.5 h-4.5 text-[#28A322]" />
          </div>

          {shareable.length === 0 ? (
            <p className="text-[13px] text-[#6B7280]">You have no shareable active bundles right now.</p>
          ) : (
            <>
              <select
                value={bundleId}
                onChange={(e) => setBundleId(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#E5E7EB] px-3 text-[13.5px] bg-white"
              >
                {shareable.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.remainingText} available)
                  </option>
                ))}
              </select>

              <input
                type="tel"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="Recipient +265 number"
                className="w-full h-11 rounded-xl border border-[#E5E7EB] px-3.5 text-[14px] tabular-nums"
              />

              <input
                type="number"
                step="0.5"
                value={shareAmt}
                onChange={(e) => setShareAmt(e.target.value)}
                placeholder="Amount to share (e.g. 1 or 15)"
                className="w-full h-11 rounded-xl border border-[#E5E7EB] px-3.5 text-[14px] tabular-nums"
              />

              {error && <p className="text-[12.5px] text-[#FF3B30] font-semibold">{error}</p>}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#28A322] hover:bg-[#1D7D18] text-white font-bold cursor-pointer"
              >
                Confirm Bundle Share
              </button>
            </>
          )}
        </form>

        <section className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#111111]">
              Sharing Beneficiaries ({shareBeneficiaries.length}/{state.settings.maxBundleBeneficiaries})
            </h3>
          </div>

          <div className="space-y-2">
            {shareBeneficiaries.map((b) => (
              <div key={b.id} className="p-2.5 rounded-xl bg-[#F3F4F6] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setRecipientPhone(b.phoneNumber)}
                  className="text-left flex-1 cursor-pointer"
                >
                  <p className="text-[13px] font-bold text-[#111111]">{b.name}</p>
                  <p className="text-[11.5px] text-[#6B7280] tabular-nums">
                    {formatMalawiPhoneDisplay(b.phoneNumber)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => removeBeneficiary(b.id)}
                  aria-label="Remove beneficiary"
                  className="w-8 h-8 rounded-lg hover:bg-[#FF3B30]/10 text-[#FF3B30] flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddBen} className="pt-2 border-t border-[#ECEEF1] space-y-2">
            <p className="text-[12px] font-bold text-[#111111] flex items-center gap-1">
              <Plus className="w-3.5 h-3.5 text-[#28A322]" /> Add Sharing Beneficiary
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name"
                className="h-10 rounded-xl border border-[#E5E7EB] px-3 text-[13px]"
              />
              <input
                type="tel"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+265..."
                className="h-10 rounded-xl border border-[#E5E7EB] px-3 text-[13px] tabular-nums"
              />
            </div>
            <button type="submit" className="w-full h-10 rounded-xl bg-[#DFF3DE] text-[#1D7D18] text-[13px] font-bold cursor-pointer">
              Save Beneficiary
            </button>
          </form>
        </section>

        <section className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-2.5">
          <h3 className="text-[14px] font-bold text-[#111111]">Bundle Sharing History</h3>
          {state.bundleShareHistory.map((h) => (
            <div key={h.id} className="py-2 border-b last:border-b-0 border-[#ECEEF1] flex justify-between text-[12.5px]">
              <div>
                <p className="font-bold text-[#111111]">{h.bundleName} ({h.amountText})</p>
                <p className="text-[#6B7280] tabular-nums">To {formatMalawiPhoneDisplay(h.recipientPhone)} · {h.timestamp}</p>
              </div>
              <span className="font-mono-num text-[11px] text-[#1D7D18]">{h.ref}</span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};

export const YangaScreen: React.FC = () => {
  const { state, activeAccount, buyYangaOffer, requestPin } = useApp();
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const formatCountdown = (endsAt: number) => {
    const diff = Math.max(0, Math.floor((endsAt - now) / 1000));
    const hrs = Math.floor(diff / 3600);
    const mins = Math.floor((diff % 3600) / 60);
    const secs = diff % 60;
    return `${String(hrs).padStart(2, '0')}h : ${String(mins).padStart(2, '0')}m : ${String(secs).padStart(2, '0')}s`;
  };

  const handleBuy = async (offer: YangaOffer) => {
    setError('');
    const ok = await requestPin({
      title: 'Wallet PIN',
      subtitle: `Activate ${offer.name} (${formatMK(offer.offerPrice)})`,
    });
    if (!ok) return;
    const res = buyYangaOffer(offer, activeAccount.phoneNumber);
    if (!res.ok) setError(res.error || 'Could not activate offer.');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Yanga Offers" showPhonePill />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 py-5 space-y-4">
        <div className="rounded-[16px] bg-[#1D7D18] text-white p-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold">Yanga Flash Offers</h2>
            <p className="text-[12px] text-white/85 mt-0.5">
              Time-limited data and voice offers for your active line.
            </p>
          </div>
          <Zap className="w-8 h-8 text-[#F4B740] shrink-0" />
        </div>

        {error && (
          <div className="rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#FF3B30]">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {state.yangaOffers
            .filter((y) => y.active)
            .map((offer) => (
              <div key={offer.id} className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[#28A322]">
                      {offer.tag} · -{offer.discountPercent}%
                    </p>
                    <h3 className="text-[15.5px] font-bold text-[#111111] mt-1">{offer.name}</h3>
                    <p className="text-[12.5px] text-[#6B7280]">
                      {offer.allowanceText} · Valid {offer.validity}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-[#6B7280] line-through tabular-nums">
                      {formatMK(offer.normalPrice)}
                    </p>
                    <p className="text-[16px] font-extrabold text-[#28A322] tabular-nums">
                      {formatMK(offer.offerPrice)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#ECEEF1]">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-mono-num font-bold text-[#92600A]">
                    <Clock className="w-3.5 h-3.5" /> {formatCountdown(offer.endsAtTimestamp)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleBuy(offer)}
                    className="px-4 h-9 rounded-xl bg-[#28A322] hover:bg-[#1D7D18] text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    Activate
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export const PasavuteScreen: React.FC = () => {
  const { state, requestPasavuteAdvance, repayPasavuteAdvance, requestPin } = useApp();
  const [selectedOpt, setSelectedOpt] = useState<{ kind: 'Airtime' | 'Data'; val: number; label: string } | null>(null);
  const [error, setError] = useState('');

  const outstanding = state.pasavuteHistory.find((p) => p.status === 'Outstanding');

  const options: { kind: 'Airtime' | 'Data'; val: number; label: string }[] = [
    { kind: 'Airtime', val: 500, label: 'K500 Airtime Advance' },
    { kind: 'Airtime', val: 1500, label: 'K1,500 Airtime Advance' },
    { kind: 'Data', val: 800, label: '600MB Data Advance' },
    { kind: 'Data', val: 1800, label: '1.5GB Data Advance' },
  ];

  const handleConfirmBorrow = async () => {
    if (!selectedOpt) return;
    setError('');
    const ok = await requestPin({
      title: 'Wallet PIN',
      subtitle: `${selectedOpt.label} (+10% service fee)`,
    });
    if (!ok) return;

    const res = requestPasavuteAdvance(selectedOpt.kind, selectedOpt.val, selectedOpt.label);
    if (!res.ok) setError(res.error || 'Advance unavailable.');
    else setSelectedOpt(null);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Pasavute Advance" showPhonePill />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 py-5 space-y-4">
        <div className="bg-gradient-to-r from-[#1A6B17] to-[#34B82B] rounded-[16px] p-5 text-white space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-white/90">Available Advance Limit</span>
            <span className="text-[12px] font-semibold">
              {outstanding ? 'Repayment Due' : 'Eligible'}
            </span>
          </div>
          <p className="text-[24px] font-bold tabular-nums">
            {formatKwacha(outstanding ? 0 : state.pasavuteEligibleLimit)}
          </p>
          <p className="text-[12px] text-white/85">10% flat service fee</p>
        </div>

        {outstanding && (
          <div className="bg-white rounded-[16px] p-4 border border-[#F4B740] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold text-[#92600A]">Outstanding Advance</span>
              <span className="text-[16px] font-extrabold text-[#111111] tabular-nums">
                {formatKwacha(outstanding.totalRepayment)}
              </span>
            </div>
            <p className="text-[12.5px] text-[#6B7280]">{outstanding.label}</p>
            <button
              type="button"
              onClick={() => {
                const res = repayPasavuteAdvance(outstanding.id);
                if (!res.ok) setError(res.error || 'Repayment failed.');
              }}
              className="w-full h-11 rounded-xl bg-[#111111] text-white text-[13.5px] font-bold cursor-pointer"
            >
              Repay From Wallet
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#FF3B30]">
            {error}
          </div>
        )}

        {selectedOpt ? (
          <div className="bg-white rounded-[16px] p-4 border border-[#28A322] space-y-3 text-[13.5px]">
            <h3 className="text-[15.5px] font-bold text-[#111111]">Confirm Advance Request</h3>
            <div className="divide-y divide-[#ECEEF1]">
              <div className="py-2 flex justify-between">
                <span className="text-[#6B7280]">Advance Pack</span>
                <span className="font-bold">{selectedOpt.label}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#6B7280]">Principal Value</span>
                <span className="font-bold tabular-nums">{formatKwacha(selectedOpt.val)}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#6B7280]">Service Fee (10%)</span>
                <span className="font-semibold tabular-nums">{formatKwacha(Math.round(selectedOpt.val * 0.1))}</span>
              </div>
              <div className="py-2 flex justify-between font-extrabold">
                <span>Total Repayment</span>
                <span className="text-[#1D7D18] tabular-nums">
                  {formatKwacha(selectedOpt.val + Math.round(selectedOpt.val * 0.1))}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedOpt(null)}
                className="h-11 rounded-xl border border-[#E5E7EB] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBorrow}
                className="h-11 rounded-xl bg-[#28A322] text-white font-bold cursor-pointer"
              >
                Accept Advance
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <h3 className="text-[14px] font-bold text-[#111111]">Select Advance</h3>
            {options.map((opt) => (
              <button
                key={opt.label}
                type="button"
                disabled={Boolean(outstanding)}
                onClick={() => setSelectedOpt(opt)}
                className="w-full bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] flex items-center justify-between text-left hover:ring-1 hover:ring-[#28A322] disabled:opacity-50 cursor-pointer"
              >
                <div>
                  <p className="text-[14px] font-bold text-[#111111]">{opt.label}</p>
                  <p className="text-[11.5px] text-[#6B7280]">
                    Fee: {formatKwacha(Math.round(opt.val * 0.1))} · Repay: {formatKwacha(opt.val + Math.round(opt.val * 0.1))}
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-[#DFF3DE] text-[#1D7D18] text-[12px] font-bold">
                  Borrow
                </span>
              </button>
            ))}
          </div>
        )}

        <section className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-2.5">
          <h3 className="text-[14px] font-bold text-[#111111]">Borrowing History</h3>
          {state.pasavuteHistory.map((h) => (
            <div key={h.id} className="py-2 border-b last:border-b-0 border-[#ECEEF1] flex justify-between text-[12.5px]">
              <div>
                <p className="font-bold text-[#111111]">{h.label}</p>
                <p className="text-[#6B7280] tabular-nums">{h.timestamp} · Repay {formatKwacha(h.totalRepayment)}</p>
              </div>
              <span
                className={`font-bold text-[11.5px] ${
                  h.status === 'Repaid' ? 'text-[#28A322]' : 'text-[#92600A]'
                }`}
              >
                {h.status}
              </span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};
