export type PrimaryTab = 'home' | 'wallet' | 'services';
export type AppWorkspaceMode = 'mobile' | 'admin';

export type BundleCategoryId =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'internet'
  | 'social'
  | 'voice'
  | 'sms'
  | 'mifi_router'
  | 'custom';

export type PaymentCategoryId =
  | 'electricity'
  | 'water'
  | 'television'
  | 'internet'
  | 'school_fees'
  | 'merchant'
  | 'government'
  | 'insurance'
  | 'other';

export type TransactionCategory =
  | 'money_received'
  | 'money_sent'
  | 'airtime_purchase'
  | 'bundle_purchase'
  | 'bill_payment'
  | 'cash_withdrawal'
  | 'merchant_payment'
  | 'savings'
  | 'loan';

export type TransactionStatus = 'Successful' | 'Pending' | 'Failed' | 'Reversed';

export type NotificationType =
  | 'incoming_money'
  | 'outgoing_money'
  | 'payment_receipt'
  | 'bundle_purchase'
  | 'promotion'
  | 'security_alert'
  | 'account_update';

export type ServiceId =
  | 'merchant-directory'
  | 'qr-payments'
  | 'airtime-sharing'
  | 'data-sharing'
  | 'yanga-tariffs'
  | 'pasavute-advance'
  | 'insurance-info'
  | 'standing-orders'
  | 'self-reversal'
  | 'promotions-rewards'
  | 'sim-management'
  | 'account-switching'
  | 'third-party-services'
  | 'biometric-setup'
  | 'pin-security'
  | 'fees-schedule';

export type ScreenRoute =
  | { name: 'tabs' }
  | { name: 'buy-bundle'; initialCategory?: BundleCategoryId }
  | { name: 'buy-airtime'; targetMode?: 'self' | 'other' }
  | { name: 'send-money'; initialProvider?: string }
  | { name: 'cash-out' }
  | { name: 'scan-pay' }
  | { name: 'payments'; initialCategory?: PaymentCategoryId }
  | { name: 'history' }
  | { name: 'savings' }
  | { name: 'lending' }
  | { name: 'bundle-sharing' }
  | { name: 'yanga' }
  | { name: 'pasavute' }
  | { name: 'accounts' }
  | { name: 'profile' }
  | { name: 'notifications' }
  | { name: 'monthly-usage' }
  | { name: 'all-bundles' }
  | { name: 'service-detail'; serviceId: ServiceId }
  | { name: 'admin' };

export interface ActiveBundle {
  id: string;
  group: 'DATA' | 'SOCIAL' | 'VOICE' | 'SMS';
  name: string;
  remainingText: string;
  usedPercent: number;
  expiresAtLabel: string;
  shareable: boolean;
  amountNumeric: number;
  unit: 'MB' | 'GB' | 'MIN' | 'SMS';
}

export interface MonthlyUsageRecord {
  month: string;
  generalDataGb: number;
  socialDataGb: number;
  voiceMinutes: number;
  smsCount: number;
  dailySeries: { day: string; generalGb: number; socialGb: number; voiceMin: number; sms: number }[];
}

export interface SimAccount {
  id: string;
  alias: string;
  holderName: string;
  initials: string;
  phoneNumber: string;
  deviceType: 'phone' | 'mifi' | 'router';
  category: 'my' | 'added' | 'managed';
  accountType: string;
  airtime: number;
  rewardPoints: number;
  activeBundles: ActiveBundle[];
  usageHistory: MonthlyUsageRecord[];
}

export interface BundleOffer {
  id: string;
  categoryId: BundleCategoryId;
  name: string;
  allowanceText: string;
  validity: string;
  price: number;
  description: string;
  group: 'DATA' | 'SOCIAL' | 'VOICE' | 'SMS';
  amountNumeric: number;
  unit: 'MB' | 'GB' | 'MIN' | 'SMS';
  recommended?: boolean;
  popular?: boolean;
  active: boolean;
}

export interface YangaOffer {
  id: string;
  name: string;
  allowanceText: string;
  normalPrice: number;
  offerPrice: number;
  discountPercent: number;
  validity: string;
  endsAtTimestamp: number;
  tag: string;
  active: boolean;
}

export interface DemoAgent {
  id: string;
  code: string;
  name: string;
  location: string;
  city: string;
  hours: string;
}

export interface DemoMerchant {
  id: string;
  code: string;
  name: string;
  category: string;
  location: string;
}

export interface PaymentProvider {
  id: string;
  name: string;
  categoryId: PaymentCategoryId;
  fee: number;
  referencePlaceholder: string;
  integrationStatus: 'DEMO' | 'COMING_SOON';
  active: boolean;
}

