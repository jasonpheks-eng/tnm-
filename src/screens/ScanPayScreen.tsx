import React, { useState } from 'react';
import { Camera, QrCode, ShieldCheck } from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { DEMO_MERCHANTS } from '../data/seedData';
import { formatKwacha } from '../utils/format';

export const ScanPayScreen: React.FC = () => {
  const { scanPay, requestPin } = useApp();
  const [tab, setTab] = useState<'scan' | 'generator'>('scan');
  const [cameraGranted, setCameraGranted] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'requesting' | 'active' | 'denied'>('idle');
  const [merchantCode, setMerchantCode] = useState(DEMO_MERCHANTS[0].code);
  const [merchantName, setMerchantName] = useState(DEMO_MERCHANTS[0].name);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [genAmount, setGenAmount] = useState('4500');
  const [genMerchant, setGenMerchant] = useState(DEMO_MERCHANTS[0].id);
  const [error, setError] = useState('');

  const handleRequestCamera = async () => {
    setCameraStatus('requesting');
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        stream.getTracks().forEach((t) => t.stop());
      }
      setCameraGranted(true);
      setCameraStatus('active');
    } catch {
      // In sandboxed iframe without hardware camera, fall back to interactive simulated scanner
      setCameraGranted(true);
      setCameraStatus('denied');
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const amt = Number(amount) || 0;
    if (!merchantCode.trim()) return setError('Merchant code is required.');
    if (amt < 50) return setError('Minimum merchant payment is K50.');

    const ok = await requestPin({
      title: 'Confirm Demo QR Payment',
      subtitle: `Pay ${formatKwacha(amt)} to ${merchantName} (DEMO)`,
    });
    if (!ok) return;

    const res = scanPay({
      merchantCode: merchantCode.trim(),
      merchantName: merchantName.trim(),
      amount: amt,
      note: note.trim() || undefined,
    });
    if (!res.ok) setError(res.error || 'Payment failed.');
  };

  const selectedGenMerchant = DEMO_MERCHANTS.find((m) => m.id === genMerchant) || DEMO_MERCHANTS[0];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#2BA823]">
      <SubScreenHeader title="Scan to pay" />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F2F3F6] rounded-t-[24px] px-6 py-5 space-y-4">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white border border-[#D9DDE3]">
          <button
            type="button"
            onClick={() => setTab('scan')}
            className={`h-9 rounded-lg text-[12.5px] font-bold cursor-pointer ${
              tab === 'scan' ? 'bg-[#28A322] text-white' : 'text-[#777777]'
            }`}
          >
            Scan & Pay
          </button>
          <button
            type="button"
            onClick={() => setTab('generator')}
            className={`h-9 rounded-lg text-[12.5px] font-bold cursor-pointer ${
              tab === 'generator' ? 'bg-[#28A322] text-white' : 'text-[#777777]'
            }`}
          >
            Demo QR Generator
          </button>
        </div>

        {tab === 'scan' ? (
          <>
            <div className="bg-[#111111] rounded-2xl p-5 text-white flex flex-col items-center text-center space-y-3">
              {!cameraGranted ? (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
                    <Camera className="w-7 h-7 text-[#28A322]" />
                  </div>
                  <div>
                    <p className="text-[14px] font-bold">Camera Permission Required</p>
                    <p className="text-[12px] text-white/75 mt-0.5">
                      Grant camera access to scan a merchant QR or test with sample demo merchants below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestCamera}
                    className="px-4 h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
                  >
                    {cameraStatus === 'requesting' ? 'Requesting...' : 'Enable QR Scanner'}
                  </button>
                </>
              ) : (
                <>
                  <div className="w-36 h-36 rounded-2xl border-2 border-[#28A322] flex items-center justify-center relative bg-white/5">
                    <QrCode className="w-20 h-20 text-white/90" />
                    <div className="absolute inset-x-2 top-1/2 h-0.5 bg-[#28A322] shadow-[0_0_8px_#28A322]" />
                  </div>
                  <p className="text-[11.5px] text-white/80">
                    {cameraStatus === 'denied'
                      ? 'Camera unavailable in preview — simulated QR scanner active. Tap a demo merchant:'
                      : 'Scanner active · Tap a demo merchant QR to simulate scan:'}
                  </p>
                </>
              )}

              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {DEMO_MERCHANTS.map((m) => (
                  <button
                    key={m.code}
                    type="button"
                    onClick={() => {
                      setMerchantCode(m.code);
                      setMerchantName(m.name);
                      setCameraGranted(true);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      merchantCode === m.code
                        ? 'bg-[#28A322] text-white'
                        : 'bg-white/15 text-white/90 hover:bg-white/25'
                    }`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handlePay} className="bg-white rounded-2xl p-4 border border-[#D9DDE3] space-y-3.5">
              <div className="flex items-center gap-2 text-[12px] font-bold text-[#1E7E17] bg-[#E2F4E0]/60 px-3 py-2 rounded-xl">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Simulated Demo Merchant Pay (Awaiting Live Merchant API)</span>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                  Merchant Code
                </label>
                <input
                  type="text"
                  value={merchantCode}
                  onChange={(e) => setMerchantCode(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px] font-mono-num"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                  Merchant Name
                </label>
                <input
                  type="text"
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                  Amount (MWK)
                </label>
                <input
                  type="number"
                  min={50}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[15px] font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#111111] mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Receipt #402"
                  className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px]"
                />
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
                Confirm Demo QR Payment
              </button>
            </form>
          </>
        ) : (
          <div className="bg-white rounded-2xl p-5 border border-[#D9DDE3] space-y-4 text-center">
            <h2 className="text-[15.5px] font-bold text-[#111111]">Demo Merchant QR Generator</h2>
            <p className="text-[12.5px] text-[#777777]">
              Generate a test QR payload for any demo merchant and test the Scan & Pay checkout.
            </p>

            <div className="text-left space-y-3">
              <select
                value={genMerchant}
                onChange={(e) => setGenMerchant(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3 text-[13.5px] bg-white"
              >
                {DEMO_MERCHANTS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (#{m.code})
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={genAmount}
                onChange={(e) => setGenAmount(e.target.value)}
                placeholder="Preset Amount (MWK)"
                className="w-full h-11 rounded-xl border border-[#D9DDE3] px-3.5 text-[14px] tabular-nums"
              />
            </div>

            {/* Deterministic SVG QR Matrix Visual */}
            <div className="inline-flex flex-col items-center p-4 rounded-2xl bg-[#F2F3F6] border border-[#D9DDE3]">
              <svg viewBox="0 0 120 120" className="w-36 h-36 bg-white p-2 rounded-xl">
                <rect x="8" y="8" width="28" height="28" fill="#111111" />
                <rect x="14" y="14" width="16" height="16" fill="#FFFFFF" />
                <rect x="18" y="18" width="8" height="8" fill="#28A322" />
                <rect x="84" y="8" width="28" height="28" fill="#111111" />
                <rect x="90" y="14" width="16" height="16" fill="#FFFFFF" />
                <rect x="94" y="18" width="8" height="8" fill="#28A322" />
                <rect x="8" y="84" width="28" height="28" fill="#111111" />
                <rect x="14" y="90" width="16" height="16" fill="#FFFFFF" />
                <rect x="18" y="94" width="8" height="8" fill="#28A322" />
                <rect x="46" y="16" width="8" height="8" fill="#111111" />
                <rect x="62" y="16" width="12" height="8" fill="#111111" />
                <rect x="46" y="34" width="28" height="8" fill="#111111" />
                <rect x="16" y="48" width="16" height="8" fill="#111111" />
                <rect x="42" y="50" width="24" height="20" fill="#28A322" />
                <rect x="74" y="48" width="32" height="10" fill="#111111" />
                <rect x="46" y="80" width="18" height="10" fill="#111111" />
                <rect x="74" y="72" width="16" height="18" fill="#111111" />
                <rect x="96" y="86" width="14" height="22" fill="#111111" />
              </svg>
              <p className="text-[11px] font-mono-num text-[#111111] mt-2">
                MWQR|{selectedGenMerchant.code}|MWK{genAmount || '0'}|DEMO
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setMerchantCode(selectedGenMerchant.code);
                setMerchantName(selectedGenMerchant.name);
                setAmount(genAmount);
                setCameraGranted(true);
                setTab('scan');
              }}
              className="w-full h-11 rounded-xl bg-[#28A322] text-white text-[14px] font-bold cursor-pointer"
            >
              Simulate Scanning This QR
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
