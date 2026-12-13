import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_APP_STATE } from '../data/seedData';
import {
  AppSettings,
  AppState,
  AuditLogEntry,
  BundleOffer,
  BundleShareRecord,
  IncidentReport,
  LoanApplication,
  LoanOffer,
  NotificationItem,
  PasavuteAdvanceRecord,
  PaymentProvider,
  PromotionItem,
  SavedBeneficiary,
  SavingsGoal,
  SavingsTransaction,
  ScheduledStandingOrder,
  ScreenRoute,
  SimAccount,
  TransactionRecord,
} from '../types';
import { BOOTSTRAP_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_REGEX = /^\+265\d{9}$/;

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return ID_REGEX.test(cleaned) ? cleaned : `id-${Date.now()}`;
}

function clamp(val: string, maxLen: number, fallback = '-'): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function clampPhone(phone: string): string {
  const cleaned = (phone || '').replace(/\s+/g, '');
  return PHONE_REGEX.test(cleaned) ? cleaned : '+265885300413';
}

function clampDateIso(dateStr: string): string {
  return DATE_REGEX.test(dateStr) ? dateStr : new Date().toISOString().slice(0, 10);
}

function routeNameFromScreen(route?: ScreenRoute): string | undefined {
  if (!route) return undefined;
  return route.name.slice(0, 40);
}

function routeFromName(name?: string): ScreenRoute | undefined {
  if (!name) return undefined;
  switch (name) {
    case 'history':
      return { name: 'history' };
    case 'yanga':
      return { name: 'yanga' };
    case 'buy-bundle':
      return { name: 'buy-bundle' };
    case 'payments':
      return { name: 'payments' };
    case 'savings':
      return { name: 'savings' };
    case 'lending':
      return { name: 'lending' };
    default:
      return { name: 'tabs' };
  }
}

