import React, { useState } from 'react';
import { Check, ChevronRight, Plus, Router, Smartphone, Wifi } from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { formatLocalPhoneCompact } from '../utils/security';

export const AccountsScreen: React.FC = () => {
  const { state, activeAccount, switchAccount, addAssociatedAccount } = useApp();
  const [filterCat, setFilterCat] = useState<'my' | 'added' | 'managed'>('my');
  const [showAdd, setShowAdd] = useState(false);
  const [alias, setAlias] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [deviceType, setDeviceType] = useState<'phone' | 'mifi' | 'router'>('phone');
  const [category, setCategory] = useState<'my' | 'added' | 'managed'>('my');
  const [error, setError] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = addAssociatedAccount({ alias, phoneNumber, deviceType, category });
    if (!res.ok) {
      setError(res.error || 'Could not link number.');
      return;
    }
    setAlias('');
    setPhoneNumber('');
    setFilterCat(category);
    setShowAdd(false);
  };

  const myCount = state.accounts.filter((a) => a.category === 'my').length;
  const addedCount = state.accounts.filter((a) => a.category === 'added').length;
  const managedCount = state.accounts.filter((a) => a.category === 'managed').length;
  const visibleList = state.accounts.filter((a) => a.category === filterCat);

  const getDeviceIcon = (type: 'phone' | 'mifi' | 'router') => {
    if (type === 'mifi') return <Wifi className="w-5 h-5 text-[#28A322]" />;
    if (type === 'router') return <Router className="w-5 h-5 text-[#28A322]" />;
    return <Smartphone className="w-5 h-5 text-[#28A322]" />;
  };

  return (
    <div className="flex flex-col h-full bg-[#2BA823]">
      <SubScreenHeader title="Accounts" />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 pt-5 pb-10 space-y-4">
        {/* Top Row: Accounts (N) + "+ Add account" button matching video 00:24 */}
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-[#111111]">
            Accounts ({state.accounts.length})
          </h2>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111111] cursor-pointer"
          >
            <span className="w-6 h-6 rounded-full bg-[#28A322] text-white flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </span>
            Add account
          </button>
        </div>

        {/* Filter Pills matching video 00:24-00:28 */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              { key: 'my', label: `My accounts(${myCount})` },
              { key: 'added', label: `Added accounts(${addedCount})` },
              { key: 'managed', label: `Managed accounts(${managedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterCat(tab.key)}
              className={`px-3.5 py-2 rounded-full text-[13px] font-medium shrink-0 transition-colors cursor-pointer ${
                filterCat === tab.key
                  ? 'bg-[#28A322] text-white'
                  : 'bg-[#E5E7EB] text-[#6B7280] hover:text-[#111111]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-3"
          >
            <h3 className="text-[14px] font-bold text-[#111111]">Add Number or Device</h3>

            <div className="grid grid-cols-3 gap-2">
              {(['phone', 'mifi', 'router'] as const).map((dt) => (
                <button
                  key={dt}
                  type="button"
                  onClick={() => setDeviceType(dt)}
                  className={`h-9 rounded-xl text-[12px] font-bold capitalize border cursor-pointer ${
                    deviceType === dt
                      ? 'bg-[#DFF3DE] border-[#28A322] text-[#1D7D18]'
                      : 'bg-[#F3F4F6] border-transparent text-[#6B7280]'
                  }`}
                >
                  {dt === 'mifi' ? 'MiFi' : dt}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="Alias (e.g. WIFI, Work SIM, Home Router)"
              className="w-full h-11 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] px-3.5 text-[13.5px]"
            />

            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+265 888 000 000"
              className="w-full h-11 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] px-3.5 text-[13.5px] tabular-nums"
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'my' | 'added' | 'managed')}
              className="w-full h-11 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] px-3 text-[13px] font-semibold"
            >
              <option value="my">My accounts</option>
              <option value="added">Added accounts</option>
              <option value="managed">Managed accounts</option>
            </select>

            {error && <p className="text-[12px] font-semibold text-[#FF3B30]">{error}</p>}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAdd(false);
                  setError('');
                }}
                className="h-10 rounded-xl border border-[#E5E7EB] text-[13px] font-semibold text-[#6B7280] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
              >
                Add & Activate
              </button>
            </div>
          </form>
        )}

        {visibleList.length === 0 ? (
          <div className="bg-white rounded-[16px] p-6 text-center text-[13px] text-[#6B7280]">
            No accounts in this group yet. Tap &ldquo;+ Add account&rdquo; to link one.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleList.map((acc) => {
              const isActive = acc.id === activeAccount.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => switchAccount(acc.id)}
                  className="w-full bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 text-left hover:ring-1 hover:ring-[#28A322] cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-8 h-8 flex items-center justify-center shrink-0">
                      {getDeviceIcon(acc.deviceType)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[15px] font-medium text-[#111111] truncate">
                          {acc.holderName || acc.alias}
                        </p>
                        {isActive && (
                          <span className="w-4.5 h-4.5 rounded-full bg-[#28A322] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-[#6B7280] tabular-nums mt-0.5">
                        {formatLocalPhoneCompact(acc.phoneNumber)}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
