import React, { useRef, useState } from 'react';
import { ChevronRight, RefreshCw, Search, Upload, UserPlus, X } from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { SEND_BANK_CHANNELS, SEND_WALLET_CHANNELS } from '../data/seedData';
import { computeCashoutFee, computeTransferFee, formatKwacha } from '../utils/format';
import { formatLocalPhoneCompact, isValidMalawiPhone, normalizeMalawiPhone } from '../utils/security';

interface ContactPickerNavigator extends Navigator {
  contacts?: {
    select: (
      properties: string[],
      options?: { multiple?: boolean }
    ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
  };
}

function parseVCardContacts(vcfText: string): Array<{ name: string; phone: string }> {
  const results: Array<{ name: string; phone: string }> = [];
  const cards = vcfText.split(/BEGIN:VCARD/i);
  for (const card of cards) {
    if (!card.trim()) continue;
    const fnMatch = card.match(/^FN(?:;[^:]*)?:(.+)$/im);
    const nMatch = card.match(/^N(?:;[^:]*)?:([^;\r\n]*);?([^;\r\n]*)/im);
    const rawName = (
      fnMatch?.[1]?.trim() ||
      [nMatch?.[2]?.trim(), nMatch?.[1]?.trim()].filter(Boolean).join(' ') ||
      ''
    ).trim();
    const telMatches = [...card.matchAll(/^TEL(?:;[^:]*)?:(.+)$/gim)];
    for (const m of telMatches) {
      const rawTel = m[1].trim();
      if (rawTel) {
        results.push({ name: rawName || rawTel, phone: rawTel });
      }
    }
  }
  return results;
}

const WalletChannelLogo: React.FC<{ id: string }> = ({ id }) => {
  if (id === 'mobiwallet') {
    return (
      <div className="w-8 h-8 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
          <path
            d="M5 9.5C5 7.8 6.3 6.5 8 6.5H20C21.7 6.5 23 7.8 23 9.5V18.5C23 20.2 21.7 21.5 20 21.5H8C6.3 21.5 5 20.2 5 18.5V9.5Z"
            fill="#28A322"
            fillOpacity="0.18"
            stroke="#28A322"
            strokeWidth="1.8"
          />
          <path
            d="M16.5 14H23V17.5H16.5C15.5 17.5 14.8 16.7 14.8 15.75C14.8 14.8 15.5 14 16.5 14Z"
            fill="#28A322"
          />
          <circle cx="17.2" cy="15.75" r="0.9" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }
  if (id === 'airtel-money') {
    return (
      <div className="w-8 h-8 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
          <path
            d="M17.8 6.2C13.1 6.2 8.2 9.4 7.6 13.7C7.1 17.3 10 20.3 13.7 20.3C17.2 20.3 20.2 17.4 20.2 13.8C20.2 11.1 18.4 9.2 16 9.2C13.9 9.2 12.2 10.7 12.2 12.6C12.2 14.1 13.3 15.2 14.8 15.2C16.1 15.2 17 14.2 17 13.1"
            stroke="#E40000"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="19.8" cy="20.2" r="2" fill="#E40000" />
        </svg>
      </div>
    );
  }
  return null;
};

const BankEmblem: React.FC<{ id: string }> = ({ id }) => {
  switch (id) {
    case 'cdh':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="19" fill="#1C305C" stroke="#B08D38" strokeWidth="1.5" />
          <path d="M22 8L34 20L22 32L10 20L22 8Z" stroke="#B08D38" strokeWidth="1.2" />
          <text x="22" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="800" fontFamily="system-ui">CDH</text>
        </svg>
      );
    case 'centenary':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="19" fill="#0072CE" />
          <path d="M22 10V22L28 28" stroke="#FFCC00" strokeWidth="3" strokeLinecap="round" />
          <circle cx="22" cy="18" r="4" fill="#FFFFFF" />
        </svg>
      );
    case 'ecobank':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="19" fill="#004C97" />
          <text x="22" y="20" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700" fontFamily="system-ui">Ecobank</text>
          <path d="M12 28H32" stroke="#8DC63F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'fcb':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <rect x="6" y="6" width="32" height="32" rx="4" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
          <path d="M12 14H24L18 22L24 30H12" fill="none" stroke="#003366" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 14H32V30H24" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'fdh':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <rect x="6" y="6" width="32" height="32" rx="6" fill="#1E40AF" />
          <path d="M13 14H18C22 14 25 16.5 25 20C25 23.5 22 26 18 26H13V14Z" fill="#FACC15" />
          <path d="M21 21L29 29" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'finca':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="19" fill="#991B1B" />
          <path d="M15 28C17 20 27 20 29 28" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <circle cx="22" cy="15" r="3.5" fill="#FFFFFF" />
        </svg>
      );
    case 'nbm':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <path d="M10 14H16L22 26L28 14H34V30H29V20L22 31L15 20V30H10V14Z" fill="#1E3A8A" />
        </svg>
      );
    case 'nbs':
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="19" fill="#1D4ED8" />
          <path d="M13 24C16 16 28 16 31 24" stroke="#EF4444" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M16 27C18 22 26 22 28 27" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'std':
    default:
      return (
        <svg viewBox="0 0 44 44" className="w-11 h-11" fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="19" fill="#0033A0" />
          <path d="M14 17C17 14 27 14 30 17" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M14 27C17 30 27 30 30 27" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M22 12V32" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
};