export async function checkIsFirebaseAdmin(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email === BOOTSTRAP_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface HydratedFirestoreData {
  statePatch: Partial<AppState>;
  isAdmin: boolean;
}

export async function hydrateOrInitializeUser(user: User): Promise<HydratedFirestoreData> {
  const uid = sanitizeId(user.uid);
  const isAdmin = await checkIsFirebaseAdmin(user);
  const userPath = `users/${uid}`;

  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!userSnap.exists()) {
    const fullName = clamp(user.displayName || INITIAL_APP_STATE.currentUser.fullName, 120, 'MobiWallet User');
    const email = clamp(user.email || INITIAL_APP_STATE.currentUser.email, 160, 'user@mobiwallet.demo');
    const role: 'user' | 'admin' = isAdmin ? 'admin' : 'user';

    // Step 1: Create parent /users/{uid} doc first so subcollection Master Gate exists() succeeds
    try {
      await setDoc(doc(db, 'users', uid), {
        uid,
        fullName,
        email,
        phoneNumber: clampPhone(INITIAL_APP_STATE.currentUser.phoneNumber),
        role,
        pinHash: '',
        pinSalt: '',
        biometricEnabled: false,
        privacyHideBalance: true,
        language: 'en',
        notificationPrefs: {
          transactions: true,
          promotions: true,
          securityAlerts: true,
        },
        walletBalance: INITIAL_APP_STATE.walletBalance,
        activeAccountId: INITIAL_APP_STATE.activeAccountId,
        pasavuteEligibleLimit: INITIAL_APP_STATE.pasavuteEligibleLimit,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }

    // Step 2: Seed <= 10 initial subcollection docs in one batch
    const batch = writeBatch(db);
    for (const acc of INITIAL_APP_STATE.accounts.slice(0, 2)) {
      const accId = sanitizeId(acc.id);
      batch.set(doc(db, 'users', uid, 'accounts', accId), {
        id: accId,
        ownerId: uid,
        alias: clamp(acc.alias, 80),
        holderName: clamp(acc.holderName, 120),
        initials: clamp(acc.initials, 4, 'MW'),
        phoneNumber: clampPhone(acc.phoneNumber),
        deviceType: acc.deviceType,
        category: acc.category,
        accountType: clamp(acc.accountType, 60),
        airtime: acc.airtime,
        rewardPoints: acc.rewardPoints,
        activeBundles: acc.activeBundles.slice(0, 20),
        usageHistory: acc.usageHistory.slice(0, 12),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const tx of INITIAL_APP_STATE.transactions.slice(0, 3)) {
      const txId = sanitizeId(tx.id);
      batch.set(doc(db, 'users', uid, 'transactions', txId), {
        id: txId,
        ownerId: uid,
        idempotencyKey: tx.idempotencyKey,
        ref: sanitizeId(tx.ref).slice(0, 32),
        category: tx.category,
        categoryLabel: clamp(tx.categoryLabel, 60),
        title: clamp(tx.title, 120),
        subtitle: clamp(tx.subtitle, 200),
        amount: tx.amount,
        fee: tx.fee,
        direction: tx.direction,
        timestamp: clamp(tx.timestamp, 32),
        dateIso: clampDateIso(tx.dateIso),
        ...(tx.recipient ? { recipient: clamp(tx.recipient, 120) } : {}),
        ...(tx.token ? { token: clamp(tx.token, 64) } : {}),
        status: tx.status,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const ben of INITIAL_APP_STATE.beneficiaries.slice(0, 2)) {
      const benId = sanitizeId(ben.id);
      batch.set(doc(db, 'users', uid, 'beneficiaries', benId), {
        id: benId,
        ownerId: uid,
        name: clamp(ben.name, 100),
        phoneNumber: clampPhone(ben.phoneNumber),
        channel: clamp(ben.channel, 60),
        forBundleSharing: ben.forBundleSharing,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const goal of INITIAL_APP_STATE.savingsGoals.slice(0, 2)) {
      const goalId = sanitizeId(goal.id);
      batch.set(doc(db, 'users', uid, 'savingsGoals', goalId), {
        id: goalId,
        ownerId: uid,
        name: clamp(goal.name, 100),
        targetAmount: goal.targetAmount,
        currentAmount: goal.currentAmount,
        targetDate: clampDateIso(goal.targetDate),
        createdAtLabel: clamp(goal.createdAt, 20),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const firstNotif = INITIAL_APP_STATE.notifications[0];
    if (firstNotif) {
      const nId = sanitizeId(firstNotif.id);
      batch.set(doc(db, 'users', uid, 'notifications', nId), {
        id: nId,
        ownerId: uid,
        type: firstNotif.type,
        dateGroup: clamp(firstNotif.dateGroup, 40),
        title: clamp(firstNotif.title, 140),
        preview: clamp(firstNotif.preview, 240),
        fullBody: clamp(firstNotif.fullBody, 1000),
        timestamp: clamp(firstNotif.timestamp, 32),
        unread: firstNotif.unread,
        ...(firstNotif.ctaLabel ? { ctaLabel: clamp(firstNotif.ctaLabel, 60) } : {}),
        ...(firstNotif.ctaRoute ? { ctaRouteName: routeNameFromScreen(firstNotif.ctaRoute) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/seed`);
    }

    return {
      isAdmin,
      statePatch: {
        loggedOut: false,
        walletUnlocked: false,
        walletBalance: INITIAL_APP_STATE.walletBalance,
        activeAccountId: INITIAL_APP_STATE.activeAccountId,
        pasavuteEligibleLimit: INITIAL_APP_STATE.pasavuteEligibleLimit,
        currentUser: {
          ...INITIAL_APP_STATE.currentUser,
          id: uid,
          fullName,
          email,
          role,
          pinHash: '',
          pinSalt: '',
        },
        accounts: INITIAL_APP_STATE.accounts.slice(0, 2),
        transactions: INITIAL_APP_STATE.transactions.slice(0, 3),
        beneficiaries: INITIAL_APP_STATE.beneficiaries.slice(0, 2),
        savingsGoals: INITIAL_APP_STATE.savingsGoals.slice(0, 2),
        notifications: firstNotif ? [firstNotif] : [],
      },
    };
  }

  // Existing user: hydrate profile + bounded subcollections + public catalogues
  const profileData = userSnap.data();

  const readSub = async <T>(subName: string): Promise<T[]> => {
    const path = `users/${uid}/${subName}`;
    try {
      const q = query(
        collection(db, 'users', uid, subName),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      const rows = snap.docs.map((d) => d.data() as T & { timestamp?: string });
      return rows.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const readGlobal = async <T>(colName: string): Promise<T[]> => {
    try {
      const snap = await getDocs(query(collection(db, colName), limit(50)));
      return snap.docs.map((d) => d.data() as T);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
    }
  };

  const [
    accounts,
    transactions,
    beneficiaries,
    savingsGoalsRaw,
    savingsTransactions,
    loanApplicationsRaw,
    pasavuteHistory,
    notificationsRaw,
    standingOrders,
    bundleShareHistory,
    bundlesOverride,
    providersOverride,
    promotionsOverride,
    loanOffersOverride,
  ] = await Promise.all([
    readSub<SimAccount>('accounts'),
    readSub<TransactionRecord>('transactions'),
    readSub<SavedBeneficiary>('beneficiaries'),
    readSub<SavingsGoal & { createdAtLabel?: string }>('savingsGoals'),
    readSub<SavingsTransaction>('savingsTransactions'),
    readSub<LoanApplication & { createdAtLabel?: string }>('loanApplications'),
    readSub<PasavuteAdvanceRecord>('pasavuteAdvances'),
    readSub<NotificationItem & { ctaRouteName?: string }>('notifications'),
    readSub<ScheduledStandingOrder>('standingOrders'),
    readSub<BundleShareRecord>('bundleShares'),
    readGlobal<BundleOffer>('bundleCatalogue'),
    readGlobal<PaymentProvider>('paymentProviders'),
    readGlobal<PromotionItem & { targetRouteName?: string }>('promotions'),
    readGlobal<LoanOffer>('loanOffers'),
  ]);

  let settingsData: Partial<AppSettings> = {};
  try {
    const settingsSnap = await getDoc(doc(db, 'appSettings', 'platform'));
    if (settingsSnap.exists()) {
      const d = settingsSnap.data();
      settingsData = {
        maxBundleBeneficiaries: d.maxBundleBeneficiaries,
        savingsProductConfigured: d.savingsProductConfigured,
        savingsProductName: d.savingsProductName,
        savingsAnnualRatePercent: d.savingsAnnualRatePercent,
        maintenanceBanner: d.maintenanceBanner,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'appSettings/platform');
  }

  let incidentReports: IncidentReport[] = [];
  try {
    const incQ = isAdmin
      ? query(collection(db, 'incidentReports'), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, 'incidentReports'), where('ownerId', '==', uid), limit(30));
    const incSnap = await getDocs(incQ);
    incidentReports = incSnap.docs
      .map((d) => d.data() as IncidentReport)
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'incidentReports');
  }

  let auditLogs: AuditLogEntry[] = [];
  try {
    const audQ = isAdmin
      ? query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, 'auditLogs'), where('ownerId', '==', uid), limit(30));
    const audSnap = await getDocs(audQ);
    auditLogs = audSnap.docs
      .map((d) => d.data() as AuditLogEntry)
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }

  const mergeById = <T extends { id: string }>(base: T[], overrides: T[]): T[] => {
    if (overrides.length === 0) return base;
    const map = new Map<string, T>();
    for (const item of overrides) map.set(item.id, item);
    for (const item of base) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values());
  };

  const normalizedGoals: SavingsGoal[] = savingsGoalsRaw.map((g) => ({
    id: g.id,
    name: g.name,
    targetAmount: g.targetAmount,
    currentAmount: g.currentAmount,
    targetDate: g.targetDate,
    createdAt: g.createdAtLabel || (typeof g.createdAt === 'string' ? g.createdAt : '2026-06-01'),
  }));

  const normalizedLoans: LoanApplication[] = loanApplicationsRaw.map((l) => ({
    id: l.id,
    offerName: l.offerName,
    principal: l.principal,
    interestAndFees: l.interestAndFees,
    totalRepayment: l.totalRepayment,
    outstanding: l.outstanding,
    termDays: l.termDays,
    dueDate: l.dueDate,
    createdAt: l.createdAtLabel || (typeof l.createdAt === 'string' ? l.createdAt : '2026-06-01'),
    status: l.status,
    schedule: l.schedule || [],
  }));

  const normalizedNotifs: NotificationItem[] = notificationsRaw.map((n) => ({
    id: n.id,
    type: n.type,
    dateGroup: n.dateGroup,
    title: n.title,
    preview: n.preview,
    fullBody: n.fullBody,
    timestamp: n.timestamp,
    unread: n.unread,
    ctaLabel: n.ctaLabel,
    ctaRoute: routeFromName(n.ctaRouteName),
  }));

  const normalizedPromos: PromotionItem[] = promotionsOverride.map((p) => ({
    id: p.id,
    title: p.title,
    subtitle: p.subtitle,
    badgeText: p.badgeText,
    ctaLabel: p.ctaLabel,
    targetRoute: routeFromName(p.targetRouteName) || { name: 'buy-bundle' },
    active: p.active,
  }));

  return {
    isAdmin,
    statePatch: {
      loggedOut: false,
      walletUnlocked: false,
      walletBalance: typeof profileData.walletBalance === 'number' ? profileData.walletBalance : INITIAL_APP_STATE.walletBalance,
      activeAccountId: profileData.activeAccountId || (accounts[0]?.id ?? INITIAL_APP_STATE.activeAccountId),
      pasavuteEligibleLimit:
        typeof profileData.pasavuteEligibleLimit === 'number'
          ? profileData.pasavuteEligibleLimit
          : INITIAL_APP_STATE.pasavuteEligibleLimit,
      currentUser: {
        id: uid,
        fullName: profileData.fullName || user.displayName || INITIAL_APP_STATE.currentUser.fullName,
        email: profileData.email || user.email || INITIAL_APP_STATE.currentUser.email,
        phoneNumber: profileData.phoneNumber || INITIAL_APP_STATE.currentUser.phoneNumber,
        role: isAdmin ? 'admin' : profileData.role === 'admin' ? 'admin' : 'user',
        pinHash: profileData.pinHash || '',
        pinSalt: profileData.pinSalt || '',
        biometricEnabled: Boolean(profileData.biometricEnabled),
        privacyHideBalance: profileData.privacyHideBalance !== false,
        language: profileData.language === 'ny' ? 'ny' : 'en',
        notificationPrefs: profileData.notificationPrefs || INITIAL_APP_STATE.currentUser.notificationPrefs,
      },
      accounts: accounts.length > 0 ? accounts : INITIAL_APP_STATE.accounts.slice(0, 1),
      transactions,
      beneficiaries,
      savingsGoals: normalizedGoals,
      savingsTransactions,
      loanApplications: normalizedLoans,
      pasavuteHistory,
      notifications: normalizedNotifs,
      standingOrders,
      bundleShareHistory,
      incidentReports,
      auditLogs,
      bundleCatalogue: mergeById(INITIAL_APP_STATE.bundleCatalogue, bundlesOverride),
      paymentProviders: mergeById(INITIAL_APP_STATE.paymentProviders, providersOverride),
      promotions: mergeById(INITIAL_APP_STATE.promotions, normalizedPromos),
      loanOffers: mergeById(INITIAL_APP_STATE.loanOffers, loanOffersOverride),
      settings: {
        ...INITIAL_APP_STATE.settings,
        ...settingsData,
      },
    },
  };
}

// =========================================================================
// TARGETED PERSISTENCE HELPERS (Strict Rules Compliance + Error Handling)
// =========================================================================

export async function persistUserFields(uid: string, patch: Record<string, unknown>): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistSimAccountCreate(uid: string, acc: SimAccount): Promise<void> {
  const id = sanitizeId(acc.id);
  const path = `users/${uid}/accounts/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'accounts', id), {
      id,
      ownerId: uid,
      alias: clamp(acc.alias, 80),
      holderName: clamp(acc.holderName, 120),
      initials: clamp(acc.initials, 4, 'MW'),
      phoneNumber: clampPhone(acc.phoneNumber),
      deviceType: acc.deviceType,
      category: acc.category,
      accountType: clamp(acc.accountType, 60),
      airtime: acc.airtime,
      rewardPoints: acc.rewardPoints,
      activeBundles: acc.activeBundles.slice(0, 20),
      usageHistory: acc.usageHistory.slice(0, 12),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistSimAccountUpdate(
  uid: string,
  acc: SimAccount
): Promise<void> {
  const id = sanitizeId(acc.id);
  const path = `users/${uid}/accounts/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'accounts', id), {
      airtime: acc.airtime,
      rewardPoints: acc.rewardPoints,
      activeBundles: acc.activeBundles.slice(0, 20),
      usageHistory: acc.usageHistory.slice(0, 12),
      alias: clamp(acc.alias, 80),
      holderName: clamp(acc.holderName, 120),
      initials: clamp(acc.initials, 4, 'MW'),
      phoneNumber: clampPhone(acc.phoneNumber),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistTransactionCreate(uid: string, tx: TransactionRecord): Promise<void> {
  const id = sanitizeId(tx.id);
  const path = `users/${uid}/transactions/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'transactions', id), {
      id,
      ownerId: uid,
      idempotencyKey: tx.idempotencyKey.slice(0, 128),
      ref: sanitizeId(tx.ref).slice(0, 32),
      category: tx.category,
      categoryLabel: clamp(tx.categoryLabel, 60),
      title: clamp(tx.title, 120),
      subtitle: clamp(tx.subtitle, 200),
      amount: tx.amount,
      fee: tx.fee,
      direction: tx.direction,
      timestamp: clamp(tx.timestamp, 32),
      dateIso: clampDateIso(tx.dateIso),
      ...(tx.recipient ? { recipient: clamp(tx.recipient, 120) } : {}),
      ...(tx.token ? { token: clamp(tx.token, 64) } : {}),
      status: tx.status,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistTransactionReverse(uid: string, txId: string): Promise<void> {
  const id = sanitizeId(txId);
  const path = `users/${uid}/transactions/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'transactions', id), {
      status: 'Reversed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistBeneficiaryCreate(uid: string, ben: SavedBeneficiary): Promise<void> {
  const id = sanitizeId(ben.id);
  const path = `users/${uid}/beneficiaries/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'beneficiaries', id), {
      id,
      ownerId: uid,
      name: clamp(ben.name, 100),
      phoneNumber: clampPhone(ben.phoneNumber),
      channel: clamp(ben.channel, 60),
      forBundleSharing: ben.forBundleSharing,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistBeneficiaryDelete(uid: string, benId: string): Promise<void> {
  const id = sanitizeId(benId);
  const path = `users/${uid}/beneficiaries/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'beneficiaries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function persistSavingsGoalCreate(uid: string, goal: SavingsGoal): Promise<void> {
  const id = sanitizeId(goal.id);
  const path = `users/${uid}/savingsGoals/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savingsGoals', id), {
      id,
      ownerId: uid,
      name: clamp(goal.name, 100),
      targetAmount: goal.targetAmount,
      currentAmount: goal.currentAmount,
      targetDate: clampDateIso(goal.targetDate),
      createdAtLabel: clamp(goal.createdAt, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistSavingsGoalAmount(uid: string, goalId: string, currentAmount: number): Promise<void> {
  const id = sanitizeId(goalId);
  const path = `users/${uid}/savingsGoals/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'savingsGoals', id), {
      currentAmount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistSavingsTxCreate(uid: string, st: SavingsTransaction): Promise<void> {
  const id = sanitizeId(st.id);
  const path = `users/${uid}/savingsTransactions/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savingsTransactions', id), {
      id,
      ownerId: uid,
      goalId: sanitizeId(st.goalId),
      goalName: clamp(st.goalName, 100),
      type: st.type,
      amount: st.amount,
      timestamp: clamp(st.timestamp, 32),
      ref: sanitizeId(st.ref).slice(0, 32),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistLoanCreate(uid: string, loan: LoanApplication): Promise<void> {
  const id = sanitizeId(loan.id);
  const path = `users/${uid}/loanApplications/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'loanApplications', id), {
      id,
      ownerId: uid,
      offerName: clamp(loan.offerName, 120),
      principal: loan.principal,
      interestAndFees: loan.interestAndFees,
      totalRepayment: loan.totalRepayment,
      outstanding: loan.outstanding,
      termDays: loan.termDays,
      dueDate: clampDateIso(loan.dueDate),
      createdAtLabel: clamp(loan.createdAt, 20),
      status: loan.status,
      schedule: loan.schedule.slice(0, 24),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistLoanUpdate(uid: string, loan: LoanApplication): Promise<void> {
  const id = sanitizeId(loan.id);
  const path = `users/${uid}/loanApplications/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'loanApplications', id), {
      outstanding: loan.outstanding,
      status: loan.status,
      schedule: loan.schedule.slice(0, 24),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistPasavuteCreate(uid: string, adv: PasavuteAdvanceRecord): Promise<void> {
  const id = sanitizeId(adv.id);
  const path = `users/${uid}/pasavuteAdvances/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'pasavuteAdvances', id), {
      id,
      ownerId: uid,
      kind: adv.kind,
      amountValue: adv.amountValue,
      label: clamp(adv.label, 120),
      serviceFee: adv.serviceFee,
      totalRepayment: adv.totalRepayment,
      timestamp: clamp(adv.timestamp, 32),
      status: adv.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistPasavuteRepaid(uid: string, advId: string): Promise<void> {
  const id = sanitizeId(advId);
  const path = `users/${uid}/pasavuteAdvances/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'pasavuteAdvances', id), {
      status: 'Repaid',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistNotificationCreate(uid: string, notif: NotificationItem): Promise<void> {
  const id = sanitizeId(notif.id);
  const path = `users/${uid}/notifications/${id}`;
  const ctaRouteName = routeNameFromScreen(notif.ctaRoute);
  try {
    await setDoc(doc(db, 'users', uid, 'notifications', id), {
      id,
      ownerId: uid,
      type: notif.type,
      dateGroup: clamp(notif.dateGroup, 40),
      title: clamp(notif.title, 140),
      preview: clamp(notif.preview, 240),
      fullBody: clamp(notif.fullBody, 1000),
      timestamp: clamp(notif.timestamp, 32),
      unread: notif.unread,
      ...(notif.ctaLabel ? { ctaLabel: clamp(notif.ctaLabel, 60) } : {}),
      ...(ctaRouteName ? { ctaRouteName } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistNotificationRead(uid: string, notifId: string): Promise<void> {
  const id = sanitizeId(notifId);
  const path = `users/${uid}/notifications/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', id), {
      unread: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistStandingOrderCreate(uid: string, order: ScheduledStandingOrder): Promise<void> {
  const id = sanitizeId(order.id);
  const path = `users/${uid}/standingOrders/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'standingOrders', id), {
      id,
      ownerId: uid,
      title: clamp(order.title, 120),
      recipient: clamp(order.recipient, 80),
      amount: order.amount,
      frequency: order.frequency,
      nextRun: clampDateIso(order.nextRun),
      active: order.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistStandingOrderToggle(uid: string, orderId: string, active: boolean): Promise<void> {
  const id = sanitizeId(orderId);
  const path = `users/${uid}/standingOrders/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'standingOrders', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistBundleShareCreate(uid: string, share: BundleShareRecord): Promise<void> {
  const id = sanitizeId(share.id);
  const path = `users/${uid}/bundleShares/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bundleShares', id), {
      id,
      ownerId: uid,
      bundleName: clamp(share.bundleName, 120),
      recipientPhone: clampPhone(share.recipientPhone),
      amountText: clamp(share.amountText, 32),
      timestamp: clamp(share.timestamp, 32),
      ref: sanitizeId(share.ref).slice(0, 32),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistIncidentCreate(uid: string, inc: IncidentReport): Promise<void> {
  const id = sanitizeId(inc.id);
  const path = `incidentReports/${id}`;
  try {
    await setDoc(doc(db, 'incidentReports', id), {
      id,
      ownerId: uid,
      reporterPhone: clampPhone(inc.reporterPhone),
      subject: clamp(inc.subject, 140),
      details: clamp(inc.details, 1000),
      timestamp: clamp(inc.timestamp, 32),
      status: 'Open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function persistIncidentStatusAdmin(incId: string, status: 'Open' | 'Resolved'): Promise<void> {
  const id = sanitizeId(incId);
  const path = `incidentReports/${id}`;
  try {
    await updateDoc(doc(db, 'incidentReports', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistAuditLogCreate(uid: string, log: AuditLogEntry): Promise<void> {
  const id = sanitizeId(log.id);
  const path = `auditLogs/${id}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      ownerId: uid,
      actorName: clamp(log.actorName, 120),
      actorRole: log.actorRole,
      action: clamp(log.action, 80),
      resource: clamp(log.resource, 160),
      timestamp: clamp(log.timestamp, 32),
      details: clamp(log.details, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function upsertGlobalDoc(colName: string, id: string, fields: Record<string, unknown>): Promise<void> {
  const safeId = sanitizeId(id);
  const path = `${colName}/${safeId}`;
  const ref = doc(db, colName, safeId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function persistBundleCatalogueAdmin(bundle: BundleOffer): Promise<void> {
  await upsertGlobalDoc('bundleCatalogue', bundle.id, {
    categoryId: bundle.categoryId,
    name: clamp(bundle.name, 100),
    allowanceText: clamp(bundle.allowanceText, 60),
    validity: clamp(bundle.validity, 40),
    price: bundle.price,
    description: clamp(bundle.description, 300),
    group: bundle.group,
    amountNumeric: bundle.amountNumeric,
    unit: bundle.unit,
    active: bundle.active,
    ...(typeof bundle.recommended === 'boolean' ? { recommended: bundle.recommended } : {}),
    ...(typeof bundle.popular === 'boolean' ? { popular: bundle.popular } : {}),
  });
}

export async function persistPaymentProviderAdmin(provider: PaymentProvider): Promise<void> {
  await upsertGlobalDoc('paymentProviders', provider.id, {
    name: clamp(provider.name, 100),
    categoryId: provider.categoryId,
    fee: provider.fee,
    referencePlaceholder: clamp(provider.referencePlaceholder, 80),
    integrationStatus: provider.integrationStatus,
    active: provider.active,
  });
}

export async function persistPromotionAdmin(promo: PromotionItem): Promise<void> {
  await upsertGlobalDoc('promotions', promo.id, {
    title: clamp(promo.title, 120),
    subtitle: clamp(promo.subtitle, 240),
    badgeText: clamp(promo.badgeText, 32),
    ctaLabel: clamp(promo.ctaLabel, 40),
    targetRouteName: routeNameFromScreen(promo.targetRoute) || 'buy-bundle',
    active: promo.active,
  });
}

export async function persistLoanOfferAdmin(offer: LoanOffer): Promise<void> {
  await upsertGlobalDoc('loanOffers', offer.id, {
    name: clamp(offer.name, 120),
    minAmount: offer.minAmount,
    maxAmount: offer.maxAmount,
    termDays: offer.termDays,
    interestPercent: offer.interestPercent,
    processingFee: offer.processingFee,
    active: offer.active,
  });
}

export async function persistAppSettingsAdmin(settings: AppSettings): Promise<void> {
  const path = 'appSettings/platform';
  const ref = doc(db, 'appSettings', 'platform');
  const payload = {
    maxBundleBeneficiaries: Math.min(10, Math.max(1, settings.maxBundleBeneficiaries)),
    savingsProductConfigured: settings.savingsProductConfigured,
    savingsProductName: clamp(settings.savingsProductName, 120),
    savingsAnnualRatePercent: settings.savingsAnnualRatePercent,
    maintenanceBanner: clamp(settings.maintenanceBanner, 240, ''),
    updatedAt: serverTimestamp(),
  };
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