export interface SmsDispatchRecord {
  to: string;
  role: 'sender' | 'receiver';
  body: string;
  timestamp: string;
}

export interface TransactionRecord {
  id: string;
  idempotencyKey: string;
  ref: string;
  category: TransactionCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  amount: number;
  fee: number;
  direction: 'debit' | 'credit';
  timestamp: string;
  dateIso: string;
  recipient?: string;
  token?: string;
  status: TransactionStatus;
  isDemo: true;
  sourceAccount?: string;
  sourceName?: string;
  destinationName?: string;
  descriptionText?: string;
  smsMessages?: SmsDispatchRecord[];
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  createdAt: string;
}

export interface SavingsTransaction {
  id: string;
  goalId: string;
  goalName: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  timestamp: string;
  ref: string;
}

export interface LoanOffer {
  id: string;
  name: string;
  minAmount: number;
  maxAmount: number;
  termDays: number;
  interestPercent: number;
  processingFee: number;
  active: boolean;
}

export interface LoanApplication {
  id: string;
  offerName: string;
  principal: number;
  interestAndFees: number;
  totalRepayment: number;
  outstanding: number;
  termDays: number;
  dueDate: string;
  createdAt: string;
  status: 'Active' | 'Repaid';
  schedule: { installment: number; dueDate: string; amount: number; paid: boolean }[];
}

export interface PasavuteAdvanceRecord {
  id: string;
  kind: 'Airtime' | 'Data';
  amountValue: number;
  label: string;
  serviceFee: number;
  totalRepayment: number;
  timestamp: string;
  status: 'Outstanding' | 'Repaid';
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  dateGroup: string;
  title: string;
  preview: string;
  fullBody: string;
  timestamp: string;
  unread: boolean;
  ctaRoute?: ScreenRoute;
  ctaLabel?: string;
}

export interface PromotionItem {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaLabel: string;
  targetRoute: ScreenRoute;
  active: boolean;
}

export interface SavedBeneficiary {
  id: string;
  name: string;
  phoneNumber: string;
  channel: string;
  forBundleSharing: boolean;
}

export interface BundleShareRecord {
  id: string;
  bundleName: string;
  recipientPhone: string;
  amountText: string;
  timestamp: string;
  ref: string;
}

export interface ScheduledStandingOrder {
  id: string;
  title: string;
  recipient: string;
  amount: number;
  frequency: 'Weekly' | 'Monthly';
  nextRun: string;
  active: boolean;
}

export interface UserSession {
  id: string;
  deviceLabel: string;
  locationHint: string;
  lastActive: string;
  current: boolean;
}

export interface IncidentReport {
  id: string;
  reporterPhone: string;
  subject: string;
  details: string;
  timestamp: string;
  status: 'Open' | 'Resolved';
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: 'user' | 'admin';
  action: string;
  resource: string;
  timestamp: string;
  details: string;
}

export interface DemoUserSummary {
  id: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  role: 'user' | 'admin';
  status: 'Active' | 'Suspended';
  kycTier: string;
}

export interface AppSettings {
  maxBundleBeneficiaries: number;
  savingsProductConfigured: boolean;
  savingsProductName: string;
  savingsAnnualRatePercent: number;
  maintenanceBanner: string;
}

export interface AppState {
  currentUser: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    role: 'user' | 'admin';
    pinHash: string;
    pinSalt: string;
    biometricEnabled: boolean;
    privacyHideBalance: boolean;
    language: 'en' | 'ny';
    notificationPrefs: {
      transactions: boolean;
      promotions: boolean;
      securityAlerts: boolean;
    };
  };
  accounts: SimAccount[];
  activeAccountId: string;
  walletBalance: number;
  walletUnlocked: boolean;
  bundleCatalogue: BundleOffer[];
  yangaOffers: YangaOffer[];
  paymentProviders: PaymentProvider[];
  promotions: PromotionItem[];
  loanOffers: LoanOffer[];
  loanApplications: LoanApplication[];
  pasavuteEligibleLimit: number;
  pasavuteHistory: PasavuteAdvanceRecord[];
  savingsGoals: SavingsGoal[];
  savingsTransactions: SavingsTransaction[];
  transactions: TransactionRecord[];
  beneficiaries: SavedBeneficiary[];
  bundleShareHistory: BundleShareRecord[];
  standingOrders: ScheduledStandingOrder[];
  notifications: NotificationItem[];
  sessions: UserSession[];
  incidentReports: IncidentReport[];
  auditLogs: AuditLogEntry[];
  registeredUsers: DemoUserSummary[];
  settings: AppSettings;
  loggedOut: boolean;
}

export interface IphoneSmsBanner {
  id: string;
  senderTitle: string;
  preview: string;
  timeLabel: string;
  txRef?: string;
}

