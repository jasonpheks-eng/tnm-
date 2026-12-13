import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  FileSearch,
  Gift,
  Landmark,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { BUNDLE_CATEGORIES, PAYMENT_CATEGORIES } from '../data/seedData';
import { BundleCategoryId, NotificationType, PaymentCategoryId } from '../types';
import { formatKwacha } from '../utils/format';

type AdminTab =
  | 'overview'
  | 'users'
  | 'transactions'
  | 'bundles'
  | 'providers'
  | 'promotions'
  | 'finance'
  | 'notifications'
  | 'incidents'
  | 'settings'
  | 'audit';

export const AdminDashboardScreen: React.FC = () => {
  const {
    state,
    goBack,
    adminUpsertBundle,
    adminToggleBundleActive,
    adminUpsertPromotion,
    adminUpsertProvider,
    adminUpsertLoanOffer,
    adminPublishNotification,
    adminResolveIncident,
    adminUpdateSettings,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [txFilter, setTxFilter] = useState('');

  const [bName, setBName] = useState('');
  const [bCat, setBCat] = useState<BundleCategoryId>('daily');
  const [bAllowance, setBAllowance] = useState('2GB Data');
  const [bValidity, setBValidity] = useState('24 Hours');
  const [bPrice, setBPrice] = useState('1500');

  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState<PaymentCategoryId>('other');
  const [pFee, setPFee] = useState('150');

  const [prTitle, setPrTitle] = useState('');
  const [prSub, setPrSub] = useState('');
  const [prBadge, setPrBadge] = useState('PROMO');

  const [lName, setLName] = useState('');
  const [lMax, setLMax] = useState('75000');
  const [lDays, setLDays] = useState('30');
  const [lRate, setLRate] = useState('8');

  const [nType, setNType] = useState<NotificationType>('promotion');
  const [nTitle, setNTitle] = useState('');
  const [nBody, setNBody] = useState('');

  const [maxBen, setMaxBen] = useState(String(state.settings.maxBundleBeneficiaries));
  const [savConfig, setSavConfig] = useState(state.settings.savingsProductConfigured);
  const [savRate, setSavRate] = useState(String(state.settings.savingsAnnualRatePercent));
  const [banner, setBanner] = useState(state.settings.maintenanceBanner);

  if (state.currentUser.role !== 'admin') {
    return (
      <div className="flex flex-col h-full bg-[#2BA823]">
        <SubScreenHeader title="Admin Console" />
        <div className="flex-1 bg-[#F2F3F6] rounded-t-[24px] p-6 flex items-center justify-center">
          <div className="bg-white rounded-2xl border border-[#D9DDE3] p-6 text-center space-y-3">
            <ShieldCheck className="w-10 h-10 text-[#FF3B30] mx-auto" />
            <h2 className="text-[16px] font-bold text-[#111111]">Admin Access Restricted</h2>
            <p className="text-[12.5px] text-[#777777]">
              Switch to the Admin role in Profile → Role & Admin Console.
            </p>
            <button
              type="button"
              onClick={goBack}
              className="h-10 px-5 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalVolume = state.transactions.reduce((s, t) => s + t.amount, 0);
  const chartData = [
    { name: 'Send', amount: state.transactions.filter((t) => t.category === 'money_sent').reduce((s, t) => s + t.amount, 0) },
    { name: 'Bundles', amount: state.transactions.filter((t) => t.category === 'bundle_purchase').reduce((s, t) => s + t.amount, 0) },
    { name: 'Bills', amount: state.transactions.filter((t) => t.category === 'bill_payment').reduce((s, t) => s + t.amount, 0) },
    { name: 'Save', amount: state.transactions.filter((t) => t.category === 'savings').reduce((s, t) => s + t.amount, 0) },
    { name: 'Loans', amount: state.transactions.filter((t) => t.category === 'loan').reduce((s, t) => s + t.amount, 0) },
  ];

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Analytics', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'users', label: 'Users', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'transactions', label: 'Transactions', icon: <FileSearch className="w-3.5 h-3.5" /> },
    { id: 'bundles', label: 'Bundles', icon: <Package className="w-3.5 h-3.5" /> },
    { id: 'providers', label: 'Providers', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'promotions', label: 'Promotions', icon: <Gift className="w-3.5 h-3.5" /> },
    { id: 'finance', label: 'Loans', icon: <Landmark className="w-3.5 h-3.5" /> },
    { id: 'notifications', label: 'Notices', icon: <Bell className="w-3.5 h-3.5" /> },
    { id: 'incidents', label: 'Incidents', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
    { id: 'audit', label: 'Audit Logs', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex flex-col h-full bg-[#2BA823]">
      <SubScreenHeader title="Admin Console (DEMO)" />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-5 pt-4 pb-10 space-y-4">
        <div className="bg-[#E2F4E0] rounded-2xl p-3 text-[11.5px] text-[#1E7E17] font-medium">
          Ledger integrity active: Admins can inspect records and manage offerings, never edit user
          wallet balances arbitrarily.
        </div>

        {/* Scrollable Mobile Admin Tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {navItems.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setTab(n.id)}
              className={`px-3 py-2 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                tab === n.id
                  ? 'bg-[#1E7E17] text-white'
                  : 'bg-white border border-[#D9DDE3] text-[#777777]'
              }`}
            >
              {n.icon}
              {n.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl border border-[#D9DDE3] p-3.5">
                <p className="text-[11px] text-[#777777]">Demo Volume</p>
                <p className="text-[16px] font-extrabold text-[#111111] tabular-nums mt-0.5">
                  {formatKwacha(totalVolume, false)}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D9DDE3] p-3.5">
                <p className="text-[11px] text-[#777777]">Ledger Entries</p>
                <p className="text-[16px] font-extrabold text-[#111111] tabular-nums mt-0.5">
                  {state.transactions.length}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D9DDE3] p-3.5">
                <p className="text-[11px] text-[#777777]">Active Bundles</p>
                <p className="text-[16px] font-extrabold text-[#1E7E17] tabular-nums mt-0.5">
                  {state.bundleCatalogue.filter((b) => b.active).length}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D9DDE3] p-3.5">
                <p className="text-[11px] text-[#777777]">Open Incidents</p>
                <p className="text-[16px] font-extrabold text-[#FF3B30] tabular-nums mt-0.5">
                  {state.incidentReports.filter((i) => i.status === 'Open').length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#D9DDE3] p-4">
              <h2 className="text-[13.5px] font-bold text-[#111111] mb-2">
                Volume by Category (MWK)
              </h2>
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#777777' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#777777' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="amount" fill="#28A322" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] divide-y divide-[#D9DDE3]/60 overflow-hidden">
            {state.registeredUsers.map((u) => (
              <div key={u.id} className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-[#111111] truncate">{u.fullName}</p>
                  <p className="text-[11px] text-[#777777] tabular-nums truncate">
                    {u.phoneNumber} · {u.kycTier}
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#E2F4E0] text-[#1E7E17] uppercase shrink-0">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'transactions' && (
          <div className="space-y-3">
            <input
              type="text"
              value={txFilter}
              onChange={(e) => setTxFilter(e.target.value)}
              placeholder="Filter ref or title..."
              className="w-full h-10 rounded-xl bg-white border border-[#D9DDE3] px-3 text-[13px]"
            />
            <div className="bg-white rounded-2xl border border-[#D9DDE3] divide-y divide-[#D9DDE3]/60 overflow-hidden">
              {state.transactions
                .filter(
                  (t) =>
                    !txFilter.trim() ||
                    t.title.toLowerCase().includes(txFilter.toLowerCase()) ||
                    t.ref.toLowerCase().includes(txFilter.toLowerCase())
                )
                .map((tx) => (
                  <div key={tx.id} className="p-3.5 flex items-center justify-between gap-2 text-[12.5px]">
                    <div className="min-w-0">
                      <p className="font-bold text-[#111111] truncate">{tx.title}</p>
                      <p className="text-[11px] text-[#777777] tabular-nums">
                        {tx.ref} · {tx.timestamp}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold tabular-nums">{formatKwacha(tx.amount)}</p>
                      <span className="text-[10px] font-bold text-[#1E7E17]">{tx.status}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {tab === 'bundles' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!bName.trim()) return;
                adminUpsertBundle({
                  id: `bnd-${Date.now()}`,
                  categoryId: bCat,
                  name: bName.trim(),
                  allowanceText: bAllowance.trim(),
                  validity: bValidity.trim(),
                  price: Number(bPrice) || 1000,
                  description: 'Admin-created demo bundle package.',
                  group: bCat === 'voice' ? 'VOICE' : bCat === 'sms' ? 'SMS' : 'DATA',
                  amountNumeric: 2,
                  unit: bCat === 'voice' ? 'MIN' : bCat === 'sms' ? 'SMS' : 'GB',
                  active: true,
                });
                setBName('');
              }}
              className="bg-white rounded-2xl border border-[#D9DDE3] p-4 space-y-2.5"
            >
              <h2 className="text-[13.5px] font-bold text-[#111111] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#28A322]" /> Add Bundle Offer
              </h2>
              <input
                type="text"
                value={bName}
                onChange={(e) => setBName(e.target.value)}
                placeholder="Bundle Name"
                className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
                required
              />
              <select
                value={bCat}
                onChange={(e) => setBCat(e.target.value as BundleCategoryId)}
                className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
              >
                {BUNDLE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={bAllowance}
                  onChange={(e) => setBAllowance(e.target.value)}
                  placeholder="2GB"
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-2.5 text-[12.5px]"
                />
                <input
                  type="text"
                  value={bValidity}
                  onChange={(e) => setBValidity(e.target.value)}
                  placeholder="24 Hours"
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-2.5 text-[12.5px]"
                />
                <input
                  type="number"
                  value={bPrice}
                  onChange={(e) => setBPrice(e.target.value)}
                  placeholder="MWK"
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-2.5 text-[12.5px]"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
              >
                Save Bundle
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-[#D9DDE3] divide-y divide-[#D9DDE3]/60 overflow-hidden">
              {state.bundleCatalogue.map((b) => (
                <div key={b.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#111111] truncate">{b.name}</p>
                    <p className="text-[11.5px] text-[#777777] tabular-nums">
                      {b.allowanceText} · {formatKwacha(b.price, false)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => adminToggleBundleActive(b.id)}
                    className={`px-2.5 h-7 rounded-full text-[11px] font-bold shrink-0 cursor-pointer ${
                      b.active ? 'bg-[#E2F4E0] text-[#1E7E17]' : 'bg-[#F2F3F6] text-[#777777]'
                    }`}
                  >
                    {b.active ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'providers' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!pName.trim()) return;
                adminUpsertProvider({
                  id: `prv-${Date.now()}`,
                  name: pName.trim(),
                  categoryId: pCat,
                  fee: Number(pFee) || 0,
                  referencePlaceholder: 'Account / Ref #',
                  integrationStatus: 'DEMO',
                  active: true,
                });
                setPName('');
              }}
              className="bg-white rounded-2xl border border-[#D9DDE3] p-4 space-y-2.5"
            >
              <h2 className="text-[13.5px] font-bold text-[#111111]">Add Service Provider</h2>
              <input
                type="text"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Provider Name (DEMO)"
                className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={pCat}
                  onChange={(e) => setPCat(e.target.value as PaymentCategoryId)}
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-2.5 text-[12.5px]"
                >
                  {PAYMENT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={pFee}
                  onChange={(e) => setPFee(e.target.value)}
                  placeholder="Fee MWK"
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
              >
                Save Provider
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-[#D9DDE3] divide-y divide-[#D9DDE3]/60 overflow-hidden">
              {state.paymentProviders.map((p) => (
                <div key={p.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#111111] truncate">{p.name}</p>
                    <p className="text-[11px] text-[#777777]">
                      {p.categoryId} · Fee {formatKwacha(p.fee, false)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => adminUpsertProvider({ ...p, active: !p.active })}
                    className={`px-2.5 h-7 rounded-full text-[11px] font-bold shrink-0 cursor-pointer ${
                      p.active ? 'bg-[#E2F4E0] text-[#1E7E17]' : 'bg-[#F2F3F6] text-[#777777]'
                    }`}
                  >
                    {p.active ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'promotions' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!prTitle.trim()) return;
                adminUpsertPromotion({
                  id: `prm-${Date.now()}`,
                  title: prTitle.trim(),
                  subtitle: prSub.trim() || 'Limited demo offer in MWK',
                  badgeText: prBadge.trim() || 'PROMO',
                  ctaLabel: 'Explore',
                  targetRoute: { name: 'buy-bundle' },
                  active: true,
                });
                setPrTitle('');
                setPrSub('');
              }}
              className="bg-white rounded-2xl border border-[#D9DDE3] p-4 space-y-2.5"
            >
              <h2 className="text-[13.5px] font-bold text-[#111111]">Publish Promotion</h2>
              <input
                type="text"
                value={prTitle}
                onChange={(e) => setPrTitle(e.target.value)}
                placeholder="Title"
                className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
                required
              />
              <input
                type="text"
                value={prSub}
                onChange={(e) => setPrSub(e.target.value)}
                placeholder="Subtitle"
                className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
              />
              <input
                type="text"
                value={prBadge}
                onChange={(e) => setPrBadge(e.target.value)}
                placeholder="Badge"
                className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
              >
                Add Promotion
              </button>
            </form>

            <div className="space-y-2.5">
              {state.promotions.map((pr) => (
                <div
                  key={pr.id}
                  className="bg-white rounded-2xl border border-[#D9DDE3] p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E2F4E0] text-[#1E7E17]">
                      {pr.badgeText}
                    </span>
                    <p className="text-[13.5px] font-bold text-[#111111] mt-1 truncate">
                      {pr.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => adminUpsertPromotion({ ...pr, active: !pr.active })}
                    className={`px-2.5 h-7 rounded-full text-[11px] font-bold shrink-0 cursor-pointer ${
                      pr.active ? 'bg-[#E2F4E0] text-[#1E7E17]' : 'bg-[#F2F3F6] text-[#777777]'
                    }`}
                  >
                    {pr.active ? 'Active' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'finance' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!lName.trim()) return;
                adminUpsertLoanOffer({
                  id: `ln-${Date.now()}`,
                  name: lName.trim(),
                  minAmount: 5000,
                  maxAmount: Number(lMax) || 50000,
                  termDays: Number(lDays) || 30,
                  interestPercent: Number(lRate) || 8,
                  processingFee: 500,
                  active: true,
                });
                setLName('');
              }}
              className="bg-white rounded-2xl border border-[#D9DDE3] p-4 space-y-2.5"
            >
              <h2 className="text-[13.5px] font-bold text-[#111111]">Add Demo Loan Offer</h2>
              <input
                type="text"
                value={lName}
                onChange={(e) => setLName(e.target.value)}
                placeholder="Offer Name"
                className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
                required
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={lMax}
                  onChange={(e) => setLMax(e.target.value)}
                  placeholder="Max MWK"
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-2.5 text-[12.5px]"
                />
                <input
                  type="number"
                  value={lDays}
                  onChange={(e) => setLDays(e.target.value)}
                  placeholder="Days"
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-2.5 text-[12.5px]"
                />
                <input
                  type="number"
                  value={lRate}
                  onChange={(e) => setLRate(e.target.value)}
                  placeholder="%"
                  className="h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-2.5 text-[12.5px]"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
              >
                Publish Loan Offer
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-[#D9DDE3] p-3.5 space-y-2">
              {state.loanOffers.map((o) => (
                <div
                  key={o.id}
                  className="p-2.5 rounded-xl bg-[#F2F3F6] flex items-center justify-between text-[12px]"
                >
                  <div>
                    <p className="font-bold text-[#111111]">{o.name}</p>
                    <p className="text-[#777777]">
                      Max {formatKwacha(o.maxAmount, false)} · {o.termDays}d · {o.interestPercent}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => adminUpsertLoanOffer({ ...o, active: !o.active })}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      o.active ? 'bg-[#E2F4E0] text-[#1E7E17]' : 'bg-white text-[#777777]'
                    }`}
                  >
                    {o.active ? 'Active' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!nTitle.trim() || !nBody.trim()) return;
              adminPublishNotification(nType, nTitle.trim(), nBody.trim());
              setNTitle('');
              setNBody('');
            }}
            className="bg-white rounded-2xl border border-[#D9DDE3] p-4 space-y-3"
          >
            <h2 className="text-[14px] font-bold text-[#111111]">Send Demo Notification</h2>
            <select
              value={nType}
              onChange={(e) => setNType(e.target.value as NotificationType)}
              className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
            >
              <option value="promotion">Promotion</option>
              <option value="account_update">Account Update</option>
              <option value="security_alert">Security Alert</option>
            </select>
            <input
              type="text"
              value={nTitle}
              onChange={(e) => setNTitle(e.target.value)}
              placeholder="Title"
              className="w-full h-10 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
              required
            />
            <textarea
              value={nBody}
              onChange={(e) => setNBody(e.target.value)}
              rows={3}
              placeholder="Message..."
              className="w-full rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] p-3 text-[13px]"
              required
            />
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
            >
              Publish Notification
            </button>
          </form>
        )}

        {tab === 'incidents' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] divide-y divide-[#D9DDE3]/60 overflow-hidden">
            {state.incidentReports.map((inc) => (
              <div key={inc.id} className="p-3.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-[#111111]">{inc.subject}</p>
                  <p className="text-[12px] text-[#777777] mt-0.5">{inc.details}</p>
                  <p className="text-[10.5px] text-[#777777] mt-1 tabular-nums">{inc.timestamp}</p>
                </div>
                <button
                  type="button"
                  onClick={() => adminResolveIncident(inc.id)}
                  className={`px-2.5 h-7 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                    inc.status === 'Resolved'
                      ? 'bg-[#E2F4E0] text-[#1E7E17]'
                      : 'bg-[#F4B740]/20 text-[#92600A]'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {inc.status}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'settings' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              adminUpdateSettings({
                maxBundleBeneficiaries: Math.min(10, Math.max(1, Number(maxBen) || 10)),
                savingsProductConfigured: savConfig,
                savingsAnnualRatePercent: savConfig ? Number(savRate) || 0 : 0,
                maintenanceBanner: banner.trim(),
              });
            }}
            className="bg-white rounded-2xl border border-[#D9DDE3] p-4 space-y-3"
          >
            <h2 className="text-[14px] font-bold text-[#111111]">Platform Settings</h2>
            <div>
              <label className="text-[11.5px] font-semibold text-[#777777]">
                Max Bundle Beneficiaries (1–10)
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={maxBen}
                onChange={(e) => setMaxBen(e.target.value)}
                className="w-full h-10 mt-1 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
              />
            </div>

            <div className="p-3 rounded-xl bg-[#F2F3F6] space-y-2">
              <label className="flex items-center justify-between text-[12.5px] font-bold cursor-pointer">
                <span>Enable Savings Interest Rate</span>
                <input
                  type="checkbox"
                  checked={savConfig}
                  onChange={(e) => setSavConfig(e.target.checked)}
                  className="accent-[#28A322]"
                />
              </label>
              {savConfig && (
                <input
                  type="number"
                  step="0.5"
                  value={savRate}
                  onChange={(e) => setSavRate(e.target.value)}
                  className="w-full h-9 rounded-xl bg-white border border-[#D9DDE3] px-3 text-[13px]"
                />
              )}
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#777777]">
                Notice Banner (optional)
              </label>
              <input
                type="text"
                value={banner}
                onChange={(e) => setBanner(e.target.value)}
                placeholder="Blank to hide"
                className="w-full h-10 mt-1 rounded-xl bg-[#F2F3F6] border border-[#D9DDE3] px-3 text-[13px]"
              />
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
            >
              Save Settings
            </button>
          </form>
        )}

        {tab === 'audit' && (
          <div className="bg-white rounded-2xl border border-[#D9DDE3] divide-y divide-[#D9DDE3]/60 overflow-hidden">
            {state.auditLogs.map((log) => (
              <div key={log.id} className="p-3.5 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[#111111] truncate">{log.action}</p>
                  <span className="text-[10px] font-bold text-[#1E7E17] uppercase shrink-0">
                    {log.actorRole}
                  </span>
                </div>
                <p className="text-[#777777]">{log.details}</p>
                <p className="text-[10.5px] text-[#777777] mt-0.5 tabular-nums">{log.timestamp}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
