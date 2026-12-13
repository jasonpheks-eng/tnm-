import React, { useEffect, useState } from 'react';
import { Check, Cloud, Lock, ShieldCheck } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PinModal } from './components/PinModal';
import { ReceiptModal } from './components/ReceiptModal';
import { TopHeader } from './components/TopHeader';
import { AppProvider, useApp } from './context/AppContext';
import { AccountsScreen } from './screens/AccountsScreen';
import { AdminDashboardScreen } from './screens/AdminDashboardScreen';
import {
  BundleSharingScreen,
  BuyAirtimeScreen,
  BuyBundleScreen,
  PasavuteScreen,
  YangaScreen,
} from './screens/BundlesAndAirtimeScreens';
import { CashOutScreen } from './screens/CashOutScreen';
import {
  AllBundlesScreen,
  HistoryScreen,
  LendingScreen,
  MonthlyUsageScreen,
  SavingsScreen,
} from './screens/HistorySavingsLendingScreens';
import { HomeScreen } from './screens/HomeScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { PaymentsScreen } from './screens/PaymentsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ScanPayScreen } from './screens/ScanPayScreen';
import { SendMoneyScreen } from './screens/SendMoneyScreen';
import { ServiceDetailScreen } from './screens/ServiceDetailScreen';
import { ServicesScreen } from './screens/ServicesScreen';
import { WalletScreen } from './screens/WalletScreen';

const MobiWalletApp: React.FC = () => {
  const {
    state,
    activeTab,
    route,
    toastMessage,
    signInWithGoogle,
    continueDemoOffline,
    syncingFirebase,
  } = useApp();

  const [showSplash, setShowSplash] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, []);

  const handleGoogleSignIn = async () => {
    setLoginError('');
    setSigningIn(true);
    const res = await signInWithGoogle();
    setSigningIn(false);
    if (!res.ok) setLoginError(res.error || 'Google sign-in failed.');
  };

  const renderMobileContent = () => {
    if (showSplash) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center bg-black relative select-none overflow-hidden">
          <img
            src="/assets/aistudio/image_7b215ae9.png"
            alt="TNM Smart App Splash"
            className="w-full h-full object-cover"
          />
        </div>
      );
    }

    if (state.loggedOut) {
      return (
        <div className="flex-1 flex flex-col bg-[#2BA823] text-white justify-between p-6">
          <div className="pt-8 space-y-2.5">
            <div className="w-14 h-14 rounded-2xl bg-white text-[#2BA823] font-extrabold text-[22px] flex items-center justify-center shadow-sm">
              MW
            </div>
            <div className="flex items-center gap-2 pt-2">
              <h1 className="font-display text-[22px] font-bold">MobiWallet Malawi</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F4B740] text-[#111111]">
                DEMO
              </span>
            </div>
            <p className="text-[13.5px] text-white/90">
              Sign in with Google to sync your MWK mobile money wallet and +265 telecom services.
            </p>
          </div>

          <div className="bg-white text-[#111111] rounded-3xl p-5 shadow-lg space-y-3">
            {loginError && (
              <p className="text-[12px] font-semibold text-[#FF3B30] bg-[#FF3B30]/10 rounded-xl px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn || syncingFirebase}
              className="w-full h-12 rounded-2xl bg-[#28A322] hover:bg-[#1E7E17] disabled:opacity-60 text-white text-[14.5px] font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Cloud className="w-4 h-4" />
              {signingIn || syncingFirebase ? 'Connecting Firebase...' : 'Sign in with Google'}
            </button>

            <button
              type="button"
              onClick={continueDemoOffline}
              className="w-full h-11 rounded-2xl bg-[#F2F3F6] hover:bg-[#E2F4E0] text-[#111111] text-[13.5px] font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#1E7E17]" />
              Continue in Offline Demo
            </button>

            <p className="text-[11px] text-[#777777] text-center flex items-center justify-center gap-1 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#28A322]" />
              DEMO environment · No real funds or telco actions
            </p>
          </div>
        </div>
      );
    }

    if (route.name === 'tabs') {
      return (
        <>
          <TopHeader />
          {activeTab === 'home' && <HomeScreen />}
          {activeTab === 'wallet' && <WalletScreen />}
          {activeTab === 'services' && <ServicesScreen />}
          <BottomNav />
        </>
      );
    }

    switch (route.name) {
      case 'buy-bundle':
        return <BuyBundleScreen initialCategory={route.initialCategory} />;
      case 'buy-airtime':
        return <BuyAirtimeScreen targetMode={route.targetMode} />;
      case 'send-money':
        return <SendMoneyScreen initialProvider={route.initialProvider} />;
      case 'cash-out':
        return <CashOutScreen />;
      case 'scan-pay':
        return <ScanPayScreen />;
      case 'payments':
        return <PaymentsScreen initialCategory={route.initialCategory} />;
      case 'history':
        return <HistoryScreen />;
      case 'savings':
        return <SavingsScreen />;
      case 'lending':
        return <LendingScreen />;
      case 'bundle-sharing':
        return <BundleSharingScreen />;
      case 'yanga':
        return <YangaScreen />;
      case 'pasavute':
        return <PasavuteScreen />;
      case 'accounts':
        return <AccountsScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'monthly-usage':
        return <MonthlyUsageScreen />;
      case 'all-bundles':
        return <AllBundlesScreen />;
      case 'service-detail':
        return <ServiceDetailScreen serviceId={route.serviceId} />;
      case 'admin':
        return <AdminDashboardScreen />;
    }
  };

  return (
    <AppShell>
      {renderMobileContent()}

      {toastMessage && (
        <div
          role="status"
          className="absolute top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#111111] text-white text-[12px] font-semibold shadow-lg flex items-center gap-1.5 whitespace-nowrap"
        >
          <Check className="w-3.5 h-3.5 text-[#28A322]" />
          {toastMessage}
        </div>
      )}

      <PinModal />
      <ReceiptModal />
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MobiWalletApp />
      </AppProvider>
    </ErrorBoundary>
  );
}
