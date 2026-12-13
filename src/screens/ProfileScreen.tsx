import React, { useState } from 'react';
import {
  AlertCircle,
  ChevronRight,
  Cloud,
  FileText,
  Globe,
  HelpCircle,
  Info,
  KeyRound,
  LogOut,
  MonitorSmartphone,
  Phone,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { SubScreenHeader } from '../components/SubScreenHeader';
import { useApp } from '../context/AppContext';
import { formatLocalPhoneCompact } from '../utils/security';

type ProfilePanel =
  | null
  | 'account_info'
  | 'sessions'
  | 'security'
  | 'admin'
  | 'contacts'
  | 'faqs'
  | 'incident'
  | 'language'
  | 'about'
  | 'terms'
  | 'privacy';

export const ProfileScreen: React.FC = () => {
  const {
    state,
    activeAccount,
    updateProfile,
    changeDemoPin,
    resetDemoPinDirect,
    toggleBiometric,
    setLanguage,
    revokeSession,
    submitIncidentReport,
    adminSwitchRole,
    navigate,
    resetDemoData,
    signInWithGoogle,
    signOutSession,
    firebaseUser,
    isFirebaseAdmin,
    syncingFirebase,
    showToast,
  } = useApp();

  const [panel, setPanel] = useState<ProfilePanel>(null);

  const [fullName, setFullName] = useState(state.currentUser.fullName);
  const [email, setEmail] = useState(state.currentUser.email);
  const [prefs, setPrefs] = useState(state.currentUser.notificationPrefs);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [resetNewPin, setResetNewPin] = useState('');
  const [otpIssued, setOtpIssued] = useState('');

  const [incSubject, setIncSubject] = useState('');
  const [incDetails, setIncDetails] = useState('');

  const togglePanel = (target: ProfilePanel) => {
    setPinErr('');
    setPanel((prev) => (prev === target ? null : target));
  };

  const initials = state.currentUser.fullName
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handlePinChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinErr('');
    const res = await changeDemoPin(currentPin, newPin);
    if (!res.ok) {
      setPinErr(res.error || 'Could not update PIN.');
      return;
    }
    setCurrentPin('');
    setNewPin('');
  };

  const handleConfirmResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinErr('');
    if (!otpIssued || otpInput.trim() !== otpIssued) {
      setPinErr('Enter the 6-digit verification code shown above.');
      return;
    }
    if (!/^\d{4}$/.test(resetNewPin)) {
      setPinErr('New PIN must be 4 digits.');
      return;
    }
    await resetDemoPinDirect(resetNewPin);
    setOtpInput('');
    setResetNewPin('');
    setOtpIssued('');
  };

  const Row: React.FC<{
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
    danger?: boolean;
    rightNote?: string;
  }> = ({ icon, label, onClick, danger, rightNote }) => (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-4 flex items-center justify-between gap-3 hover:bg-[#F3F4F6]/60 text-left cursor-pointer min-h-[54px]"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`w-7 h-7 flex items-center justify-center shrink-0 ${
            danger ? 'text-[#FF3B30]' : 'text-[#28A322]'
          }`}
        >
          {icon}
        </div>
        <span
          className={`text-[15px] font-normal truncate ${
            danger ? 'text-[#FF3B30]' : 'text-[#111111]'
          }`}
        >
          {label}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {rightNote && <span className="text-[12px] text-[#6B7280]">{rightNote}</span>}
        <ChevronRight className="w-4 h-4 text-[#6B7280]" />
      </div>
    </button>
  );

  return (
    <div className="flex flex-col h-full bg-[#2BA823]">
      <SubScreenHeader title="Profile" />

      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#F3F4F6] rounded-t-[24px] px-5 pt-4 pb-12 space-y-4">
        {/* Top Profile Identity Card matching video 00:29 */}
        <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="p-4 flex items-center gap-3.5 border-b border-[#ECEEF1]">
            <div className="w-14 h-14 rounded-full bg-[#DFF3DE] text-[#1D7D18] font-bold text-[16px] flex items-center justify-center shrink-0">
              {initials || 'MM'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-[#111111] uppercase tracking-wide truncate">
                {state.currentUser.fullName}
              </p>
              <p className="text-[13px] text-[#6B7280] tabular-nums mt-0.5">
                {formatLocalPhoneCompact(activeAccount.phoneNumber)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => togglePanel('account_info')}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#F3F4F6]/60 cursor-pointer"
          >
            <span className="text-[15px] font-normal text-[#111111]">
              Prepaid account
            </span>
            <ChevronRight className="w-4 h-4 text-[#6B7280]" />
          </button>

          {panel === 'account_info' && (
            <div className="p-4 bg-[#F3F4F6]/70 border-t border-[#ECEEF1] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#111111]">Cloud Sync</span>
                {firebaseUser ? (
                  <span className="text-[11.5px] font-semibold text-[#1D7D18] inline-flex items-center gap-1">
                    <Cloud className="w-3.5 h-3.5" />
                    {syncingFirebase ? 'Syncing...' : 'Synced'}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => signInWithGoogle()}
                    className="text-[11.5px] font-semibold px-3 py-1 rounded-lg bg-[#28A322] text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    Sign in with Google
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateProfile({ fullName, email, notificationPrefs: prefs });
                  setPanel(null);
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full h-10 rounded-xl bg-white border border-[#E5E7EB] px-3 text-[13px]"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full h-10 rounded-xl bg-white border border-[#E5E7EB] px-3 text-[13px]"
                />
                <div className="space-y-1.5 text-[12px]">
                  <label className="flex items-center justify-between">
                    <span>Transaction & Receipt Alerts</span>
                    <input
                      type="checkbox"
                      checked={prefs.transactions}
                      onChange={(e) => setPrefs((p) => ({ ...p, transactions: e.target.checked }))}
                      className="accent-[#28A322]"
                    />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Yanga & Promo Alerts</span>
                    <input
                      type="checkbox"
                      checked={prefs.promotions}
                      onChange={(e) => setPrefs((p) => ({ ...p, promotions: e.target.checked }))}
                      className="accent-[#28A322]"
                    />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Security Alerts</span>
                    <input
                      type="checkbox"
                      checked={prefs.securityAlerts}
                      onChange={(e) => setPrefs((p) => ({ ...p, securityAlerts: e.target.checked }))}
                      className="accent-[#28A322]"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#28A322] text-white text-[13px] font-bold cursor-pointer"
                >
                  Save Details
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Account settings section matching video 00:29 */}
        <section>
          <h2 className="text-[16px] font-bold text-[#111111] mb-2">Account settings</h2>
          <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] divide-y divide-[#ECEEF1] overflow-hidden">
            <Row
              icon={<MonitorSmartphone className="w-5 h-5" />}
              label="Device session"
              onClick={() => togglePanel('sessions')}
            />
            {panel === 'sessions' && (
              <div className="p-4 bg-[#F3F4F6]/60 space-y-2">
                {state.sessions.map((s) => (
                  <div
                    key={s.id}
                    className="p-2.5 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-[#111111] truncate">
                        {s.deviceLabel}
                      </p>
                      <p className="text-[11px] text-[#6B7280]">
                        {s.locationHint} · {s.lastActive}
                      </p>
                    </div>
                    {s.current ? (
                      <span className="text-[11px] font-semibold text-[#1D7D18] shrink-0">
                        Current
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => revokeSession(s.id)}
                        className="text-[11px] font-bold text-[#FF3B30] px-2 py-1 rounded bg-[#FF3B30]/10 cursor-pointer shrink-0"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <Row
              icon={<KeyRound className="w-5 h-5" />}
              label="PIN & Biometrics"
              onClick={() => togglePanel('security')}
            />
            {panel === 'security' && (
              <div className="p-4 bg-[#F3F4F6]/60 space-y-3">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="font-semibold text-[#111111]">Biometric Payment Prompt</span>
                  <button
                    type="button"
                    onClick={toggleBiometric}
                    className={`px-3 h-7 rounded-full text-[11px] font-bold cursor-pointer ${
                      state.currentUser.biometricEnabled
                        ? 'bg-[#28A322] text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#6B7280]'
                    }`}
                  >
                    {state.currentUser.biometricEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <form onSubmit={handlePinChange} className="space-y-2 pt-2 border-t border-[#E5E7EB]">
                  <p className="text-[12px] font-bold text-[#111111]">
                    {state.currentUser.pinHash ? 'Change PIN' : 'Create PIN'}
                  </p>
                  {state.currentUser.pinHash && (
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={currentPin}
                      onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="Current 4-digit PIN"
                      className="w-full h-9 rounded-xl bg-white border border-[#E5E7EB] px-3 text-[13px]"
                    />
                  )}
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New 4-digit PIN"
                    className="w-full h-9 rounded-xl bg-white border border-[#E5E7EB] px-3 text-[13px]"
                  />
                  <button
                    type="submit"
                    className="w-full h-9 rounded-xl bg-[#28A322] text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    Save PIN
                  </button>
                </form>

                <form
                  onSubmit={handleConfirmResetPin}
                  className="space-y-2 pt-2 border-t border-[#E5E7EB]"
                >
                  <p className="text-[12px] font-bold text-[#111111]">Reset Forgotten PIN</p>
                  {!otpIssued ? (
                    <button
                      type="button"
                      onClick={() => setOtpIssued(String(Math.floor(100000 + Math.random() * 900000)))}
                      className="w-full h-9 rounded-xl bg-white border border-[#E5E7EB] text-[12px] font-bold cursor-pointer"
                    >
                      Generate OTP Code
                    </button>
                  ) : (
                    <div className="p-2 rounded-xl bg-[#F4B740]/20 text-[#92600A] text-[11.5px] font-semibold">
                      Verification OTP: <strong className="tabular-nums">{otpIssued}</strong>
                    </div>
                  )}
                  <input
                    type="text"
                    inputMode="numeric"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="6-digit OTP"
                    className="w-full h-9 rounded-xl bg-white border border-[#E5E7EB] px-3 text-[13px]"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={resetNewPin}
                    onChange={(e) => setResetNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New 4-digit PIN"
                    className="w-full h-9 rounded-xl bg-white border border-[#E5E7EB] px-3 text-[13px]"
                  />
                  {pinErr && <p className="text-[11.5px] font-semibold text-[#FF3B30]">{pinErr}</p>}
                  <button
                    type="submit"
                    className="w-full h-9 rounded-xl bg-[#1D7D18] text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    Verify & Reset PIN
                  </button>
                </form>
              </div>
            )}

            <Row
              icon={<ShieldCheck className="w-5 h-5" />}
              label="Role & Admin Console"
              rightNote={state.currentUser.role === 'admin' ? 'Admin' : 'Customer'}
              onClick={() => togglePanel('admin')}
            />
            {panel === 'admin' && (
              <div className="p-4 bg-[#F3F4F6]/60 space-y-2.5">
                {firebaseUser && !isFirebaseAdmin ? (
                  <p className="text-[12px] text-[#6B7280]">
                    Signed in as Customer. Admin Console requires verified admin authorization in Firebase.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => adminSwitchRole('user')}
                      className={`h-9 rounded-xl text-[12px] font-bold cursor-pointer ${
                        state.currentUser.role === 'user'
                          ? 'bg-[#28A322] text-white'
                          : 'bg-white border border-[#E5E7EB]'
                      }`}
                    >
                      Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => adminSwitchRole('admin')}
                      className={`h-9 rounded-xl text-[12px] font-bold cursor-pointer ${
                        state.currentUser.role === 'admin'
                          ? 'bg-[#1D7D18] text-white'
                          : 'bg-white border border-[#E5E7EB]'
                      }`}
                    >
                      Admin
                    </button>
                  </div>
                )}
                {state.currentUser.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'admin' })}
                    className="w-full h-10 rounded-xl bg-[#1D7D18] text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    Open Admin Console
                  </button>
                )}
              </div>
            )}

            <Row
              icon={<RotateCcw className="w-5 h-5" />}
              label="Reset Data"
              onClick={resetDemoData}
            />

            <Row
              icon={<LogOut className="w-5 h-5" />}
              label="Logout"
              danger
              onClick={() => {
                void signOutSession();
              }}
            />
          </div>
        </section>

        {/* Contacts section matching video 00:30 */}
        <section>
          <h2 className="text-[16px] font-bold text-[#111111] mb-2">Contacts</h2>
          <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] divide-y divide-[#ECEEF1] overflow-hidden">
            <Row
              icon={<Phone className="w-5 h-5" />}
              label="MobiWallet Contacts"
              onClick={() => togglePanel('contacts')}
            />
            {panel === 'contacts' && (
              <div className="p-4 bg-[#F3F4F6]/60 text-[12.5px] text-[#111111] space-y-1">
                <p>
                  Support Toll-Free: <strong>+265 888 000 100</strong>
                </p>
                <p className="text-[#6B7280]">Email: support@mobiwallet.mw</p>
              </div>
            )}

            <Row
              icon={<HelpCircle className="w-5 h-5" />}
              label="FAQs"
              onClick={() => togglePanel('faqs')}
            />
            {panel === 'faqs' && (
              <div className="p-4 bg-[#F3F4F6]/60 text-[12px] text-[#6B7280] space-y-1.5">
                <p>
                  <strong className="text-[#111111]">Are funds real?</strong> No. All balances and
                  transfers run inside an isolated MWK DEMO environment.
                </p>
                <p>
                  <strong className="text-[#111111]">How do I switch numbers?</strong> Tap your
                  phone number pill at the top header to link phones, MiFi, or routers.
                </p>
              </div>
            )}

            <Row
              icon={<AlertCircle className="w-5 h-5" />}
              label="Report an incident"
              onClick={() => togglePanel('incident')}
            />
            {panel === 'incident' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!incSubject.trim() || !incDetails.trim()) return;
                  submitIncidentReport(incSubject, incDetails);
                  setIncSubject('');
                  setIncDetails('');
                  setPanel(null);
                }}
                className="p-4 bg-[#F3F4F6]/60 space-y-2.5"
              >
                <input
                  type="text"
                  value={incSubject}
                  onChange={(e) => setIncSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full h-9 rounded-xl bg-white border border-[#E5E7EB] px-3 text-[13px]"
                  required
                />
                <textarea
                  value={incDetails}
                  onChange={(e) => setIncDetails(e.target.value)}
                  rows={2}
                  placeholder="Describe the issue..."
                  className="w-full rounded-xl bg-white border border-[#E5E7EB] p-2.5 text-[13px]"
                  required
                />
                <button
                  type="submit"
                  className="w-full h-9 rounded-xl bg-[#28A322] text-white text-[12.5px] font-bold cursor-pointer"
                >
                  Submit Incident Report
                </button>
              </form>
            )}
          </div>
        </section>

        {/* More section matching video 00:30 */}
        <section>
          <h2 className="text-[16px] font-bold text-[#111111] mb-2">More</h2>
          <div className="bg-white rounded-[16px] shadow-[0_1px_6px_rgba(0,0,0,0.03)] divide-y divide-[#ECEEF1] overflow-hidden">
            <Row
              icon={<Globe className="w-5 h-5" />}
              label="Language setup"
              rightNote={state.currentUser.language === 'ny' ? 'Chichewa' : 'English'}
              onClick={() => togglePanel('language')}
            />
            {panel === 'language' && (
              <div className="p-4 bg-[#F3F4F6]/60 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`h-9 rounded-xl text-[12.5px] font-bold cursor-pointer ${
                    state.currentUser.language === 'en'
                      ? 'bg-[#28A322] text-white'
                      : 'bg-white border border-[#E5E7EB]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('ny')}
                  className={`h-9 rounded-xl text-[12.5px] font-bold cursor-pointer ${
                    state.currentUser.language === 'ny'
                      ? 'bg-[#28A322] text-white'
                      : 'bg-white border border-[#E5E7EB]'
                  }`}
                >
                  Chichewa
                </button>
              </div>
            )}

            <Row
              icon={<Share2 className="w-5 h-5" />}
              label="Share app"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                showToast('App link copied');
              }}
            />

            <Row
              icon={<Info className="w-5 h-5" />}
              label="About the app"
              onClick={() => togglePanel('about')}
            />
            {panel === 'about' && (
              <div className="p-4 bg-[#F3F4F6]/60 text-[12px] text-[#6B7280]">
                MobiWallet Malawi is an independent mobile money & telecom interface in
                Malawian Kwacha (MWK) for +265 lines.
              </div>
            )}

            <Row
              icon={<FileText className="w-5 h-5" />}
              label="Terms and conditions"
              onClick={() => togglePanel('terms')}
            />
            {panel === 'terms' && (
              <div className="p-4 bg-[#F3F4F6]/60 text-[12px] text-[#6B7280]">
                DEMO Terms: All balances, vouchers, and transactions operate in a simulated demo
                sandbox until authorised production integrations are connected.
              </div>
            )}

            <Row
              icon={<Shield className="w-5 h-5" />}
              label="Privacy policy"
              onClick={() => togglePanel('privacy')}
            />
            {panel === 'privacy' && (
              <div className="p-4 bg-[#F3F4F6]/60 text-[12px] text-[#6B7280]">
                PINs are stored exclusively as salted SHA-256 hashes. No plaintext PINs or OTPs
                are persisted.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