export const SendMoneyScreen: React.FC<{ initialProvider?: string }> = ({ initialProvider }) => {
  const { state, sendMoney, addBeneficiary, showToast } = useApp();
  const [selectedChannel, setSelectedChannel] = useState<string | null>(initialProvider || null);
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [sendWithFees, setSendWithFees] = useState(false);
  const [showContacts, setShowContacts] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [syncingContacts, setSyncingContacts] = useState(false);
  const [error, setError] = useState('');
  const vcfInputRef = useRef<HTMLInputElement | null>(null);

  const importParsedContacts = (items: Array<{ name: string; phone: string }>) => {
    let addedCount = 0;
    let firstSelected: { name: string; phone: string } | null = null;

    for (const item of items) {
      const normalized = normalizeMalawiPhone(item.phone);
      if (!/^\+265\d{9}$/.test(normalized)) continue;
      if (!firstSelected) {
        firstSelected = { name: item.name.trim() || formatLocalPhoneCompact(normalized), phone: normalized };
      }
      const alreadyExists = state.beneficiaries.some((b) => b.phoneNumber === normalized);
      if (!alreadyExists) {
        const res = addBeneficiary({
          name: item.name.trim() || formatLocalPhoneCompact(normalized),
          phoneNumber: normalized,
          channel: selectedChannel || 'MobiWallet',
          forBundleSharing: false,
        });
        if (res.ok) addedCount += 1;
      }
    }

    if (items.length === 1 && firstSelected) {
      setRecipientPhone(formatLocalPhoneCompact(firstSelected.phone));
      setRecipientName(firstSelected.name);
      setError('');
      setShowContacts(false);
      showToast(`Selected ${firstSelected.name}`);
      return;
    }

    if (addedCount > 0) {
      showToast(`Synced ${addedCount} contact${addedCount === 1 ? '' : 's'}`);
    } else if (firstSelected) {
      showToast('Contacts already synced');
    } else {
      showToast('No valid +265 Malawi phone numbers found');
    }
  };

  const handleSyncDeviceContacts = async (openModalOnFallback = true) => {
    const nav = navigator as ContactPickerNavigator;
    if (nav.contacts && typeof nav.contacts.select === 'function') {
      try {
        setSyncingContacts(true);
        const picked = await nav.contacts.select(['name', 'tel'], { multiple: true });
        const flattened: Array<{ name: string; phone: string }> = [];
        for (const c of picked) {
          const cname = c.name?.[0] || '';
          for (const tel of c.tel || []) {
            flattened.push({ name: cname || tel, phone: tel });
          }
        }
        if (flattened.length > 0) {
          importParsedContacts(flattened);
        }
        return;
      } catch {
        // Contact Picker unavailable in iframe or cancelled -> fall through to sheet / vCard
      } finally {
        setSyncingContacts(false);
      }
    }

    if (openModalOnFallback) {
      setShowContacts(true);
    } else {
      vcfInputRef.current?.click();
    }
  };

  const handleVcfSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseVCardContacts(text);
    importParsedContacts(parsed);
  };

  const handleSaveNewContact = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addBeneficiary({
      name: newContactName,
      phoneNumber: newContactPhone,
      channel: selectedChannel || 'MobiWallet',
      forBundleSharing: false,
    });
    if (!res.ok) {
      setError(res.error || 'Could not save contact.');
      return;
    }
    const normalized = normalizeMalawiPhone(newContactPhone);
    setRecipientPhone(formatLocalPhoneCompact(normalized));
    setRecipientName(newContactName.trim());
    setNewContactName('');
    setNewContactPhone('');
    setShowAddContact(false);
    setShowContacts(false);
    setError('');
  };

  const numericAmount = Number(amount) || 0;
  const baseFee = selectedChannel ? computeTransferFee(numericAmount, selectedChannel) : 0;
  const fee = selectedChannel
    ? sendWithFees
      ? baseFee + computeCashoutFee(numericAmount)
      : baseFee
    : 0;
  const totalDebit = numericAmount + fee;

  const isWalletChannel =
    selectedChannel === 'MobiWallet' ||
    selectedChannel === 'TNM Mpamba' ||
    selectedChannel === 'Airtel Money';

  const handleNextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedChannel) return;
    if (!recipientPhone.trim()) return setError('Enter recipient phone or account number.');
    if (isWalletChannel && !isValidMalawiPhone(recipientPhone)) {
      return setError('Enter a valid Malawi phone number (e.g. 0888 201 944 or +265 888 201 944).');
    }
    if (numericAmount < 100) return setError('Minimum transfer amount is K100.');
    if (state.walletBalance < totalDebit) {
      return setError(`Insufficient balance. Need ${formatKwacha(totalDebit)} including fee.`);
    }

    const normalized = normalizeMalawiPhone(recipientPhone);
    const matchedBen = state.beneficiaries.find((b) => b.phoneNumber === normalized);
    const matchedAcc = state.accounts.find((a) => a.phoneNumber === normalized);
    const matchedUser = state.registeredUsers.find((u) => u.phoneNumber === normalized);
    const resolvedName =
      recipientName.trim() ||
      matchedBen?.name ||
      matchedAcc?.holderName ||
      matchedUser?.fullName ||
      formatLocalPhoneCompact(normalized);

    const res = sendMoney({
      channel: selectedChannel,
      recipientPhone: recipientPhone.trim(),
      recipientName: resolvedName,
      amount: numericAmount,
      description: description.trim() || undefined,
      sendWithCashoutFees: sendWithFees,
    });
    if (!res.ok) {
      setError(res.error || 'Transfer failed.');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823] relative">
      <SubScreenHeader title="Send Money" />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 py-5 space-y-5">
        {!selectedChannel ? (
          <>
            <section>
              <h2 className="text-[16px] font-bold text-[#111111] mb-2">Wallets</h2>
              <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] divide-y divide-[#ECEEF1] overflow-hidden">
                {SEND_WALLET_CHANNELS.map((w) => {
                  const hasLogo = w.id === 'mobiwallet' || w.id === 'airtel-money';
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedChannel(w.name)}
                      className="w-full px-4 py-4 flex items-center justify-between gap-3 hover:bg-[#F3F4F6]/60 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {hasLogo ? (
                          <WalletChannelLogo id={w.id} />
                        ) : (
                          <span className="w-8 shrink-0" aria-hidden="true" />
                        )}
                        <p className="text-[15px] font-normal text-[#111111] truncate">{w.name}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <h2 className="text-[16px] font-bold text-[#111111] mb-2">Banks</h2>
              <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] grid grid-cols-3 gap-y-4 gap-x-2">
                {SEND_BANK_CHANNELS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedChannel(b.fullName)}
                    className="flex flex-col items-center gap-2 py-2 px-1 rounded-xl hover:bg-[#F3F4F6] active:scale-95 transition-all cursor-pointer"
                  >
                    <div className="w-11 h-11 flex items-center justify-center">
                      <BankEmblem id={b.id} />
                    </div>
                    <span className="text-[12.5px] font-medium text-[#111111] text-center leading-tight">
                      {b.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : (
          <form onSubmit={handleNextSubmit} className="space-y-4">
            {/* White rounded card container matching image__1__341db3aa.png without the heart */}
            <div className="bg-white rounded-[20px] p-5 shadow-[0_2px_10px_rgba(0,0,0,0.04)] space-y-4">
              <div>
                <label className="block text-[12.5px] font-semibold text-[#111111] mb-1.5">
                  Phone Number
                </label>
                <div className="relative flex items-center">
                  <button
                    type="button"
                    onClick={() => setShowContacts(true)}
                    aria-label="Choose from saved contacts"
                    className="absolute left-3.5 text-[#374151] hover:text-[#28A322] flex items-center justify-center cursor-pointer"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <rect x="4" y="4" width="16" height="16" rx="2" />
                      <path d="M8 9h8M8 13h8M8 17h5" strokeLinecap="round" />
                    </svg>
                  </button>
                  <input
                    type="text"
                    value={recipientPhone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRecipientPhone(val);
                      const matched = state.beneficiaries.find(
                        (b) => b.phoneNumber === normalizeMalawiPhone(val)
                      );
                      if (matched) setRecipientName(matched.name);
                    }}
                    placeholder="0888 201 944"
                    className="w-full h-12 rounded-xl border border-[#D1D5DB] pl-11 pr-11 text-[14.5px] tabular-nums focus:outline-none focus:border-[#28A322]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSyncDeviceContacts(true)}
                    aria-label="Sync and open phonebook contacts"
                    className="absolute right-3.5 text-[#4B5563] hover:text-[#28A322] flex items-center justify-center cursor-pointer"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="4" y="3" width="16" height="18" rx="2" />
                      <circle cx="12" cy="10" r="2.5" />
                      <path d="M8.5 16.5c.8-1.8 2.1-2.5 3.5-2.5s2.7.7 3.5 2.5" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#111111] mb-1.5">
                  Recipient Name
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Recipient name"
                  className="w-full h-12 rounded-xl border border-[#D1D5DB] px-3.5 text-[14.5px] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#28A322]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#111111] mb-1.5">
                  Amount
                </label>
                <input
                  type="number"
                  min={100}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount to send"
                  className="w-full h-12 rounded-xl border border-[#D1D5DB] px-3.5 text-[14.5px] placeholder:text-[#9CA3AF] tabular-nums focus:outline-none focus:border-[#28A322]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#111111] mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description here"
                  className="w-full h-12 rounded-xl border border-[#D1D5DB] px-3.5 text-[14.5px] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#28A322]"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  role="switch"
                  aria-checked={sendWithFees}
                  onClick={() => setSendWithFees(!sendWithFees)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    sendWithFees ? 'bg-[#28A322]' : 'bg-[#D1D5DB]'
                  }`}
                >
                  <div
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform shadow-sm ${
                      sendWithFees ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <span className="flex-1 ml-3 text-[13.5px] font-medium text-[#111111]">
                  Send with cashout fees
                </span>
              </div>

              {error && (
                <div className="rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/30 px-3.5 py-2.5 text-[12.5px] font-semibold text-[#FF3B30]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-[10px] bg-[#28A322] hover:bg-[#1D7D18] text-white text-[15px] font-semibold cursor-pointer transition-colors"
              >
                Next
              </button>
            </div>

            {numericAmount > 0 && (
              <div className="bg-white rounded-[16px] p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] space-y-2 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Transfer Amount</span>
                  <span className="font-bold tabular-nums">{formatKwacha(numericAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Applicable Fee</span>
                  <span className="font-semibold tabular-nums">{formatKwacha(fee)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#ECEEF1] font-bold">
                  <span>Total Debit</span>
                  <span className="text-[#1D7D18] tabular-nums">{formatKwacha(totalDebit)}</span>
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      <input
        ref={vcfInputRef}
        type="file"
        accept=".vcf,text/vcard"
        onChange={handleVcfSelected}
        className="hidden"
      />

      {showContacts && (
        <div className="absolute inset-0 z-40 bg-black/45 flex items-end justify-center">
          <div className="w-full bg-white rounded-t-[24px] p-5 pb-7 space-y-3.5 max-h-[82%] flex flex-col">
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-[16px] font-bold text-[#111111]">Phone Contacts</h3>
                <p className="text-[11.5px] text-[#6B7280]">
                  Sync contacts from your phone or saved directory
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowContacts(false)}
                className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 shrink-0">
              <button
                type="button"
                disabled={syncingContacts}
                onClick={() => handleSyncDeviceContacts(false)}
                className="h-10 px-3 rounded-xl bg-[#28A322] hover:bg-[#1D7D18] text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingContacts ? 'animate-spin' : ''}`} />
                Sync Device Contacts
              </button>
              <button
                type="button"
                onClick={() => setShowAddContact((v) => !v)}
                className="h-10 px-3 rounded-xl bg-[#DFF3DE] text-[#1D7D18] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {showAddContact ? 'Cancel' : 'Add Contact'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => vcfInputRef.current?.click()}
              className="w-full py-2 px-3 rounded-xl border border-dashed border-[#D1D5DB] text-[12px] text-[#4B5563] hover:border-[#28A322] hover:text-[#1D7D18] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Contacts File (.vcf vCard)
            </button>

            {showAddContact && (
              <form
                onSubmit={handleSaveNewContact}
                className="bg-[#F3F4F6] rounded-2xl p-3 space-y-2.5 shrink-0"
              >
                <input
                  type="text"
                  required
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder="Contact Full Name"
                  className="w-full h-10 rounded-xl bg-white border border-[#D1D5DB] px-3 text-[13.5px] focus:outline-none focus:border-[#28A322]"
                />
                <input
                  type="tel"
                  required
                  value={newContactPhone}
                  onChange={(e) => setNewContactPhone(e.target.value)}
                  placeholder="0888 123 456"
                  className="w-full h-10 rounded-xl bg-white border border-[#D1D5DB] px-3 text-[13.5px] tabular-nums focus:outline-none focus:border-[#28A322]"
                />
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
                >
                  Save &amp; Select Contact
                </button>
              </form>
            )}

            <div className="relative shrink-0">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                placeholder="Search contacts by name or number"
                className="w-full h-10 rounded-xl bg-[#F3F4F6] pl-9 pr-3 text-[13.5px] focus:outline-none focus:ring-1 focus:ring-[#28A322]"
              />
            </div>

            <div className="divide-y divide-[#ECEEF1] overflow-y-auto flex-1">
              {state.beneficiaries
                .filter((ben) => {
                  if (ben.id === 'ben-1' || ben.id === 'ben-2' || ben.id === 'ben-3') {
                    return false;
                  }
                  const q = contactSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    ben.name.toLowerCase().includes(q) ||
                    ben.phoneNumber.toLowerCase().includes(q) ||
                    formatLocalPhoneCompact(ben.phoneNumber).includes(q)
                  );
                })
                .map((ben) => (
                  <button
                    key={ben.id}
                    type="button"
                    onClick={() => {
                      setRecipientPhone(formatLocalPhoneCompact(ben.phoneNumber));
                      setRecipientName(ben.name);
                      setError('');
                      setShowContacts(false);
                    }}
                    className="w-full py-3 flex items-center justify-between text-left hover:bg-[#F3F4F6]/60 px-2 rounded-lg cursor-pointer"
                  >
                    <div>
                      <p className="text-[14px] font-semibold text-[#111111]">{ben.name}</p>
                      <p className="text-[12.5px] text-[#6B7280] tabular-nums">
                        {formatLocalPhoneCompact(ben.phoneNumber)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
