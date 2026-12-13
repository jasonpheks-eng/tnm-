import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
  Landmark,
  PiggyBank,
  Plus,
  RotateCcw,
  Search,
  Share2,
  XCircle,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { LoanOffer, TransactionCategory, TransactionRecord, TransactionStatus } from '../types';
import { formatKwacha } from '../utils/format';
import { downloadTransactionReceiptPdf } from '../utils/receiptPdf';

const TX_CATEGORIES: { id: TransactionCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Types' },
  { id: 'money_received', label: 'Money Received' },
  { id: 'money_sent', label: 'Money Sent' },
  { id: 'airtime_purchase', label: 'Airtime' },
  { id: 'bundle_purchase', label: 'Bundles' },
  { id: 'bill_payment', label: 'Bills' },
  { id: 'cash_withdrawal', label: 'Cash Out' },
  { id: 'merchant_payment', label: 'Merchants' },
  { id: 'savings', label: 'Savings' },
  { id: 'loan', label: 'Loans' },
];

export const HistoryScreen: React.FC = () => {
  const { state, setReceiptTx, showToast } = useApp();
  const [catFilter, setCatFilter] = useState<TransactionCategory | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'june'>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const filtered = state.transactions.filter((tx) => {
    if (catFilter !== 'all' && tx.category !== catFilter) return false;
    if (dateFilter === 'today' && tx.dateIso !== todayIso) return false;
    if (dateFilter === 'june' && !tx.dateIso.startsWith('2026-06')) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.subtitle.toLowerCase().includes(q) ||
        tx.ref.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const statusIndicator = (status: TransactionStatus) => {
    switch (status) {
      case 'Successful':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#28A322]">
            <CheckCircle2 className="w-3.5 h-3.5" /> Successful
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#92600A]">
            <Clock className="w-3.5 h-3.5 text-[#F4B740]" /> Pending
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF3B30]">
            <XCircle className="w-3.5 h-3.5" /> Failed
          </span>
        );
      case 'Reversed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#777777]">
            <RotateCcw className="w-3.5 h-3.5" /> Reversed
          </span>
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Transaction History" />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-6 py-5 space-y-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference, recipient, or biller..."
            className="w-full h-11 rounded-xl bg-white border border-[#D9DDE3] pl-10 pr-3.5 text-[13.5px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Filter by category"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as TransactionCategory | 'all')}
            className="h-10 rounded-xl bg-white border border-[#D9DDE3] px-3 text-[12.5px] font-semibold"
          >
            {TX_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | 'today' | 'june')}
            className="h-10 rounded-xl bg-white border border-[#D9DDE3] px-3 text-[12.5px] font-semibold"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="june">June 2026</option>
          </select>
        </div>

        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-[13px] text-[#777777] border border-[#D9DDE3]">
              No demo transactions match this filter.
            </div>
          ) : (
            filtered.map((tx: TransactionRecord) => {
              const isOpen = expandedId === tx.id;
              return (
                <div
                  key={tx.id}
                  className="bg-white rounded-2xl border border-[#D9DDE3] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : tx.id)}
                    className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F2F3F6]/50 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                          tx.direction === 'credit'
                            ? 'bg-[#E2F4E0] text-[#1E7E17]'
                            : 'bg-[#F2F3F6] text-[#111111]'
                        }`}
                      >
                        {tx.direction === 'credit' ? (
                          <ArrowDownLeft className="w-4.5 h-4.5" />
                        ) : (
                          <ArrowUpRight className="w-4.5 h-4.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-[#111111] truncate">{tx.title}</p>
                        <p className="text-[11.5px] text-[#777777] truncate">{tx.categoryLabel} · {tx.timestamp}</p>
                        <div className="mt-1">{statusIndicator(tx.status)}</div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-[14px] font-extrabold tabular-nums ${
                          tx.direction === 'credit' ? 'text-[#28A322]' : 'text-[#111111]'
                        }`}
                      >
                        {tx.direction === 'credit' ? '+' : '-'}
                        {formatKwacha(tx.amount)}
                      </p>
                      <p className="text-[10.5px] font-mono-num text-[#777777]">{tx.ref}</p>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t border-[#D9DDE3]/70 bg-[#F2F3F6]/60 space-y-2.5 text-[12.5px]">
                      <p className="text-[#777777]">{tx.subtitle}</p>
                      <div className="flex justify-between">
                        <span className="text-[#777777]">Charge / Fee</span>
                        <span className="font-semibold tabular-nums">{formatKwacha(tx.fee)}</span>
                      </div>
                      {tx.token && (
                        <div className="flex justify-between">
                          <span className="text-[#777777]">Token</span>
                          <span className="font-mono-num font-bold text-[#1E7E17]">{tx.token}</span>
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setReceiptTx(tx)}
                          className="h-9 rounded-xl border border-[#D9DDE3] bg-white font-semibold text-[#111111] cursor-pointer"
                        >
                          View Receipt
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadTransactionReceiptPdf(tx);
                            showToast(`Downloaded MobiWallet_Receipt_${tx.ref}.pdf`);
                          }}
                          className="h-9 rounded-xl bg-[#28A322] text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> PDF Receipt
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const SavingsScreen: React.FC = () => {
  const { state, createSavingsGoal, depositSavingsGoal, withdrawSavingsGoal, requestPin } = useApp();
  const [showCreate, setShowCreate] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDate, setGoalDate] = useState('2026-12-31');
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [txMode, setTxMode] = useState<'deposit' | 'withdrawal'>('deposit');
  const [txAmount, setTxAmount] = useState('');
  const [error, setError] = useState('');

  const totalSaved = state.savingsGoals.reduce((s, g) => s + g.currentAmount, 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = createSavingsGoal({
      name: goalName,
      targetAmount: Number(goalTarget) || 0,
      targetDate: goalDate,
    });
    if (!res.ok) return setError(res.error || 'Could not create goal.');
    setGoalName('');
    setGoalTarget('');
    setShowCreate(false);
  };

  const handleMoveFunds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoalId) return;
    setError('');
    const amt = Number(txAmount) || 0;
    const ok = await requestPin({
      title: txMode === 'deposit' ? 'Confirm Demo Savings Deposit' : 'Confirm Demo Withdrawal',
      subtitle: `${txMode === 'deposit' ? 'Save' : 'Withdraw'} ${formatKwacha(amt)}`,
    });
    if (!ok) return;

    const res = txMode === 'deposit' ? depositSavingsGoal(activeGoalId, amt) : withdrawSavingsGoal(activeGoalId, amt);
    if (!res.ok) return setError(res.error || 'Operation failed.');
    setActiveGoalId(null);
    setTxAmount('');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader
        title="Savings"
        rightSlot={
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            className="px-3 py-1 rounded-full bg-white/20 text-white text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Goal
          </button>
        }
      />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-6 py-5 space-y-4">
        <div className="bg-gradient-to-br from-[#28A322] to-[#1E7E17] rounded-2xl p-5 text-white flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold bg-black/25 px-2 py-0.5 rounded">DEMO SAVINGS</span>
            <p className="text-[26px] font-extrabold tabular-nums mt-1">{formatKwacha(totalSaved)}</p>
            {state.settings.savingsProductConfigured && state.settings.savingsAnnualRatePercent > 0 ? (
              <p className="text-[12px] text-white/85 mt-0.5">
                {state.settings.savingsProductName} · {state.settings.savingsAnnualRatePercent}% p.a.
              </p>
            ) : (
              <p className="text-[12px] text-white/85 mt-0.5">
                Goal-based demo savings (Interest disabled until product configured)
              </p>
            )}
          </div>
          <PiggyBank className="w-8 h-8 text-white/90 shrink-0" />
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="bg-white rounded-2xl p-4 border border-[#28A322] space-y-3">
            <h3 className="text-[14.5px] font-bold text-[#111111]">Create Savings Goal</h3>
            <div className="flex flex-wrap gap-1.5">
              {['New car', 'Rent', 'Emergency fund', 'Business capital', 'Holiday'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGoalName(preset)}
                  className="px-2.5 py-1 rounded-lg bg-[#E2F4E0] text-[#1E7E17] text-[11.5px] font-semibold cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Goal Name"
              className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px]"
            />
            <input
              type="number"
              required
              min={1000}
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              placeholder="Target Amount (MWK)"
              className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px] tabular-nums"
            />
            <input
              type="date"
              required
              value={goalDate}
              onChange={(e) => setGoalDate(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px]"
            />
            <button type="submit" className="w-full h-11 rounded-xl bg-[#28A322] text-white font-bold cursor-pointer">
              Create Goal
            </button>
          </form>
        )}

        {activeGoalId && (
          <form onSubmit={handleMoveFunds} className="bg-white rounded-2xl p-4 border border-[#28A322] space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-[14px] font-bold text-[#111111]">
                {txMode === 'deposit' ? 'Add Demo Money' : 'Withdraw Demo Funds'}
              </h3>
              <button type="button" onClick={() => setActiveGoalId(null)} className="text-[12px] text-[#777777] font-semibold cursor-pointer">
                Cancel
              </button>
            </div>
            <input
              type="number"
              min={500}
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              placeholder="Amount (MWK)"
              className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px] tabular-nums"
            />
            {error && <p className="text-[12px] text-[#FF3B30] font-semibold">{error}</p>}
            <button type="submit" className="w-full h-11 rounded-xl bg-[#28A322] text-white font-bold cursor-pointer">
              Confirm {txMode === 'deposit' ? 'Deposit' : 'Withdrawal'}
            </button>
          </form>
        )}

        <div className="space-y-3">
          {state.savingsGoals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
            return (
              <div key={g.id} className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[15px] font-bold text-[#111111]">{g.name}</h3>
                    <p className="text-[11.5px] text-[#777777]">
                      Target {formatKwacha(g.targetAmount, false)} · By {g.targetDate}
                    </p>
                  </div>
                  <span className="text-[15px] font-extrabold text-[#1E7E17] tabular-nums">
                    {formatKwacha(g.currentAmount)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F2F3F6] overflow-hidden">
                  <div className="h-full bg-[#28A322] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between text-[11.5px] text-[#777777]">
                  <span>{pct}% funded</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveGoalId(g.id);
                      setTxMode('deposit');
                      setError('');
                    }}
                    className="h-10 rounded-xl bg-[#E2F4E0] text-[#1E7E17] text-[12.5px] font-bold cursor-pointer"
                  >
                    Add Money (DEMO)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveGoalId(g.id);
                      setTxMode('withdrawal');
                      setError('');
                    }}
                    className="h-10 rounded-xl bg-[#F2F3F6] text-[#111111] text-[12.5px] font-bold cursor-pointer"
                  >
                    Withdraw (DEMO)
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <section className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-2">
          <h3 className="text-[14px] font-bold text-[#111111]">Savings History</h3>
          {state.savingsTransactions.map((st) => (
            <div key={st.id} className="py-2 border-b last:border-b-0 border-[#D9DDE3]/60 flex justify-between text-[12.5px]">
              <div>
                <p className="font-bold text-[#111111]">{st.goalName} ({st.type})</p>
                <p className="text-[#777777]">{st.timestamp} · {st.ref}</p>
              </div>
              <span className={`font-bold tabular-nums ${st.type === 'deposit' ? 'text-[#28A322]' : 'text-[#111111]'}`}>
                {st.type === 'deposit' ? '+' : '-'}
                {formatKwacha(st.amount)}
              </span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};

export const LendingScreen: React.FC = () => {
  const { state, applyForLoan, repayLoan, requestPin } = useApp();
  const [selectedOffer, setSelectedOffer] = useState<LoanOffer | null>(
    state.loanOffers.find((o) => o.active) || null
  );
  const [amount, setAmount] = useState('10000');
  const [step, setStep] = useState<'offer' | 'affordability'>('offer');
  const [repayAmount, setRepayAmount] = useState('');
  const [error, setError] = useState('');

  const activeLoans = state.loanApplications.filter((l) => l.status === 'Active');
  const totalOutstanding = activeLoans.reduce((s, l) => s + l.outstanding, 0);

  const numericAmount = Number(amount) || 0;
  const interestAmt = selectedOffer ? Math.round((numericAmount * selectedOffer.interestPercent) / 100) : 0;
  const totalRepayment = selectedOffer ? numericAmount + interestAmt + selectedOffer.processingFee : 0;

  const handleReviewAffordability = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedOffer) return;
    if (numericAmount < selectedOffer.minAmount || numericAmount > selectedOffer.maxAmount) {
      return setError(
        `Amount must be between ${formatKwacha(selectedOffer.minAmount)} and ${formatKwacha(selectedOffer.maxAmount)}.`
      );
    }
    setStep('affordability');
  };

  const handleAcceptLoan = async () => {
    if (!selectedOffer) return;
    const ok = await requestPin({
      title: 'Confirm Demo Loan Offer',
      subtitle: `Accept simulated ${formatKwacha(numericAmount)} demo loan`,
    });
    if (!ok) return;
    const res = applyForLoan(selectedOffer, numericAmount);
    if (!res.ok) setError(res.error || 'Could not disburse demo loan.');
    else setStep('offer');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Lending" />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-6 py-5 space-y-4">
        <div className="rounded-2xl bg-[#F4B740]/20 border border-[#F4B740] p-3.5 flex items-start gap-2.5 text-[12px] text-[#111111]">
          <AlertTriangle className="w-4.5 h-4.5 text-[#92600A] shrink-0 mt-0.5" />
          <p>
            <strong>Demo Lending Simulator:</strong> Does not issue real credit or imply real credit approval. Real lending requires an authorised licensed lending partner.
          </p>
        </div>

        <div className="bg-gradient-to-br from-[#28A322] to-[#1E7E17] rounded-2xl p-5 text-white flex items-center justify-between">
          <div>
            <p className="text-[12px] text-white/80">Outstanding Demo Balance</p>
            <p className="text-[26px] font-extrabold tabular-nums mt-0.5">{formatKwacha(totalOutstanding)}</p>
            <p className="text-[11.5px] text-white/85 mt-1">
              Eligibility Status: Demo Tier 2 Verified
            </p>
          </div>
          <Landmark className="w-8 h-8 text-white/90 shrink-0" />
        </div>

        {activeLoans.map((loan) => (
          <div key={loan.id} className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-2.5">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[14px] font-bold text-[#111111]">{loan.offerName}</p>
                <p className="text-[11.5px] text-[#777777]">Due {loan.dueDate}</p>
              </div>
              <span className="text-[15px] font-extrabold text-[#FF3B30] tabular-nums">
                {formatKwacha(loan.outstanding)}
              </span>
            </div>

            <div className="bg-[#F2F3F6] rounded-xl p-2.5 space-y-1 text-[11.5px]">
              <p className="font-bold text-[#111111]">Repayment Schedule</p>
              {loan.schedule.map((s) => (
                <div key={s.installment} className="flex justify-between">
                  <span>Installment {s.installment} ({s.dueDate})</span>
                  <span className="font-semibold tabular-nums">
                    {formatKwacha(s.amount)} · {s.paid ? 'Paid' : 'Due'}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                value={repayAmount}
                onChange={(e) => setRepayAmount(e.target.value)}
                placeholder={`Repay up to ${loan.outstanding}`}
                className="flex-1 h-10 rounded-xl border border-[#D9DDE3] px-3 text-[13px] tabular-nums"
              />
              <button
                type="button"
                onClick={async () => {
                  const amt = Number(repayAmount) || loan.outstanding;
                  const ok = await requestPin({ title: 'Confirm Loan Repayment', subtitle: `Repay ${formatKwacha(amt)}` });
                  if (!ok) return;
                  const res = repayLoan(loan.id, amt);
                  if (!res.ok) setError(res.error || 'Repayment failed.');
                  else setRepayAmount('');
                }}
                className="px-4 h-10 rounded-xl bg-[#111111] text-white text-[12.5px] font-bold cursor-pointer"
              >
                Repay
              </button>
            </div>
          </div>
        ))}

        {error && (
          <div className="rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#FF3B30]">
            {error}
          </div>
        )}

        {step === 'offer' ? (
          <form onSubmit={handleReviewAffordability} className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-3.5">
            <h2 className="text-[15px] font-bold text-[#111111]">Demo Loan Offers</h2>
            <div className="space-y-2">
              {state.loanOffers
                .filter((o) => o.active)
                .map((offer) => (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => setSelectedOffer(offer)}
                    className={`w-full p-3 rounded-xl border text-left cursor-pointer ${
                      selectedOffer?.id === offer.id
                        ? 'border-[#28A322] bg-[#E2F4E0]/45'
                        : 'border-[#D9DDE3]'
                    }`}
                  >
                    <p className="text-[13.5px] font-bold text-[#111111]">{offer.name}</p>
                    <p className="text-[11.5px] text-[#777777] tabular-nums">
                      {formatKwacha(offer.minAmount, false)} – {formatKwacha(offer.maxAmount, false)} · {offer.termDays} Days · {offer.interestPercent}% + {formatKwacha(offer.processingFee, false)} fee
                    </p>
                  </button>
                ))}
            </div>

            {selectedOffer && (
              <>
                <div>
                  <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                    Requested Demo Amount (MWK)
                  </label>
                  <input
                    type="number"
                    min={selectedOffer.minAmount}
                    max={selectedOffer.maxAmount}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[15px] font-bold tabular-nums"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-[#28A322] hover:bg-[#1E7E17] text-white text-[14.5px] font-bold cursor-pointer"
                >
                  View Affordability & Repayment Summary
                </button>
              </>
            )}
          </form>
        ) : (
          selectedOffer && (
            <div className="bg-white rounded-2xl p-4 border border-[#28A322] space-y-3 text-[13px]">
              <h2 className="text-[16px] font-bold text-[#111111]">Affordability & Repayment Summary</h2>
              <div className="p-3 rounded-xl bg-[#E2F4E0]/50 text-[#1E7E17] text-[12px]">
                <strong>Affordability Check (DEMO):</strong> Total repayment represents{' '}
                {Math.min(100, Math.round((totalRepayment / Math.max(1, state.walletBalance)) * 100))}% of your current demo wallet liquidity.
              </div>
              <div className="divide-y divide-[#D9DDE3]/70">
                <div className="py-2 flex justify-between">
                  <span className="text-[#777777]">Principal</span>
                  <span className="font-bold tabular-nums">{formatKwacha(numericAmount)}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#777777]">Loan Term</span>
                  <span className="font-semibold">{selectedOffer.termDays} Days</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#777777]">Interest ({selectedOffer.interestPercent}%) + Fee</span>
                  <span className="font-semibold tabular-nums">
                    {formatKwacha(interestAmt + selectedOffer.processingFee)}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between text-[15px] font-extrabold">
                  <span>Total Repayment</span>
                  <span className="text-[#1E7E17] tabular-nums">{formatKwacha(totalRepayment)}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('offer')}
                  className="h-11 rounded-xl border border-[#D9DDE3] font-semibold cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleAcceptLoan}
                  className="h-11 rounded-xl bg-[#28A322] text-white font-bold cursor-pointer"
                >
                  Accept Demo Loan
                </button>
              </div>
            </div>
          )
        )}

        {state.loanApplications.length > 0 && (
          <section className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-2">
            <h3 className="text-[14px] font-bold text-[#111111]">Loan History</h3>
            {state.loanApplications.map((l) => (
              <div key={l.id} className="py-2 border-b last:border-b-0 border-[#D9DDE3]/60 flex justify-between text-[12.5px]">
                <div>
                  <p className="font-bold">{l.offerName}</p>
                  <p className="text-[#777777]">{l.createdAt} · Total {formatKwacha(l.totalRepayment)}</p>
                </div>
                <span className={`font-bold ${l.status === 'Repaid' ? 'text-[#28A322]' : 'text-[#92600A]'}`}>
                  {l.status}
                </span>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
};

export const AllBundlesScreen: React.FC = () => {
  const { activeAccount, navigate } = useApp();
  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Active Bundles" showPhonePill />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-6 py-5 space-y-3">
        {activeAccount.activeBundles.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold text-[#1E7E17] bg-[#E2F4E0] px-2 py-0.5 rounded">
                  {b.group}
                </span>
                <h3 className="text-[15px] font-bold text-[#111111] mt-1">{b.name}</h3>
              </div>
              <span className="text-[16px] font-extrabold text-[#111111] tabular-nums">{b.remainingText}</span>
            </div>
            <div className="h-2 rounded-full bg-[#F2F3F6] overflow-hidden">
              <div className="h-full bg-[#28A322] rounded-full" style={{ width: `${100 - b.usedPercent}%` }} />
            </div>
            <div className="flex items-center justify-between text-[12px] text-[#777777]">
              <span>{b.usedPercent}% used · Expires in {b.expiresAtLabel}</span>
              {b.shareable && (
                <button
                  type="button"
                  onClick={() => navigate({ name: 'bundle-sharing' })}
                  className="inline-flex items-center gap-1 font-bold text-[#28A322] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share
                </button>
              )}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => navigate({ name: 'buy-bundle' })}
          className="w-full h-12 rounded-xl bg-[#28A322] text-white font-bold cursor-pointer"
        >
          Buy Another Bundle
        </button>
      </div>
    </div>
  );
};

export const MonthlyUsageScreen: React.FC = () => {
  const { activeAccount } = useApp();
  const [month, setMonth] = useState(activeAccount.usageHistory[0]?.month || 'June 2026');
  const record = activeAccount.usageHistory.find((u) => u.month === month) || activeAccount.usageHistory[0];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Usage Analytics" showPhonePill />
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-6 py-5 space-y-4">
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="w-full h-11 rounded-xl bg-white border border-[#D9DDE3] px-3.5 text-[14px] font-bold"
        >
          {activeAccount.usageHistory.map((u) => (
            <option key={u.month} value={u.month}>{u.month}</option>
          ))}
        </select>

        {record && (
          <>
            <div className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-3">
              <h2 className="text-[14px] font-bold text-[#111111]">Internet Consumption (GB)</h2>
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={record.dailySeries}>
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#777777' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#777777' }} />
                    <Tooltip />
                    <Bar dataKey="generalGb" name="General Data (GB)" fill="#28A322" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="socialGb" name="Social Data (GB)" fill="#1E7E17" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-2.5 text-[13.5px]">
              <div className="flex justify-between py-1.5 border-b border-[#D9DDE3]/60">
                <span className="text-[#777777]">General Internet Data</span>
                <span className="font-bold tabular-nums">{record.generalDataGb} GB</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#D9DDE3]/60">
                <span className="text-[#777777]">Social Media Data</span>
                <span className="font-bold text-[#1E7E17] tabular-nums">{record.socialDataGb} GB</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#D9DDE3]/60">
                <span className="text-[#777777]">Voice Minutes</span>
                <span className="font-bold tabular-nums">{record.voiceMinutes} mins</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#777777]">SMS Usage</span>
                <span className="font-bold tabular-nums">{record.smsCount} SMS</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
