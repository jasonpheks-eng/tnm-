import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { INITIAL_APP_STATE } from '../data/seedData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  hydrateOrInitializeUser,
  persistAppSettingsAdmin,
  persistAuditLogCreate,
  persistBeneficiaryCreate,
  persistBeneficiaryDelete,
  persistBundleCatalogueAdmin,
  persistBundleShareCreate,
  persistIncidentCreate,
  persistIncidentStatusAdmin,
  persistLoanCreate,
  persistLoanOfferAdmin,
  persistLoanUpdate,
  persistNotificationCreate,
  persistNotificationRead,
  persistPasavuteCreate,
  persistPasavuteRepaid,
  persistPaymentProviderAdmin,
  persistPromotionAdmin,
  persistSavingsGoalAmount,
  persistSavingsGoalCreate,
  persistSavingsTxCreate,
  persistSimAccountCreate,
  persistSimAccountUpdate,
  persistStandingOrderCreate,
  persistStandingOrderToggle,
  persistTransactionCreate,
  persistTransactionReverse,
  persistUserFields,
  sanitizeId,
} from '../lib/firestoreSync';
import {
  ActiveBundle,
  AppSettings,
  AppState,
  AppWorkspaceMode,
  AuditLogEntry,
  BundleOffer,
  IphoneSmsBanner,
  LoanOffer,
  NotificationItem,
  NotificationType,
  PasavuteAdvanceRecord,
  PaymentProvider,
  PrimaryTab,
  PromotionItem,
  SavedBeneficiary,
  ScheduledStandingOrder,
  ScreenRoute,
  SimAccount,
  TransactionCategory,
  TransactionRecord,
  YangaOffer,
} from '../types';
import {
  computeCashoutFee,
  computeTransferFee,
  formatKwacha,
  generateCashoutToken,
  generateEscomToken,
  generateTxRef,
} from '../utils/format';
import {
  checkClientRateLimit,
  formatLocalPhoneCompact,
  generateIdempotencyKey,
  generateSalt,
  hashPin,
  isValidMalawiPhone,
  normalizeMalawiPhone,
} from '../utils/security';
import {
  dispatchServerSms,
  fetchSmsGatewayStatus,
} from '../services/smsClient';

const STORAGE_KEY = 'mobiwallet_malawi_state_v3';

interface PinRequest {
  title?: string;
  subtitle?: string;
  isFirstSetup: boolean;
  resolve: (verified: boolean) => void;
}

interface ActionResult {
  ok: boolean;
  error?: string;
  transaction?: TransactionRecord;
}

