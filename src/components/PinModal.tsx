import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';

export const PinModal: React.FC = () => {
  const { pinRequest, submitPinModal, cancelPinModal } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (pinRequest) {
      setPin('');
      setError('');
      setVerifying(false);
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [pinRequest]);

  if (!pinRequest) return null;

  const handleConfirm = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pin.length < 4) {
      setError('Enter a 4-digit PIN');
      setShaking(true);
      window.setTimeout(() => setShaking(false), 350);
      return;
    }
    setVerifying(true);
    const res = await submitPinModal(pin);
    setVerifying(false);
    if (!res.valid) {
      setError(res.error || 'Incorrect PIN. Try again.');
      setShaking(true);
      setPin('');
      window.setTimeout(() => setShaking(false), 350);
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-black/30 backdrop-blur-[4px] flex items-center justify-center px-8">
      <form
        onSubmit={handleConfirm}
        className={`w-full max-w-[292px] rounded-[22px] bg-white/92 backdrop-blur-2xl shadow-[0_22px_54px_rgba(17,17,17,0.28)] border border-white/80 pt-5 pb-4 px-5 text-left transition-transform ${
          shaking ? 'animate-shake' : ''
        }`}
      >
        <h2 className="text-[17px] font-bold text-[#111111] leading-tight">
          {pinRequest.isFirstSetup ? 'Create Wallet PIN' : 'Wallet PIN'}
        </h2>
        <p className="text-[13px] text-[#374151] mt-1">
          {pinRequest.isFirstSetup ? 'Choose your 4-digit PIN' : 'Enter Wallet PIN'}
        </p>

        <div className="mt-4">
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
              setPin(cleaned);
              if (error) setError('');
            }}
            aria-label="Wallet PIN"
            className="w-full h-10 rounded-full bg-black/8 border border-black/5 px-4 text-center text-[18px] tracking-[0.45em] font-mono-num text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#28A322]/40 focus:bg-white transition-all"
          />
        </div>

        {error && <p className="text-[11.5px] text-[#FF3B30] font-semibold mt-2">{error}</p>}

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <button
            type="button"
            onClick={cancelPinModal}
            className="h-10 rounded-full bg-black/8 hover:bg-black/12 text-[#111111] text-[14px] font-semibold transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={verifying}
            className={`h-10 rounded-full text-[14px] font-semibold transition-all cursor-pointer ${
              pin.length === 4
                ? 'bg-[#28A322] text-white hover:bg-[#1D7D18]'
                : 'bg-black/8 text-[#111111] hover:bg-black/12'
            }`}
          >
            {verifying ? '...' : pinRequest.isFirstSetup ? 'Set PIN' : 'Confirm'}
          </button>
        </div>
      </form>
    </div>
  );
};
