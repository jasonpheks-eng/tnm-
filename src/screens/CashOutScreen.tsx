import React, { useState } from 'react';
import { AlertTriangle, ContactRound, MapPin, Search, X } from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { AgentKioskBadgeIcon } from '../components/VideoIcons';
import { useApp } from '../context/AppContext';
import { DEMO_AGENTS } from '../data/seedData';
import { DemoAgent } from '../types';
import { computeCashoutFee, formatKwacha } from '../utils/format';

export const CashOutScreen: React.FC = () => {
  const { state, cashOut, requestPin } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<DemoAgent | null>(null);
  const [customCode, setCustomCode] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [showAgentSheet, setShowAgentSheet] = useState(false);
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [error, setError] = useState('');

  const numericAmount = Number(amount) || 0;
  const fee = computeCashoutFee(numericAmount);

  const filteredAgents = DEMO_AGENTS.filter(
    (a) =>
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.code.includes(searchQuery)
  );

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!customCode.trim() || customCode.trim().length < 4) {
      return setError('Enter an agent code or select one from the directory icon.');
    }
    if (numericAmount < 500) return setError('Minimum cash-out amount is K500.');
    if (state.walletBalance < numericAmount + fee) {
      return setError(`Insufficient balance. Need ${formatKwacha(numericAmount + fee)} including fee.`);
    }
    setStep('confirm');
  };

  const handleConfirm = async () => {
    const agentName = selectedAgent?.name || `Agent #${customCode}`;
    const ok = await requestPin({
      title: 'Wallet PIN',
      subtitle: `Confirm ${formatKwacha(numericAmount)} cash out at ${agentName}`,
    });
    if (!ok) return;

    const res = cashOut({
      agentCode: customCode.trim(),
      agentName,
      amount: numericAmount,
    });
    if (!res.ok) {
      setError(res.error || 'Cash-out failed.');
      setStep('form');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823] relative">
      <SubScreenHeader title="Agent cashout" />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 py-5 space-y-4">
        {step === 'form' ? (
          <form onSubmit={handleReview} className="space-y-3">
            <h2 className="text-[16px] font-bold text-[#111111]">Details and amount</h2>

            <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-[#374151] mb-1.5">
                  Agent code
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-3 pointer-events-none">
                    <AgentKioskBadgeIcon className="w-6 h-6" />
                  </div>
                  <input
                    type="text"
                    value={customCode}
                    onChange={(e) => {
                      setCustomCode(e.target.value);
                      setSelectedAgent(null);
                    }}
                    placeholder="Agent code here"
                    className="w-full h-11 rounded-[10px] border border-[#D1D5DB] pl-11 pr-11 text-[14px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#28A322]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAgentSheet(true)}
                    aria-label="Browse nearby agents"
                    className="absolute right-2 w-8 h-8 rounded-lg hover:bg-[#F3F4F6] text-[#374151] flex items-center justify-center cursor-pointer"
                  >
                    <ContactRound className="w-5 h-5" />
                  </button>
                </div>
                {selectedAgent && (
                  <p className="text-[11.5px] text-[#28A322] font-medium mt-1">
                    {selectedAgent.name} · {selectedAgent.location}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#374151] mb-1.5">
                  Amount
                </label>
                <input
                  type="number"
                  min={500}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount to cash out"
                  className="w-full h-11 rounded-[10px] border border-[#D1D5DB] px-3.5 text-[14px] text-[#111111] placeholder:text-[#9CA3AF] tabular-nums focus:outline-none focus:border-[#28A322]"
                />
                {numericAmount > 0 && (
                  <p className="text-[12px] text-[#6B7280] mt-1 tabular-nums">
                    Estimated fee: <strong className="text-[#111111]">{formatKwacha(fee)}</strong>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#374151] mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description here"
                  className="w-full h-11 rounded-[10px] border border-[#D1D5DB] px-3.5 text-[14px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#28A322]"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#FF3B30]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-[10px] bg-[#28A322] hover:bg-[#1D7D18] text-white text-[15px] font-semibold transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="text-[13px] font-semibold text-[#28A322] hover:underline cursor-pointer"
            >
              ← Edit cash-out details
            </button>

            <div className="rounded-[16px] bg-[#F4B740]/20 border border-[#F4B740] p-3.5 flex items-start gap-2.5 text-[12.5px] text-[#111111]">
              <AlertTriangle className="w-5 h-5 text-[#92600A] shrink-0 mt-0.5" />
              <p>
                <strong>Simulated Agent Withdrawal:</strong> Generates a demo withdrawal voucher only. No real cash is dispensed at any physical agent.
              </p>
            </div>

            <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-3 text-[13.5px]">
              <h2 className="text-[16px] font-bold text-[#111111]">Cash Out Summary</h2>
              <div className="divide-y divide-[#ECEEF1]">
                <div className="py-2 flex justify-between">
                  <span className="text-[#6B7280]">Agent</span>
                  <span className="font-bold">{selectedAgent?.name || `Agent #${customCode}`}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#6B7280]">Agent Code</span>
                  <span className="font-mono-num font-bold">#{customCode}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#6B7280]">Amount</span>
                  <span className="font-bold tabular-nums">{formatKwacha(numericAmount)}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#6B7280]">Withdrawal Fee</span>
                  <span className="font-semibold tabular-nums">{formatKwacha(fee)}</span>
                </div>
                <div className="py-2.5 flex justify-between text-[15px] font-extrabold">
                  <span>Total Deduction</span>
                  <span className="text-[#1D7D18] tabular-nums">{formatKwacha(numericAmount + fee)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="w-full h-11 rounded-[10px] bg-[#28A322] hover:bg-[#1D7D18] text-white text-[15px] font-bold cursor-pointer"
              >
                Confirm & Verify PIN
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Nearby Demo Agents Sheet opened via picker icon */}
      {showAgentSheet && (
        <div className="absolute inset-0 z-50 bg-black/45 flex items-end justify-center">
          <div className="w-full bg-white rounded-t-[24px] p-5 pb-7 space-y-3.5 max-h-[75%] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#111111]">Nearby Agents</h3>
              <button
                type="button"
                onClick={() => setShowAgentSheet(false)}
                className="w-9 h-9 rounded-full bg-[#F3F4F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Lilongwe, Blantyre, Mzuzu, Zomba..."
                className="w-full h-10 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] pl-9 pr-3 text-[13px]"
              />
            </div>

            <div className="space-y-2 overflow-y-auto no-scrollbar">
              {filteredAgents.map((ag) => {
                const active = selectedAgent?.id === ag.id;
                return (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => {
                      setSelectedAgent(ag);
                      setCustomCode(ag.code);
                      setShowAgentSheet(false);
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active ? 'border-[#28A322] bg-[#DFF3DE]/45' : 'border-[#E5E7EB] bg-white hover:bg-[#F3F4F6]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13.5px] font-bold text-[#111111]">{ag.name}</span>
                      <span className="text-[12px] font-mono-num font-bold text-[#1D7D18]">
                        #{ag.code}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#6B7280] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {ag.location}, {ag.city} · {ag.hours}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