interface AppContextValue {
  state: AppState;
  activeAccount: SimAccount;
  activeTab: PrimaryTab;
  setActiveTab: (tab: PrimaryTab) => void;
  workspaceMode: AppWorkspaceMode;
  setWorkspaceMode: (mode: AppWorkspaceMode) => void;
  route: ScreenRoute;
  navigate: (next: ScreenRoute) => void;
  goBack: () => void;
  pinRequest: PinRequest | null;
  submitPinModal: (pin: string) => Promise<{ valid: boolean; error?: string }>;
  cancelPinModal: () => void;
  requestPin: (options?: { title?: string; subtitle?: string }) => Promise<boolean>;
  receiptTx: TransactionRecord | null;
  setReceiptTx: (tx: TransactionRecord | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  toggleWalletVisibility: () => Promise<void>;
  switchAccount: (accountId: string) => void;
  addAssociatedAccount: (payload: {
    alias: string;
    phoneNumber: string;
    deviceType: 'phone' | 'mifi' | 'router';
    category: 'my' | 'added' | 'managed';
  }) => ActionResult;
  buyBundle: (offer: BundleOffer, targetPhone: string, paymentMethod: 'wallet' | 'airtime') => ActionResult;
  buyYangaOffer: (offer: YangaOffer, targetPhone: string) => ActionResult;
  buyAirtime: (amount: number, targetPhone: string, paymentMethod: 'wallet' | 'bank_demo') => ActionResult;
  shareBundle: (bundleId: string, recipientPhone: string, shareAmount: number) => ActionResult;
  addBeneficiary: (payload: {
    name: string;
    phoneNumber: string;
    channel: string;
    forBundleSharing?: boolean;
  }) => ActionResult;
  removeBeneficiary: (id: string) => void;
  sendMoney: (payload: {
    channel: string;
    recipientPhone: string;
    recipientName: string;
    amount: number;
    description?: string;
    sendWithCashoutFees?: boolean;
  }) => ActionResult;
  cashOut: (payload: { agentCode: string; agentName: string; amount: number }) => ActionResult;
  scanPay: (payload: { merchantCode: string; merchantName: string; amount: number; note?: string }) => ActionResult;
  payProvider: (payload: { provider: PaymentProvider; reference: string; amount: number }) => ActionResult;
  createSavingsGoal: (payload: { name: string; targetAmount: number; targetDate: string }) => ActionResult;
  depositSavingsGoal: (goalId: string, amount: number) => ActionResult;
  withdrawSavingsGoal: (goalId: string, amount: number) => ActionResult;
  applyForLoan: (offer: LoanOffer, amount: number) => ActionResult;
  repayLoan: (loanId: string, amount: number) => ActionResult;
  requestPasavuteAdvance: (kind: 'Airtime' | 'Data', amountValue: number, label: string) => ActionResult;
  repayPasavuteAdvance: (advanceId: string) => ActionResult;
  submitSelfReversal: (txId: string, reason: string) => ActionResult;
  addStandingOrder: (order: Omit<ScheduledStandingOrder, 'id'>) => void;
  toggleStandingOrder: (id: string) => void;
  changeDemoPin: (currentPin: string, newPin: string) => Promise<{ ok: boolean; error?: string }>;
  resetDemoPinDirect: (newPin: string) => Promise<void>;
  toggleBiometric: () => void;
  setLanguage: (lang: 'en' | 'ny') => void;
  updateProfile: (payload: {
    fullName: string;
    email: string;
    notificationPrefs: AppState['currentUser']['notificationPrefs'];
  }) => void;
  updateActiveIdentity: (payload: {
    initials: string;
    fullName: string;
    phoneNumber: string;
    walletBalance?: number;
  }) => ActionResult;
  revokeSession: (sessionId: string) => void;
  submitIncidentReport: (subject: string, details: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setLoggedOut: (val: boolean) => void;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  continueDemoOffline: () => void;
  signOutSession: () => Promise<void>;
  firebaseUser: User | null;
  authReady: boolean;
  syncingFirebase: boolean;
  isFirebaseAdmin: boolean;
  adminUpsertBundle: (bundle: BundleOffer) => void;
  adminToggleBundleActive: (bundleId: string) => void;
  adminUpsertPromotion: (promo: PromotionItem) => void;
  adminUpsertProvider: (provider: PaymentProvider) => void;
  adminUpsertLoanOffer: (offer: LoanOffer) => void;
  adminPublishNotification: (type: NotificationType, title: string, body: string) => void;
  adminResolveIncident: (incidentId: string) => void;
  adminUpdateSettings: (patch: Partial<AppSettings>) => void;
  adminSwitchRole: (role: 'user' | 'admin') => void;
  resetDemoData: () => void;
  smsGatewayConfigured: boolean;
  smsBanner: IphoneSmsBanner | null;
  dismissSmsBanner: () => void;
  iphoneMessagesOpen: boolean;
  setIphoneMessagesOpen: (open: boolean) => void;
  openIphoneMessages: () => void;
  t: (en: string, ny: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.accounts) || parsed.accounts.length === 0) {
      return INITIAL_APP_STATE;
    }
    return {
      ...INITIAL_APP_STATE,
      ...parsed,
      walletUnlocked: false,
    };
  } catch {
    return INITIAL_APP_STATE;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadState);
  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [workspaceMode, setWorkspaceMode] = useState<AppWorkspaceMode>('mobile');
  const [routeStack, setRouteStack] = useState<ScreenRoute[]>([{ name: 'tabs' }]);
  const [pinRequest, setPinRequest] = useState<PinRequest | null>(null);
  const [receiptTx, setReceiptTx] = useState<TransactionRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [smsBanner, setSmsBanner] = useState<IphoneSmsBanner | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const [iphoneMessagesOpen, setIphoneMessagesOpen] = useState(false);
  const recentIdempotencyKeys = useRef<Set<string>>(new Set());

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hydratedUid, setHydratedUid] = useState<string | null>(null);
  const [syncingFirebase, setSyncingFirebase] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [smsGatewayConfigured, setSmsGatewayConfigured] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    let active = true;
    fetchSmsGatewayStatus().then((status) => {
      if (active) setSmsGatewayConfigured(status.configured);
    });
    return () => {
      active = false;
    };
  }, []);

  const runPersist = useCallback(
    (task: (uid: string) => Promise<void>) => {
      if (!authReady || !firebaseUser?.uid) return;
      const uid = sanitizeId(firebaseUser.uid);
      task(uid).catch((err) => {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      });
    },
    [authReady, firebaseUser?.uid]
  );

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setIsFirebaseAdmin(false);
        setHydratedUid(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Hydrate or initialize user profile in Firestore when signed in
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid || !firebaseUser) return;

    let cancelled = false;
    setSyncingFirebase(true);

    hydrateOrInitializeUser(firebaseUser)
      .then((res) => {
        if (cancelled) return;
        setIsFirebaseAdmin(res.isAdmin);
        setState((prev) => ({
          ...prev,
          ...res.statePatch,
        }));
        setHydratedUid(sanitizeId(uid));
      })
      .catch((err) => {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      })
      .finally(() => {
        if (!cancelled) setSyncingFirebase(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser]);

  // Live Firestore listeners (strictly gated on authReady + hydratedUid + bounded)
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !hydratedUid) return;
    const uid = sanitizeId(firebaseUser.uid);
    if (uid !== hydratedUid) return;

    const userDocRef = doc(db, 'users', uid);
    const unsubUser = onSnapshot(
      userDocRef,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        setState((prev) => ({
          ...prev,
          walletBalance: typeof data.walletBalance === 'number' ? data.walletBalance : prev.walletBalance,
          activeAccountId: typeof data.activeAccountId === 'string' ? data.activeAccountId : prev.activeAccountId,
          pasavuteEligibleLimit:
            typeof data.pasavuteEligibleLimit === 'number'
              ? data.pasavuteEligibleLimit
              : prev.pasavuteEligibleLimit,
          currentUser: {
            ...prev.currentUser,
            fullName: typeof data.fullName === 'string' ? data.fullName : prev.currentUser.fullName,
            email: typeof data.email === 'string' ? data.email : prev.currentUser.email,
            pinHash: typeof data.pinHash === 'string' ? data.pinHash : prev.currentUser.pinHash,
            pinSalt: typeof data.pinSalt === 'string' ? data.pinSalt : prev.currentUser.pinSalt,
            biometricEnabled:
              typeof data.biometricEnabled === 'boolean'
                ? data.biometricEnabled
                : prev.currentUser.biometricEnabled,
            language: data.language === 'ny' ? 'ny' : 'en',
          },
        }));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, `users/${uid}`);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const notifsQuery = query(
      collection(db, 'users', uid, 'notifications'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const unsubNotifs = onSnapshot(
      notifsQuery,
      (snap) => {
        const items: NotificationItem[] = snap.docs
          .map((d) => {
            const raw = d.data() as NotificationItem & { ctaRouteName?: string };
            return {
              id: raw.id,
              type: raw.type,
              dateGroup: raw.dateGroup,
              title: raw.title,
              preview: raw.preview,
              fullBody: raw.fullBody,
              timestamp: raw.timestamp,
              unread: raw.unread,
              ctaLabel: raw.ctaLabel,
              ctaRoute: raw.ctaRouteName ? ({ name: raw.ctaRouteName } as ScreenRoute) : undefined,
            };
          })
          .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
        if (items.length > 0) {
          setState((prev) => ({ ...prev, notifications: items }));
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, `users/${uid}/notifications`);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return () => {
      unsubUser();
      unsubNotifs();
    };
  }, [authReady, firebaseUser?.uid, hydratedUid]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const route = routeStack[routeStack.length - 1];

  const navigate = useCallback((next: ScreenRoute) => {
    if (next.name === 'tabs') {
      setRouteStack([{ name: 'tabs' }]);
      return;
    }
    setRouteStack((prev) => [...prev, next]);
  }, []);

  const goBack = useCallback(() => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ name: 'tabs' }]));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const dismissSmsBanner = useCallback(() => {
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    setSmsBanner(null);
  }, []);

  const showSmsBanner = useCallback((banner: IphoneSmsBanner) => {
    setSmsBanner(banner);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setSmsBanner(null), 10000);
  }, []);

  const openIphoneMessages = useCallback(() => {
    dismissSmsBanner();
    setIphoneMessagesOpen(true);
  }, [dismissSmsBanner]);

  const activeAccount = useMemo(
    () => state.accounts.find((a) => a.id === state.activeAccountId) || state.accounts[0],
    [state.accounts, state.activeAccountId]
  );

  const createAuditEntry = (prev: AppState, action: string, resource: string, details: string): AuditLogEntry => ({
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    actorName: prev.currentUser.fullName,
    actorRole: prev.currentUser.role,
    action,
    resource,
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    details,
  });

  const createNotificationEntry = (
    type: NotificationType,
    title: string,
    preview: string,
    fullBody: string,
    ctaRoute?: ScreenRoute,
    ctaLabel?: string
  ): NotificationItem => ({
    id: `nt-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    type,
    dateGroup: 'Today',
    title,
    preview,
    fullBody,
    timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
    unread: true,
    ctaRoute,
    ctaLabel,
  });

  const requestPin = useCallback(
    (options?: { title?: string; subtitle?: string }) => {
      return new Promise<boolean>((resolve) => {
        setPinRequest({
          title: options?.title || 'Demo PIN Verification',
          subtitle: options?.subtitle || 'Enter your 4-digit Demo PIN',
          isFirstSetup: !state.currentUser.pinHash,
          resolve,
        });
      });
    },
    [state.currentUser.pinHash]
  );

  const submitPinModal = useCallback(
    async (pin: string) => {
      if (!pinRequest) return { valid: false };
      if (!/^\d{4}$/.test(pin)) return { valid: false, error: 'PIN must be 4 digits.' };

      if (!checkClientRateLimit('pin_attempt', 8, 60_000)) {
        return { valid: false, error: 'Too many attempts. Please wait a moment.' };
      }

      if (pinRequest.isFirstSetup) {
        const salt = generateSalt();
        const hashed = await hashPin(pin, salt);
        const audit = createAuditEntry(state, 'DEMO_PIN_CREATED', 'profiles/security', 'Salted Demo PIN configured');
        setState((prev) => ({
          ...prev,
          currentUser: { ...prev.currentUser, pinHash: hashed, pinSalt: salt },
          auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        }));
        runPersist(async (uid) => {
          await persistUserFields(uid, { pinHash: hashed, pinSalt: salt });
          await persistAuditLogCreate(uid, audit);
        });
        const resolver = pinRequest.resolve;
        setPinRequest(null);
        resolver(true);
        showToast('Demo PIN saved securely');
        return { valid: true };
      }

      const candidateHash = await hashPin(pin, state.currentUser.pinSalt);
      if (candidateHash === state.currentUser.pinHash) {
        const resolver = pinRequest.resolve;
        setPinRequest(null);
        resolver(true);
        return { valid: true };
      }
      return { valid: false, error: 'Incorrect Demo PIN. Try again or reset in Profile.' };
    },
    [pinRequest, runPersist, showToast, state]
  );

  const cancelPinModal = useCallback(() => {
    if (!pinRequest) return;
    const resolver = pinRequest.resolve;
    setPinRequest(null);
    resolver(false);
  }, [pinRequest]);

  const toggleWalletVisibility = useCallback(async () => {
    if (state.walletUnlocked) {
      setState((prev) => ({ ...prev, walletUnlocked: false }));
      return;
    }
    const ok = await requestPin({
      title: !state.currentUser.pinHash ? 'Create Demo PIN' : 'Unlock Demo Balance',
      subtitle: !state.currentUser.pinHash
        ? 'Choose a 4-digit PIN for this demo session'
        : 'Enter your 4-digit Demo PIN to show balance',
    });
    if (ok) setState((prev) => ({ ...prev, walletUnlocked: true }));
  }, [requestPin, state.currentUser.pinHash, state.walletUnlocked]);

  const switchAccount = useCallback(
    (accountId: string) => {
      const audit = createAuditEntry(state, 'ACCOUNT_SWITCHED', `accounts/${accountId}`, 'Switched active number/device');
      setState((prev) => ({
        ...prev,
        activeAccountId: accountId,
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));
      runPersist(async (uid) => {
        await persistUserFields(uid, { activeAccountId: sanitizeId(accountId) });
        await persistAuditLogCreate(uid, audit);
      });
      setRouteStack([{ name: 'tabs' }]);
      showToast('Active account switched');
    },
    [runPersist, showToast, state]
  );

  const addAssociatedAccount = useCallback(
    (payload: {
      alias: string;
      phoneNumber: string;
      deviceType: 'phone' | 'mifi' | 'router';
      category: 'my' | 'added' | 'managed';
    }): ActionResult => {
      const normalized = normalizeMalawiPhone(payload.phoneNumber);
      if (!/^\+265\d{9}$/.test(normalized)) {
        return { ok: false, error: 'Enter a valid +265 Malawi number (e.g. +265 888 123 456).' };
      }
      if (state.accounts.some((a) => a.phoneNumber === normalized)) {
        return { ok: false, error: 'This +265 number is already linked.' };
      }
      const initials =
        payload.alias
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase() || 'MW';
      const newAcc: SimAccount = {
        id: `acc-${Date.now()}`,
        alias: payload.alias.trim() || normalized,
        holderName: payload.alias.trim() || normalized,
        initials,
        phoneNumber: normalized,
        deviceType: payload.deviceType,
        category: payload.category,
        accountType:
          payload.deviceType === 'mifi'
            ? '4G MiFi Device'
            : payload.deviceType === 'router'
              ? 'LTE Home Router'
              : 'Prepaid Mobile',
        airtime: 500,
        rewardPoints: 5,
        activeBundles: [],
        usageHistory: [
          {
            month: 'June 2026',
            generalDataGb: 2.1,
            socialDataGb: 0.6,
            voiceMinutes: payload.deviceType === 'phone' ? 12 : 0,
            smsCount: payload.deviceType === 'phone' ? 3 : 0,
            dailySeries: [
              { day: 'W1', generalGb: 0.5, socialGb: 0.1, voiceMin: 3, sms: 1 },
              { day: 'W2', generalGb: 0.6, socialGb: 0.2, voiceMin: 4, sms: 1 },
              { day: 'W3', generalGb: 0.5, socialGb: 0.2, voiceMin: 3, sms: 1 },
              { day: 'W4', generalGb: 0.5, socialGb: 0.1, voiceMin: 2, sms: 0 },
            ],
          },
        ],
      };

      const notif = createNotificationEntry(
        'account_update',
        `Linked ${newAcc.alias}`,
        `${newAcc.phoneNumber} (${newAcc.accountType}) added to your profile.`,
        `New associated account ${newAcc.alias} (${newAcc.phoneNumber}) has been linked.`
      );
      const audit = createAuditEntry(state, 'ASSOCIATED_NUMBER_ADDED', `accounts/${newAcc.id}`, `Linked ${normalized}`);

      setState((prev) => ({
        ...prev,
        accounts: [...prev.accounts, newAcc],
        activeAccountId: newAcc.id,
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistSimAccountCreate(uid, newAcc);
        await persistUserFields(uid, { activeAccountId: newAcc.id });
        await persistNotificationCreate(uid, notif);
        await persistAuditLogCreate(uid, audit);
      });

      showToast(`${newAcc.alias} linked & active`);
      return { ok: true };
    },
    [runPersist, showToast, state]
  );

  const createTx = (
    category: TransactionCategory,
    categoryLabel: string,
    title: string,
    subtitle: string,
    amount: number,
    fee: number,
    direction: 'debit' | 'credit',
    recipient?: string,
    token?: string
  ): TransactionRecord => {
    const idempotencyKey = generateIdempotencyKey();
    recentIdempotencyKeys.current.add(idempotencyKey);
    const now = new Date();
    return {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      idempotencyKey,
      ref: generateTxRef('MW'),
      category,
      categoryLabel,
      title,
      subtitle,
      amount,
      fee,
      direction,
      timestamp: now.toISOString().slice(0, 16).replace('T', ' '),
      dateIso: now.toISOString().slice(0, 10),
      recipient,
      token,
      status: 'Successful',
      isDemo: true,
    };
  };

  const buyBundle = useCallback(
    (offer: BundleOffer, targetPhone: string, paymentMethod: 'wallet' | 'airtime'): ActionResult => {
      if (!checkClientRateLimit('tx_submit', 10, 60_000)) {
        return { ok: false, error: 'Rate limit reached. Please wait a few seconds.' };
      }
      const normPhone = normalizeMalawiPhone(targetPhone);
      if (!/^\+265\d{9}$/.test(normPhone)) {
        return { ok: false, error: 'Invalid +265 phone number.' };
      }
      if (paymentMethod === 'wallet' && state.walletBalance < offer.price) {
        return { ok: false, error: 'Insufficient demo wallet balance.' };
      }
      if (paymentMethod === 'airtime' && activeAccount.airtime < offer.price) {
        return { ok: false, error: 'Insufficient airtime balance.' };
      }

      const tx = createTx(
        'bundle_purchase',
        'Bundle Purchase',
        offer.name,
        `DEMO Bundle · ${offer.allowanceText} · ${normPhone}`,
        offer.price,
        0,
        'debit',
        normPhone
      );

      const points = Math.max(1, Math.floor(offer.price / 500));
      const isSelf = normPhone === activeAccount.phoneNumber;
      const nextWalletBalance =
        paymentMethod === 'wallet' ? Number((state.walletBalance - offer.price).toFixed(2)) : state.walletBalance;

      const updatedAccount: SimAccount = {
        ...activeAccount,
        airtime:
          paymentMethod === 'airtime'
            ? Number((activeAccount.airtime - offer.price).toFixed(2))
            : activeAccount.airtime,
        rewardPoints: activeAccount.rewardPoints + points,
        activeBundles: isSelf
          ? [
              {
                id: `ab-${Date.now()}`,
                group: offer.group,
                name: offer.name,
                remainingText: `${offer.amountNumeric}${offer.unit}`,
                usedPercent: 0,
                expiresAtLabel: offer.validity,
                shareable: offer.group !== 'SMS',
                amountNumeric: offer.amountNumeric,
                unit: offer.unit,
              } as ActiveBundle,
              ...activeAccount.activeBundles,
            ]
          : activeAccount.activeBundles,
      };

      const notif = createNotificationEntry(
        'bundle_purchase',
        `Bundle Activated: ${offer.name}`,
        `${offer.allowanceText} activated for ${normPhone} (DEMO).`,
        `Confirmed (DEMO): ${offer.name} (${offer.allowanceText}, valid ${offer.validity}) activated on ${normPhone}. Ref: ${tx.ref}. Earned +${points} points.`,
        { name: 'history' },
        'View Receipt'
      );
      const audit = createAuditEntry(state, 'DEMO_BUNDLE_PURCHASE', `transactions/${tx.ref}`, `${offer.name} -> ${normPhone}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        accounts: prev.accounts.map((acc) => (acc.id === prev.activeAccountId ? updatedAccount : acc)),
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        if (paymentMethod === 'wallet') {
          await persistUserFields(uid, { walletBalance: nextWalletBalance });
        }
        await persistSimAccountUpdate(uid, updatedAccount);
        await persistNotificationCreate(uid, notif);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [activeAccount, runPersist, state]
  );

  const buyYangaOffer = useCallback(
    (offer: YangaOffer, targetPhone: string): ActionResult => {
      const normPhone = normalizeMalawiPhone(targetPhone);
      if (state.walletBalance < offer.offerPrice) {
        return { ok: false, error: 'Insufficient demo wallet balance.' };
      }

      const tx = createTx(
        'bundle_purchase',
        'Bundle Purchase',
        offer.name,
        `Yanga Dynamic Sample · ${offer.allowanceText} · ${normPhone}`,
        offer.offerPrice,
        0,
        'debit',
        normPhone
      );

      const nextWalletBalance = Number((state.walletBalance - offer.offerPrice).toFixed(2));
      const notif = createNotificationEntry(
        'bundle_purchase',
        `Yanga Offer Activated`,
        `${offer.name} (${offer.discountPercent}% off) activated on ${normPhone}.`,
        `Confirmed (DEMO): ${offer.name} (${offer.allowanceText}) activated for ${normPhone}. Ref: ${tx.ref}.`
      );
      const audit = createAuditEntry(state, 'DEMO_YANGA_PURCHASE', `transactions/${tx.ref}`, offer.name);

      const isSelf = normPhone === activeAccount.phoneNumber;
      const updatedAccount: SimAccount = isSelf
        ? {
            ...activeAccount,
            activeBundles: [
              {
                id: `ab-${Date.now()}`,
                group: 'DATA',
                name: offer.name,
                remainingText: offer.allowanceText.split('+')[0].trim(),
                usedPercent: 0,
                expiresAtLabel: offer.validity,
                shareable: false,
                amountNumeric: 3,
                unit: 'GB',
              },
              ...activeAccount.activeBundles,
            ],
          }
        : activeAccount;

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        accounts: prev.accounts.map((acc) => (acc.id === prev.activeAccountId ? updatedAccount : acc)),
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        if (isSelf) await persistSimAccountUpdate(uid, updatedAccount);
        await persistNotificationCreate(uid, notif);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [activeAccount, runPersist, state]
  );

  const buyAirtime = useCallback(
    (amount: number, targetPhone: string, paymentMethod: 'wallet' | 'bank_demo'): ActionResult => {
      const normPhone = normalizeMalawiPhone(targetPhone);
      if (!/^\+265\d{9}$/.test(normPhone)) {
        return { ok: false, error: 'Enter a valid +265 Malawi number.' };
      }
      if (amount < 50) return { ok: false, error: 'Minimum airtime purchase is K50.' };
      if (paymentMethod === 'wallet' && state.walletBalance < amount) {
        return { ok: false, error: 'Insufficient demo wallet balance.' };
      }

      const tx = createTx(
        'airtime_purchase',
        'Airtime Purchase',
        `Airtime Top-Up (${normPhone})`,
        paymentMethod === 'wallet' ? 'Paid via MobiWallet (DEMO)' : 'Paid via Linked Bank Card (DEMO)',
        amount,
        0,
        'debit',
        normPhone
      );

      const nextWalletBalance =
        paymentMethod === 'wallet' ? Number((state.walletBalance - amount).toFixed(2)) : state.walletBalance;
      const notif = createNotificationEntry(
        'bundle_purchase',
        `Airtime Recharged: K${amount.toLocaleString()}`,
        `Demo airtime top-up to ${normPhone} completed.`,
        `Airtime top-up of K${amount.toLocaleString()} for ${normPhone} completed in DEMO mode. Ref: ${tx.ref}.`
      );
      const audit = createAuditEntry(state, 'DEMO_AIRTIME_TOPUP', `transactions/${tx.ref}`, `K${amount} -> ${normPhone}`);
      const targetAcc = state.accounts.find((acc) => acc.phoneNumber === normPhone);
      const updatedTargetAcc = targetAcc
        ? { ...targetAcc, airtime: Number((targetAcc.airtime + amount).toFixed(2)) }
        : null;

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        accounts: prev.accounts.map((acc) =>
          acc.phoneNumber === normPhone && updatedTargetAcc ? updatedTargetAcc : acc
        ),
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        if (paymentMethod === 'wallet') {
          await persistUserFields(uid, { walletBalance: nextWalletBalance });
        }
        if (updatedTargetAcc) await persistSimAccountUpdate(uid, updatedTargetAcc);
        await persistNotificationCreate(uid, notif);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const shareBundle = useCallback(
    (bundleId: string, recipientPhone: string, shareAmount: number): ActionResult => {
      const normPhone = normalizeMalawiPhone(recipientPhone);
      if (!/^\+265\d{9}$/.test(normPhone)) return { ok: false, error: 'Invalid +265 recipient number.' };
      const bundle = activeAccount.activeBundles.find((b) => b.id === bundleId);
      if (!bundle) return { ok: false, error: 'Bundle not found.' };
      if (shareAmount <= 0 || shareAmount > bundle.amountNumeric) {
        return { ok: false, error: 'Share amount exceeds remaining bundle.' };
      }

      const ref = generateTxRef('BS');
      const tx = createTx(
        'bundle_purchase',
        'Bundle Purchase',
        `Shared ${shareAmount}${bundle.unit} (${bundle.name})`,
        `DEMO Bundle Share to ${normPhone}`,
        0,
        0,
        'debit',
        normPhone
      );

      const shareRec = {
        id: `bs-${Date.now()}`,
        bundleName: bundle.name,
        recipientPhone: normPhone,
        amountText: `${shareAmount}${bundle.unit}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        ref,
      };
      const audit = createAuditEntry(state, 'DEMO_BUNDLE_SHARE', `bundle_shares/${ref}`, `${shareAmount}${bundle.unit} -> ${normPhone}`);

      const updatedAcc: SimAccount = {
        ...activeAccount,
        activeBundles: activeAccount.activeBundles
          .map((b) => {
            if (b.id !== bundleId) return b;
            const rem = Number((b.amountNumeric - shareAmount).toFixed(2));
            if (rem <= 0) return null;
            return {
              ...b,
              amountNumeric: rem,
              remainingText: b.unit === 'MIN' ? `${rem} min` : `${rem}${b.unit}`,
              usedPercent: Math.min(
                99,
                Math.round(b.usedPercent + (shareAmount / b.amountNumeric) * (100 - b.usedPercent))
              ),
            };
          })
          .filter(Boolean) as ActiveBundle[],
      };

      setState((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        bundleShareHistory: [shareRec, ...prev.bundleShareHistory],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        accounts: prev.accounts.map((acc) => (acc.id === prev.activeAccountId ? updatedAcc : acc)),
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistBundleShareCreate(uid, shareRec);
        await persistSimAccountUpdate(uid, updatedAcc);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [activeAccount, runPersist, state]
  );

  const addBeneficiary = useCallback(
    (payload: { name: string; phoneNumber: string; channel: string; forBundleSharing?: boolean }): ActionResult => {
      const normPhone = normalizeMalawiPhone(payload.phoneNumber);
      if (!/^\+265\d{9}$/.test(normPhone)) return { ok: false, error: 'Enter a valid +265 Malawi number.' };
      if (!payload.name.trim()) return { ok: false, error: 'Enter beneficiary name.' };

      const shareCount = state.beneficiaries.filter((b) => b.forBundleSharing).length;
      if (payload.forBundleSharing && shareCount >= state.settings.maxBundleBeneficiaries) {
        return {
          ok: false,
          error: `Maximum of ${state.settings.maxBundleBeneficiaries} bundle-sharing beneficiaries reached.`,
        };
      }

      const item: SavedBeneficiary = {
        id: `ben-${Date.now()}`,
        name: payload.name.trim(),
        phoneNumber: normPhone,
        channel: payload.channel || 'MobiWallet',
        forBundleSharing: Boolean(payload.forBundleSharing),
      };
      const audit = createAuditEntry(state, 'BENEFICIARY_ADDED', `beneficiaries/${item.id}`, `${item.name} (${normPhone})`);

      setState((prev) => ({
        ...prev,
        beneficiaries: [item, ...prev.beneficiaries],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistBeneficiaryCreate(uid, item);
        await persistAuditLogCreate(uid, audit);
      });

      showToast('Beneficiary saved');
      return { ok: true };
    },
    [runPersist, showToast, state]
  );

  const removeBeneficiary = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        beneficiaries: prev.beneficiaries.filter((b) => b.id !== id),
      }));
      runPersist(async (uid) => {
        await persistBeneficiaryDelete(uid, id);
      });
      showToast('Beneficiary removed');
    },
    [runPersist, showToast]
  );

  const sendMoney = useCallback(
    (payload: {
      channel: string;
      recipientPhone: string;
      recipientName: string;
      amount: number;
      description?: string;
      sendWithCashoutFees?: boolean;
    }): ActionResult => {
      const normPhone = normalizeMalawiPhone(payload.recipientPhone);
      const baseFee = computeTransferFee(payload.amount, payload.channel);
      const fee = payload.sendWithCashoutFees ? baseFee + computeCashoutFee(payload.amount) : baseFee;
      const total = payload.amount + fee;
      if (payload.amount < 100) return { ok: false, error: 'Minimum transfer amount is K100.' };
      if (state.walletBalance < total) {
        return { ok: false, error: `Insufficient balance. Total with fee is ${formatKwacha(total)}.` };
      }

      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let randCode = '';
      for (let i = 0; i < 8; i++) {
        randCode += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const mpambaRef = `DLD${randCode}`;

      const rawTx = createTx(
        'money_sent',
        'Money Sent',
        `Sent to ${payload.recipientName || formatLocalPhoneCompact(normPhone)}`,
        `${payload.channel} · ${normPhone}${payload.description ? ` · ${payload.description}` : ''}`,
        payload.amount,
        fee,
        'debit',
        normPhone
      );

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const smsDateStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      const nextWalletBalance = Number((state.walletBalance - total).toFixed(2));
      const amountMwk = payload.amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const feeMwk = fee.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const vatMwk = (fee * 0.175).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const balMwk = nextWalletBalance.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

      const senderLocal = formatLocalPhoneCompact(activeAccount.phoneNumber);
      const destLocal = formatLocalPhoneCompact(normPhone);
      const destDigits = normPhone.replace(/^\+/, '');
      const senderNameUpper = (activeAccount.holderName || state.currentUser.fullName).toUpperCase();
      const destNameUpper = (payload.recipientName || destLocal).toUpperCase();

      const isBankTransfer = payload.channel.toLowerCase().includes('bank');
      const senderSmsBody = isBankTransfer
        ? [
            `Successfully transferred`,
            `${amountMwk}MWK`,
            `to acc#: ${destDigits}`,
            `on ${smsDateStr}`,
            `Fee: ${feeMwk}MWK.`,
            `VAT: MWK${vatMwk}`,
            `Ref: ${mpambaRef}.`,
            `Bal: ${balMwk}MWK`,
          ].join('\n')
        : [
            `Sent ${amountMwk}MWK`,
            `to ${destDigits}`,
            `on ${smsDateStr}.`,
            `Fee:${feeMwk}MWK.`,
            `VAT: MWK${vatMwk}`,
            `Ref: ${mpambaRef}`,
            `Bal: ${balMwk}MWK`,
          ].join('\n');

      const receiverSmsBody = [
        `You have recieved`,
        `${amountMwk}MWK`,
        `from ${senderNameUpper}`,
        `on ${smsDateStr}.`,
        `Ref: ${mpambaRef}`,
        `Balance: ${amountMwk}MWK`,
      ].join('\n');

      const tx: TransactionRecord = {
        ...rawTx,
        ref: mpambaRef,
        sourceAccount: senderLocal,
        sourceName: senderNameUpper,
        destinationName: destNameUpper,
        descriptionText: payload.description?.trim() || 'Send Money',
        smsMessages: [
          {
            to: senderLocal,
            role: 'sender',
            body: senderSmsBody,
            timestamp: smsDateStr,
          },
          {
            to: destLocal,
            role: 'receiver',
            body: receiverSmsBody,
            timestamp: smsDateStr,
          },
        ],
      };

      const senderNotif = createNotificationEntry(
        'outgoing_money',
        `MPAMBA SMS to ${senderLocal}`,
        `Sent ${amountMwk}MWK to ${destDigits}. Fee:${feeMwk}MWK. Ref: ${mpambaRef}. Bal: ${balMwk}MWK`.slice(0, 235),
        senderSmsBody
      );

      const receiverNotif = createNotificationEntry(
        'incoming_money',
        `MPAMBA SMS to ${destLocal}`,
        `You have recieved ${amountMwk}MWK from ${senderNameUpper} on ${smsDateStr}. Ref: ${mpambaRef}`.slice(0, 235),
        receiverSmsBody
      );

      const audit = createAuditEntry(state, 'DEMO_MONEY_SENT', `transactions/${tx.ref}`, `K${payload.amount} -> ${normPhone}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        notifications: [senderNotif, receiverNotif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistNotificationCreate(uid, senderNotif);
        await persistNotificationCreate(uid, receiverNotif);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);

      const smsList = tx.smsMessages || [];
      showSmsBanner({
        id: `banner-${tx.ref}`,
        senderTitle: 'MPAMBA',
        preview: senderSmsBody,
        timeLabel: 'now',
        txRef: tx.ref,
      });

      if (smsGatewayConfigured && smsList.length > 0) {
        dispatchServerSms(smsList).catch(() => {});
      }

      return { ok: true, transaction: tx };
    },
    [activeAccount.holderName, activeAccount.phoneNumber, runPersist, showSmsBanner, smsGatewayConfigured, state]
  );

  const cashOut = useCallback(
    (payload: { agentCode: string; agentName: string; amount: number }): ActionResult => {
      const fee = computeCashoutFee(payload.amount);
      const total = payload.amount + fee;
      if (payload.amount < 500) return { ok: false, error: 'Minimum cash-out is K500.' };
      if (state.walletBalance < total) {
        return { ok: false, error: `Insufficient demo balance. Total with fee is K${total.toLocaleString()}.` };
      }

      const token = generateCashoutToken();
      const tx = createTx(
        'cash_withdrawal',
        'Cash Withdrawal',
        `Demo Cash Out · ${payload.agentName}`,
        `Agent #${payload.agentCode} (Simulated Demo Voucher)`,
        payload.amount,
        fee,
        'debit',
        payload.agentCode,
        token
      );

      const nextWalletBalance = Number((state.walletBalance - total).toFixed(2));
      const notif = createNotificationEntry(
        'outgoing_money',
        `Demo Cash Out: K${payload.amount.toLocaleString()}`,
        `Demo Agent #${payload.agentCode} · Code ${token}`,
        `Simulated withdrawal of K${payload.amount.toLocaleString()} at demo agent ${payload.agentName} (#${payload.agentCode}). No real cash withdrawal occurred. Demo voucher: ${token}.`
      );
      const audit = createAuditEntry(state, 'DEMO_CASHOUT', `transactions/${tx.ref}`, `Agent #${payload.agentCode} K${payload.amount}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistNotificationCreate(uid, notif);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const scanPay = useCallback(
    (payload: { merchantCode: string; merchantName: string; amount: number; note?: string }): ActionResult => {
      if (payload.amount < 50) return { ok: false, error: 'Minimum merchant payment is K50.' };
      if (state.walletBalance < payload.amount) return { ok: false, error: 'Insufficient demo wallet balance.' };

      const tx = createTx(
        'merchant_payment',
        'Merchant Payment',
        payload.merchantName,
        `Demo QR Till #${payload.merchantCode}${payload.note ? ` · ${payload.note}` : ''}`,
        payload.amount,
        0,
        'debit',
        payload.merchantCode
      );

      const nextWalletBalance = Number((state.walletBalance - payload.amount).toFixed(2));
      const notif = createNotificationEntry(
        'payment_receipt',
        `Demo Merchant Pay: ${payload.merchantName}`,
        `Simulated payment of K${payload.amount.toLocaleString()} completed.`,
        `Demo QR payment of K${payload.amount.toLocaleString()} to ${payload.merchantName} (#${payload.merchantCode}) completed. Ref: ${tx.ref}.`
      );
      const audit = createAuditEntry(state, 'DEMO_SCAN_PAY', `transactions/${tx.ref}`, `${payload.merchantName} K${payload.amount}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistNotificationCreate(uid, notif);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const payProvider = useCallback(
    (payload: { provider: PaymentProvider; reference: string; amount: number }): ActionResult => {
      if (payload.provider.integrationStatus === 'COMING_SOON') {
        return { ok: false, error: 'This provider is marked COMING SOON and awaits integration.' };
      }
      const total = payload.amount + payload.provider.fee;
      if (payload.amount < 200) return { ok: false, error: 'Minimum payment is K200.' };
      if (state.walletBalance < total) {
        return { ok: false, error: `Insufficient demo balance. Total with fee is K${total.toLocaleString()}.` };
      }

      const token = payload.provider.categoryId === 'electricity' ? generateEscomToken() : undefined;
      const tx = createTx(
        payload.provider.categoryId === 'merchant' ? 'merchant_payment' : 'bill_payment',
        payload.provider.categoryId === 'merchant' ? 'Merchant Payment' : 'Bill Payment',
        payload.provider.name,
        `Simulated Payment · Ref ${payload.reference}`,
        payload.amount,
        payload.provider.fee,
        'debit',
        payload.reference,
        token
      );

      const nextWalletBalance = Number((state.walletBalance - total).toFixed(2));
      const notif = createNotificationEntry(
        'payment_receipt',
        `Demo Bill Paid: ${payload.provider.name}`,
        token ? `Sample Token: ${token}` : `Account ${payload.reference} · K${payload.amount.toLocaleString()}`,
        `Simulated payment of K${payload.amount.toLocaleString()} to ${payload.provider.name} (${payload.reference}) completed. Ref: ${tx.ref}.${token ? ` Sample Token: ${token}` : ''}`
      );
      const audit = createAuditEntry(state, 'DEMO_BILL_PAYMENT', `transactions/${tx.ref}`, `${payload.provider.name} K${payload.amount}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistNotificationCreate(uid, notif);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const createSavingsGoal = useCallback(
    (payload: { name: string; targetAmount: number; targetDate: string }): ActionResult => {
      if (!payload.name.trim()) return { ok: false, error: 'Enter a savings goal name.' };
      if (payload.targetAmount < 1000) return { ok: false, error: 'Minimum target amount is K1,000.' };

      const newGoal = {
        id: `sg-${Date.now()}`,
        name: payload.name.trim(),
        targetAmount: payload.targetAmount,
        currentAmount: 0,
        targetDate: payload.targetDate || '2026-12-31',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const audit = createAuditEntry(state, 'SAVINGS_GOAL_CREATED', 'savings_goals', payload.name);

      setState((prev) => ({
        ...prev,
        savingsGoals: [newGoal, ...prev.savingsGoals],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistSavingsGoalCreate(uid, newGoal);
        await persistAuditLogCreate(uid, audit);
      });

      showToast('Savings goal created');
      return { ok: true };
    },
    [runPersist, showToast, state]
  );

  const depositSavingsGoal = useCallback(
    (goalId: string, amount: number): ActionResult => {
      if (amount < 500) return { ok: false, error: 'Minimum deposit is K500.' };
      if (state.walletBalance < amount) return { ok: false, error: 'Insufficient demo wallet balance.' };
      const goal = state.savingsGoals.find((g) => g.id === goalId);
      if (!goal) return { ok: false, error: 'Goal not found.' };

      const tx = createTx('savings', 'Savings', `Deposit to ${goal.name}`, 'MobiSave Goal (DEMO)', amount, 0, 'debit', goal.name);
      const nextWalletBalance = Number((state.walletBalance - amount).toFixed(2));
      const nextGoalAmount = Number((goal.currentAmount + amount).toFixed(2));
      const st = {
        id: `st-${Date.now()}`,
        goalId,
        goalName: goal.name,
        type: 'deposit' as const,
        amount,
        timestamp: tx.timestamp,
        ref: tx.ref,
      };
      const audit = createAuditEntry(state, 'DEMO_SAVINGS_DEPOSIT', `savings_goals/${goalId}`, `K${amount}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        savingsGoals: prev.savingsGoals.map((g) =>
          g.id === goalId ? { ...g, currentAmount: nextGoalAmount } : g
        ),
        savingsTransactions: [st, ...prev.savingsTransactions],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistSavingsGoalAmount(uid, goalId, nextGoalAmount);
        await persistSavingsTxCreate(uid, st);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const withdrawSavingsGoal = useCallback(
    (goalId: string, amount: number): ActionResult => {
      const goal = state.savingsGoals.find((g) => g.id === goalId);
      if (!goal) return { ok: false, error: 'Goal not found.' };
      if (amount <= 0 || amount > goal.currentAmount) return { ok: false, error: 'Exceeds saved goal amount.' };

      const tx = createTx('savings', 'Savings', `Withdraw from ${goal.name}`, 'Credited to Demo Main Wallet', amount, 0, 'credit', goal.name);
      const nextWalletBalance = Number((state.walletBalance + amount).toFixed(2));
      const nextGoalAmount = Number((goal.currentAmount - amount).toFixed(2));
      const st = {
        id: `st-${Date.now()}`,
        goalId,
        goalName: goal.name,
        type: 'withdrawal' as const,
        amount,
        timestamp: tx.timestamp,
        ref: tx.ref,
      };
      const audit = createAuditEntry(state, 'DEMO_SAVINGS_WITHDRAWAL', `savings_goals/${goalId}`, `K${amount}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        savingsGoals: prev.savingsGoals.map((g) =>
          g.id === goalId ? { ...g, currentAmount: nextGoalAmount } : g
        ),
        savingsTransactions: [st, ...prev.savingsTransactions],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistSavingsGoalAmount(uid, goalId, nextGoalAmount);
        await persistSavingsTxCreate(uid, st);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const applyForLoan = useCallback(
    (offer: LoanOffer, amount: number): ActionResult => {
      if (amount < offer.minAmount || amount > offer.maxAmount) {
        return {
          ok: false,
          error: `Amount must be between K${offer.minAmount.toLocaleString()} and K${offer.maxAmount.toLocaleString()}.`,
        };
      }

      const interest = Math.round((amount * offer.interestPercent) / 100);
      const interestAndFees = interest + offer.processingFee;
      const totalRepayment = amount + interestAndFees;
      const due = new Date(Date.now() + offer.termDays * 86400_000).toISOString().slice(0, 10);
      const midDue = new Date(Date.now() + Math.floor(offer.termDays / 2) * 86400_000).toISOString().slice(0, 10);

      const tx = createTx(
        'loan',
        'Loan',
        `${offer.name} Disbursed`,
        `Simulated Demo Loan · Due ${due}`,
        amount,
        interestAndFees,
        'credit',
        'MobiWallet Demo Credit'
      );

      const nextWalletBalance = Number((state.walletBalance + amount).toFixed(2));
      const newLoan = {
        id: `la-${Date.now()}`,
        offerName: offer.name,
        principal: amount,
        interestAndFees,
        totalRepayment,
        outstanding: totalRepayment,
        termDays: offer.termDays,
        dueDate: due,
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'Active' as const,
        schedule: [
          { installment: 1, dueDate: midDue, amount: Math.ceil(totalRepayment / 2), paid: false },
          { installment: 2, dueDate: due, amount: Math.floor(totalRepayment / 2), paid: false },
        ],
      };
      const audit = createAuditEntry(state, 'DEMO_LOAN_DISBURSED', `transactions/${tx.ref}`, `${offer.name} K${amount}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        loanApplications: [newLoan, ...prev.loanApplications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistLoanCreate(uid, newLoan);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const repayLoan = useCallback(
    (loanId: string, amount: number): ActionResult => {
      const loan = state.loanApplications.find((l) => l.id === loanId);
      if (!loan || loan.outstanding <= 0) return { ok: false, error: 'No active loan balance.' };
      const payAmt = Math.min(amount, loan.outstanding);
      if (payAmt <= 0) return { ok: false, error: 'Enter a valid repayment amount.' };
      if (state.walletBalance < payAmt) return { ok: false, error: 'Insufficient demo wallet balance.' };

      const tx = createTx('loan', 'Loan', `Loan Repayment (${loan.offerName})`, 'Paid from Demo Main Wallet', payAmt, 0, 'debit');
      const nextWalletBalance = Number((state.walletBalance - payAmt).toFixed(2));
      const nextOut = Math.max(0, Number((loan.outstanding - payAmt).toFixed(2)));
      const updatedLoan = {
        ...loan,
        outstanding: nextOut,
        status: nextOut === 0 ? ('Repaid' as const) : ('Active' as const),
        schedule: loan.schedule.map((s, idx) =>
          nextOut === 0 || (idx === 0 && payAmt >= s.amount) ? { ...s, paid: true } : s
        ),
      };
      const audit = createAuditEntry(state, 'DEMO_LOAN_REPAID', `loan_applications/${loanId}`, `K${payAmt}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        loanApplications: prev.loanApplications.map((l) => (l.id === loanId ? updatedLoan : l)),
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistLoanUpdate(uid, updatedLoan);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const requestPasavuteAdvance = useCallback(
    (kind: 'Airtime' | 'Data', amountValue: number, label: string): ActionResult => {
      const outstanding = state.pasavuteHistory
        .filter((h) => h.status === 'Outstanding')
        .reduce((s, h) => s + h.totalRepayment, 0);
      if (outstanding > 0) {
        return { ok: false, error: 'Repay your existing Pasavute-style demo advance before borrowing again.' };
      }
      if (amountValue > state.pasavuteEligibleLimit) {
        return { ok: false, error: 'Exceeds eligible demo advance limit.' };
      }

      const serviceFee = Math.round(amountValue * 0.1);
      const record: PasavuteAdvanceRecord = {
        id: `pv-${Date.now()}`,
        kind,
        amountValue,
        label,
        serviceFee,
        totalRepayment: amountValue + serviceFee,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        status: 'Outstanding',
      };

      const tx = createTx(
        'loan',
        'Loan',
        `Pasavute Demo Advance: ${label}`,
        `Simulated ${kind} Advance · Repay K${record.totalRepayment.toLocaleString()}`,
        amountValue,
        serviceFee,
        'credit',
        activeAccount.phoneNumber
      );

      const updatedAcc: SimAccount =
        kind === 'Airtime'
          ? { ...activeAccount, airtime: Number((activeAccount.airtime + amountValue).toFixed(2)) }
          : {
              ...activeAccount,
              activeBundles: [
                {
                  id: `ab-${Date.now()}`,
                  group: 'DATA',
                  name: label,
                  remainingText: amountValue >= 1500 ? '1.5GB' : '600MB',
                  usedPercent: 0,
                  expiresAtLabel: '48 Hours',
                  shareable: false,
                  amountNumeric: amountValue >= 1500 ? 1.5 : 600,
                  unit: amountValue >= 1500 ? 'GB' : 'MB',
                },
                ...activeAccount.activeBundles,
              ],
            };
      const audit = createAuditEntry(state, 'DEMO_PASAVUTE_ADVANCE', `pasavute/${record.id}`, label);

      setState((prev) => ({
        ...prev,
        pasavuteHistory: [record, ...prev.pasavuteHistory],
        transactions: [tx, ...prev.transactions],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        accounts: prev.accounts.map((acc) => (acc.id === prev.activeAccountId ? updatedAcc : acc)),
      }));

      runPersist(async (uid) => {
        await persistPasavuteCreate(uid, record);
        await persistTransactionCreate(uid, tx);
        await persistSimAccountUpdate(uid, updatedAcc);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [activeAccount, runPersist, state]
  );

  const repayPasavuteAdvance = useCallback(
    (advanceId: string): ActionResult => {
      const adv = state.pasavuteHistory.find((p) => p.id === advanceId && p.status === 'Outstanding');
      if (!adv) return { ok: false, error: 'Advance not found or already repaid.' };
      if (state.walletBalance < adv.totalRepayment) {
        return { ok: false, error: 'Insufficient demo wallet balance to repay advance.' };
      }

      const tx = createTx(
        'loan',
        'Loan',
        `Pasavute Advance Repaid`,
        `${adv.label} (incl. K${adv.serviceFee} fee)`,
        adv.totalRepayment,
        0,
        'debit'
      );

      const nextWalletBalance = Number((state.walletBalance - adv.totalRepayment).toFixed(2));
      const audit = createAuditEntry(state, 'DEMO_PASAVUTE_REPAID', `pasavute/${advanceId}`, `K${adv.totalRepayment}`);

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [tx, ...prev.transactions],
        pasavuteHistory: prev.pasavuteHistory.map((p) =>
          p.id === advanceId ? { ...p, status: 'Repaid' } : p
        ),
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionCreate(uid, tx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistPasavuteRepaid(uid, advanceId);
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(tx);
      return { ok: true, transaction: tx };
    },
    [runPersist, state]
  );

  const submitSelfReversal = useCallback(
    (txId: string, reason: string): ActionResult => {
      const target = state.transactions.find((t) => t.id === txId);
      if (!target) return { ok: false, error: 'Transaction not found.' };
      if (target.status !== 'Successful' || target.direction !== 'debit') {
        return { ok: false, error: 'Only completed outgoing demo transfers are eligible.' };
      }

      const reversalTx = createTx(
        'money_received',
        'Money Received',
        `Self Reversal (${target.ref})`,
        reason || 'Demo transfer reversed to Main Wallet',
        target.amount,
        0,
        'credit',
        target.recipient
      );

      const nextWalletBalance = Number((state.walletBalance + target.amount).toFixed(2));
      const audit = createAuditEntry(state, 'DEMO_SELF_REVERSAL', `transactions/${target.ref}`, reason || 'User requested');

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        transactions: [
          reversalTx,
          ...prev.transactions.map((t) => (t.id === txId ? { ...t, status: 'Reversed' as const } : t)),
        ],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistTransactionReverse(uid, txId);
        await persistTransactionCreate(uid, reversalTx);
        await persistUserFields(uid, { walletBalance: nextWalletBalance });
        await persistAuditLogCreate(uid, audit);
      });

      setReceiptTx(reversalTx);
      return { ok: true, transaction: reversalTx };
    },
    [runPersist, state]
  );

  const addStandingOrder = useCallback(
    (order: Omit<ScheduledStandingOrder, 'id'>) => {
      const newOrder: ScheduledStandingOrder = { ...order, id: `so-${Date.now()}` };
      const audit = createAuditEntry(state, 'STANDING_ORDER_CREATED', 'standing_orders', order.title);
      setState((prev) => ({
        ...prev,
        standingOrders: [newOrder, ...prev.standingOrders],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));
      runPersist(async (uid) => {
        await persistStandingOrderCreate(uid, newOrder);
        await persistAuditLogCreate(uid, audit);
      });
      showToast('Standing order created');
    },
    [runPersist, showToast, state]
  );

  const toggleStandingOrder = useCallback(
    (id: string) => {
      const current = state.standingOrders.find((s) => s.id === id);
      const nextActive = current ? !current.active : false;
      setState((prev) => ({
        ...prev,
        standingOrders: prev.standingOrders.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
      }));
      if (current) {
        runPersist(async (uid) => {
          await persistStandingOrderToggle(uid, id, nextActive);
        });
      }
    },
    [runPersist, state.standingOrders]
  );

  const changeDemoPin = useCallback(
    async (currentPin: string, newPin: string) => {
      if (!/^\d{4}$/.test(newPin)) return { ok: false, error: 'New PIN must be 4 digits.' };
      if (state.currentUser.pinHash) {
        const curHash = await hashPin(currentPin, state.currentUser.pinSalt);
        if (curHash !== state.currentUser.pinHash) {
          return { ok: false, error: 'Current Demo PIN is incorrect.' };
        }
      }
      const salt = generateSalt();
      const hashed = await hashPin(newPin, salt);
      const notif = createNotificationEntry(
        'security_alert',
        'Demo PIN Updated',
        'Your MobiWallet Demo PIN was changed and stored as a salted hash.',
        'Security update: Your 4-digit Demo PIN has been rotated.'
      );
      const audit = createAuditEntry(state, 'DEMO_PIN_CHANGED', 'profiles/security', 'Salted PIN updated');

      setState((prev) => ({
        ...prev,
        currentUser: { ...prev.currentUser, pinHash: hashed, pinSalt: salt },
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistUserFields(uid, { pinHash: hashed, pinSalt: salt });
        await persistNotificationCreate(uid, notif);
        await persistAuditLogCreate(uid, audit);
      });

      showToast('Demo PIN updated securely');
      return { ok: true };
    },
    [runPersist, showToast, state]
  );

  const resetDemoPinDirect = useCallback(
    async (newPin: string) => {
      const salt = generateSalt();
      const hashed = await hashPin(newPin, salt);
      const audit = createAuditEntry(state, 'DEMO_PIN_RESET', 'profiles/security', 'Demo PIN reset via verification');
      setState((prev) => ({
        ...prev,
        currentUser: { ...prev.currentUser, pinHash: hashed, pinSalt: salt },
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));
      runPersist(async (uid) => {
        await persistUserFields(uid, { pinHash: hashed, pinSalt: salt });
        await persistAuditLogCreate(uid, audit);
      });
      showToast('Demo PIN reset complete');
    },
    [runPersist, showToast, state]
  );

  const toggleBiometric = useCallback(() => {
    const next = !state.currentUser.biometricEnabled;
    showToast(next ? 'Biometric preference enabled' : 'Biometric preference disabled');
    setState((prev) => ({
      ...prev,
      currentUser: { ...prev.currentUser, biometricEnabled: next },
    }));
    runPersist(async (uid) => {
      await persistUserFields(uid, { biometricEnabled: next });
    });
  }, [runPersist, showToast, state.currentUser.biometricEnabled]);

  const setLanguage = useCallback(
    (lang: 'en' | 'ny') => {
      setState((prev) => ({
        ...prev,
        currentUser: { ...prev.currentUser, language: lang },
      }));
      runPersist(async (uid) => {
        await persistUserFields(uid, { language: lang });
      });
      showToast(lang === 'ny' ? 'Chichewa chasankhidwa' : 'Language set to English');
    },
    [runPersist, showToast]
  );

  const updateProfile = useCallback(
    (payload: {
      fullName: string;
      email: string;
      notificationPrefs: AppState['currentUser']['notificationPrefs'];
    }) => {
      const nextName = payload.fullName.trim() || state.currentUser.fullName;
      const nextEmail = payload.email.trim() || state.currentUser.email;
      const audit = createAuditEntry(state, 'PROFILE_UPDATED', 'profiles/me', 'Updated contact & notification prefs');

      setState((prev) => ({
        ...prev,
        currentUser: {
          ...prev.currentUser,
          fullName: nextName,
          email: nextEmail,
          notificationPrefs: payload.notificationPrefs,
        },
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistUserFields(uid, {
          fullName: nextName.slice(0, 120),
          email: nextEmail.slice(0, 160),
          notificationPrefs: payload.notificationPrefs,
        });
        await persistAuditLogCreate(uid, audit);
      });

      showToast('Profile settings saved');
    },
    [runPersist, showToast, state]
  );

  const updateActiveIdentity = useCallback(
    (payload: {
      initials: string;
      fullName: string;
      phoneNumber: string;
      walletBalance?: number;
    }): ActionResult => {
      const nextName = payload.fullName.trim().slice(0, 120);
      if (!nextName) return { ok: false, error: 'Please enter a full name.' };

      const derivedInitials = nextName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('');
      const nextInitials =
        (payload.initials.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) ||
          derivedInitials ||
          'MW');

      if (!isValidMalawiPhone(payload.phoneNumber)) {
        return {
          ok: false,
          error: 'Enter a valid Malawi phone number (e.g. 0888 201 944 or +265 888 201 944).',
        };
      }

      let nextWalletBalance = state.walletBalance;
      let balanceChanged = false;
      if (payload.walletBalance !== undefined) {
        if (
          typeof payload.walletBalance !== 'number' ||
          !Number.isFinite(payload.walletBalance) ||
          payload.walletBalance < 0 ||
          payload.walletBalance > 10000000000
        ) {
          return {
            ok: false,
            error: 'Enter a valid account balance between K0 and K10,000,000,000.',
          };
        }
        nextWalletBalance = Number(payload.walletBalance.toFixed(2));
        balanceChanged = nextWalletBalance !== state.walletBalance;
      }

      const normalizedPhone = normalizeMalawiPhone(payload.phoneNumber);
      const updatedAccount: SimAccount = {
        ...activeAccount,
        initials: nextInitials,
        holderName: nextName,
        phoneNumber: normalizedPhone,
      };
      const audit = createAuditEntry(
        state,
        'IDENTITY_UPDATED',
        `accounts/${activeAccount.id}`,
        `${nextInitials} · ${nextName} · ${normalizedPhone}${
          balanceChanged ? ` · Bal ${formatKwacha(nextWalletBalance)}` : ''
        }`
      );

      setState((prev) => ({
        ...prev,
        walletBalance: nextWalletBalance,
        currentUser: {
          ...prev.currentUser,
          fullName: nextName,
          phoneNumber: normalizedPhone,
        },
        accounts: prev.accounts.map((acc) =>
          acc.id === activeAccount.id ? updatedAccount : acc
        ),
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistUserFields(uid, {
          fullName: nextName,
          phoneNumber: normalizedPhone,
        });
        if (balanceChanged) {
          await persistUserFields(uid, {
            walletBalance: nextWalletBalance,
          });
        }
        await persistSimAccountUpdate(uid, updatedAccount);
        await persistAuditLogCreate(uid, audit);
      });

      showToast(
        balanceChanged
          ? `Saved: ${nextInitials} · Balance ${formatKwacha(nextWalletBalance)}`
          : `Saved: ${nextInitials} · ${formatLocalPhoneCompact(normalizedPhone)}`
      );
      return { ok: true };
    },
    [activeAccount, runPersist, showToast, state]
  );

  const revokeSession = useCallback(
    (sessionId: string) => {
      const audit = createAuditEntry(state, 'SESSION_REVOKED', `user_sessions/${sessionId}`, 'Revoked device session');
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));
      runPersist(async (uid) => {
        await persistAuditLogCreate(uid, audit);
      });
      showToast('Device session revoked');
    },
    [runPersist, showToast, state]
  );

  const submitIncidentReport = useCallback(
    (subject: string, details: string) => {
      const inc = {
        id: `inc-${Date.now()}`,
        reporterPhone: state.currentUser.phoneNumber,
        subject: subject.trim(),
        details: details.trim(),
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        status: 'Open' as const,
      };
      const audit = createAuditEntry(state, 'INCIDENT_REPORTED', 'incident_reports', subject);

      setState((prev) => ({
        ...prev,
        incidentReports: [inc, ...prev.incidentReports],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));

      runPersist(async (uid) => {
        await persistIncidentCreate(uid, inc);
        await persistAuditLogCreate(uid, audit);
      });

      showToast('Incident report submitted for Admin review');
    },
    [runPersist, showToast, state]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)),
      }));
      runPersist(async (uid) => {
        await persistNotificationRead(uid, id);
      });
    },
    [runPersist]
  );

  const markAllNotificationsRead = useCallback(() => {
    const unreadIds = state.notifications.filter((n) => n.unread).map((n) => n.id);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
    if (unreadIds.length > 0) {
      runPersist(async (uid) => {
        await Promise.all(unreadIds.slice(0, 20).map((id) => persistNotificationRead(uid, id)));
      });
    }
    showToast('All notifications marked read');
  }, [runPersist, showToast, state.notifications]);

  const setLoggedOut = useCallback((val: boolean) => {
    setState((prev) => ({ ...prev, loggedOut: val, walletUnlocked: false }));
    if (!val) {
      setRouteStack([{ name: 'tabs' }]);
      setActiveTab('wallet');
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setRouteStack([{ name: 'tabs' }]);
      setActiveTab('wallet');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      return { ok: false, error: msg };
    }
  }, []);

  const continueDemoOffline = useCallback(() => {
    setState((prev) => ({
      ...prev,
      loggedOut: false,
      auditLogs: [createAuditEntry(prev, 'DEMO_SESSION_ENTERED', 'auth/demo', 'Local Demo Mode'), ...prev.auditLogs.slice(0, 99)],
    }));
    setRouteStack([{ name: 'tabs' }]);
    setActiveTab('wallet');
  }, []);

  const signOutSession = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setState((prev) => ({ ...prev, loggedOut: true, walletUnlocked: false }));
  }, [firebaseUser]);

  // Admin Console Mutations (Role-protected; Firestore writes restricted to verified Firebase admins)
  const adminUpsertBundle = useCallback(
    (bundle: BundleOffer) => {
      if (state.currentUser.role !== 'admin') return;
      const audit = createAuditEntry(state, 'ADMIN_BUNDLE_UPSERT', `bundle_catalogue/${bundle.id}`, bundle.name);
      setState((prev) => {
        const exists = prev.bundleCatalogue.some((b) => b.id === bundle.id);
        return {
          ...prev,
          bundleCatalogue: exists
            ? prev.bundleCatalogue.map((b) => (b.id === bundle.id ? bundle : b))
            : [bundle, ...prev.bundleCatalogue],
          auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        };
      });
      if (isFirebaseAdmin) {
        runPersist(async (uid) => {
          await persistBundleCatalogueAdmin(bundle);
          await persistAuditLogCreate(uid, audit);
        });
      }
      showToast('Bundle catalogue updated');
    },
    [isFirebaseAdmin, runPersist, showToast, state]
  );

  const adminToggleBundleActive = useCallback(
    (bundleId: string) => {
      if (state.currentUser.role !== 'admin') return;
      const target = state.bundleCatalogue.find((b) => b.id === bundleId);
      if (!target) return;
      const updated = { ...target, active: !target.active };
      const audit = createAuditEntry(state, 'ADMIN_BUNDLE_TOGGLE', `bundle_catalogue/${bundleId}`, 'Toggled availability');
      setState((prev) => ({
        ...prev,
        bundleCatalogue: prev.bundleCatalogue.map((b) => (b.id === bundleId ? updated : b)),
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));
      if (isFirebaseAdmin) {
        runPersist(async (uid) => {
          await persistBundleCatalogueAdmin(updated);
          await persistAuditLogCreate(uid, audit);
        });
      }
    },
    [isFirebaseAdmin, runPersist, state]
  );

  const adminUpsertPromotion = useCallback(
    (promo: PromotionItem) => {
      if (state.currentUser.role !== 'admin') return;
      const audit = createAuditEntry(state, 'ADMIN_PROMOTION_UPSERT', `promotions/${promo.id}`, promo.title);
      setState((prev) => {
        const exists = prev.promotions.some((p) => p.id === promo.id);
        return {
          ...prev,
          promotions: exists ? prev.promotions.map((p) => (p.id === promo.id ? promo : p)) : [promo, ...prev.promotions],
          auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        };
      });
      if (isFirebaseAdmin) {
        runPersist(async (uid) => {
          await persistPromotionAdmin(promo);
          await persistAuditLogCreate(uid, audit);
        });
      }
      showToast('Promotion saved');
    },
    [isFirebaseAdmin, runPersist, showToast, state]
  );

  const adminUpsertProvider = useCallback(
    (provider: PaymentProvider) => {
      if (state.currentUser.role !== 'admin') return;
      const audit = createAuditEntry(state, 'ADMIN_PROVIDER_UPSERT', `payment_providers/${provider.id}`, provider.name);
      setState((prev) => {
        const exists = prev.paymentProviders.some((p) => p.id === provider.id);
        return {
          ...prev,
          paymentProviders: exists
            ? prev.paymentProviders.map((p) => (p.id === provider.id ? provider : p))
            : [provider, ...prev.paymentProviders],
          auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        };
      });
      if (isFirebaseAdmin) {
        runPersist(async (uid) => {
          await persistPaymentProviderAdmin(provider);
          await persistAuditLogCreate(uid, audit);
        });
      }
      showToast('Service provider updated');
    },
    [isFirebaseAdmin, runPersist, showToast, state]
  );

  const adminUpsertLoanOffer = useCallback(
    (offer: LoanOffer) => {
      if (state.currentUser.role !== 'admin') return;
      const audit = createAuditEntry(state, 'ADMIN_LOAN_OFFER_UPSERT', `loan_offers/${offer.id}`, offer.name);
      setState((prev) => {
        const exists = prev.loanOffers.some((o) => o.id === offer.id);
        return {
          ...prev,
          loanOffers: exists ? prev.loanOffers.map((o) => (o.id === offer.id ? offer : o)) : [offer, ...prev.loanOffers],
          auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
        };
      });
      if (isFirebaseAdmin) {
        runPersist(async (uid) => {
          await persistLoanOfferAdmin(offer);
          await persistAuditLogCreate(uid, audit);
        });
      }
      showToast('Demo loan offer updated');
    },
    [isFirebaseAdmin, runPersist, showToast, state]
  );

  const adminPublishNotification = useCallback(
    (type: NotificationType, title: string, body: string) => {
      if (state.currentUser.role !== 'admin') return;
      const notif = createNotificationEntry(type, title, body, body);
      const audit = createAuditEntry(state, 'ADMIN_NOTIFICATION_SENT', 'notifications', title);
      setState((prev) => ({
        ...prev,
        notifications: [notif, ...prev.notifications],
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));
      if (isFirebaseAdmin) {
        runPersist(async (uid) => {
          await persistNotificationCreate(uid, notif);
          await persistAuditLogCreate(uid, audit);
        });
      }
      showToast('Notification published');
    },
    [isFirebaseAdmin, runPersist, showToast, state]
  );

  const adminResolveIncident = useCallback(
    (incidentId: string) => {
      if (state.currentUser.role !== 'admin') return;
      const target = state.incidentReports.find((i) => i.id === incidentId);
      if (!target) return;
      const nextStatus: 'Open' | 'Resolved' = target.status === 'Open' ? 'Resolved' : 'Open';
      const audit = createAuditEntry(state, 'ADMIN_INCIDENT_UPDATED', `incident_reports/${incidentId}`, `Status -> ${nextStatus}`);
      setState((prev) => ({
        ...prev,
        incidentReports: prev.incidentReports.map((i) =>
          i.id === incidentId ? { ...i, status: nextStatus } : i
        ),
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));
      if (isFirebaseAdmin) {
        runPersist(async (uid) => {
          await persistIncidentStatusAdmin(incidentId, nextStatus);
          await persistAuditLogCreate(uid, audit);
        });
      }
    },
    [isFirebaseAdmin, runPersist, state]
  );

  const adminUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      if (state.currentUser.role !== 'admin') return;
      const nextSettings = { ...state.settings, ...patch };
      const audit = createAuditEntry(state, 'ADMIN_SETTINGS_UPDATED', 'app_settings', JSON.stringify(patch));
      setState((prev) => ({
        ...prev,
        settings: nextSettings,
        auditLogs: [audit, ...prev.auditLogs.slice(0, 99)],
      }));
      if (isFirebaseAdmin) {
        runPersist(async (uid) => {
          await persistAppSettingsAdmin(nextSettings);
          await persistAuditLogCreate(uid, audit);
        });
      }
      showToast('Platform settings saved');
    },
    [isFirebaseAdmin, runPersist, showToast, state]
  );

  const adminSwitchRole = useCallback(
    (role: 'user' | 'admin') => {
      if (firebaseUser && !isFirebaseAdmin && role === 'admin') {
        showToast('Admin access requires verified admin authorization');
        return;
      }
      setState((prev) => ({
        ...prev,
        currentUser: { ...prev.currentUser, role },
        auditLogs: [createAuditEntry(prev, 'ROLE_SWITCHED', 'profiles/role', `Role set to ${role}`), ...prev.auditLogs.slice(0, 99)],
      }));
      if (role === 'user') setWorkspaceMode('mobile');
      showToast(`Switched role to ${role.toUpperCase()}`);
    },
    [firebaseUser, isFirebaseAdmin, showToast]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState((prev) => ({
      ...INITIAL_APP_STATE,
      currentUser: firebaseUser
        ? {
            ...INITIAL_APP_STATE.currentUser,
            id: sanitizeId(firebaseUser.uid),
            fullName: prev.currentUser.fullName,
            email: prev.currentUser.email,
            role: isFirebaseAdmin ? 'admin' : 'user',
            pinHash: prev.currentUser.pinHash,
            pinSalt: prev.currentUser.pinSalt,
          }
        : INITIAL_APP_STATE.currentUser,
    }));
    if (firebaseUser) {
      runPersist(async (uid) => {
        await persistUserFields(uid, {
          walletBalance: INITIAL_APP_STATE.walletBalance,
          activeAccountId: INITIAL_APP_STATE.activeAccountId,
          pasavuteEligibleLimit: INITIAL_APP_STATE.pasavuteEligibleLimit,
        });
      });
    }
    setActiveTab('wallet');
    setWorkspaceMode('mobile');
    setRouteStack([{ name: 'tabs' }]);
    setReceiptTx(null);
    showToast('Demo environment reset');
  }, [firebaseUser, isFirebaseAdmin, runPersist, showToast]);

  const t = useCallback(
    (en: string, ny: string) => (state.currentUser.language === 'ny' ? ny : en),
    [state.currentUser.language]
  );

  return (
    <AppContext.Provider
      value={{
        state,
        activeAccount,
        activeTab,
        setActiveTab,
        workspaceMode,
        setWorkspaceMode,
        route,
        navigate,
        goBack,
        pinRequest,
        submitPinModal,
        cancelPinModal,
        requestPin,
        receiptTx,
        setReceiptTx,
        toastMessage,
        showToast,
        toggleWalletVisibility,
        switchAccount,
        addAssociatedAccount,
        buyBundle,
        buyYangaOffer,
        buyAirtime,
        shareBundle,
        addBeneficiary,
        removeBeneficiary,
        sendMoney,
        cashOut,
        scanPay,
        payProvider,
        createSavingsGoal,
        depositSavingsGoal,
        withdrawSavingsGoal,
        applyForLoan,
        repayLoan,
        requestPasavuteAdvance,
        repayPasavuteAdvance,
        submitSelfReversal,
        addStandingOrder,
        toggleStandingOrder,
        changeDemoPin,
        resetDemoPinDirect,
        toggleBiometric,
        setLanguage,
        updateProfile,
        updateActiveIdentity,
        revokeSession,
        submitIncidentReport,
        markNotificationRead,
        markAllNotificationsRead,
        setLoggedOut,
        signInWithGoogle,
        continueDemoOffline,
        signOutSession,
        firebaseUser,
        authReady,
        syncingFirebase,
        isFirebaseAdmin,
        adminUpsertBundle,
        adminToggleBundleActive,
        adminUpsertPromotion,
        adminUpsertProvider,
        adminUpsertLoanOffer,
        adminPublishNotification,
        adminResolveIncident,
        adminUpdateSettings,
        adminSwitchRole,
        resetDemoData,
        smsGatewayConfigured,
        smsBanner,
        dismissSmsBanner,
        iphoneMessagesOpen,
        setIphoneMessagesOpen,
        openIphoneMessages,
        t,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
