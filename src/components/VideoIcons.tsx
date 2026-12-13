import React from 'react';

/* ── Top Header & Status Icons ── */
export const SimCardOutlineIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 20 20" className={className} fill="none" aria-hidden="true">
    <path
      d="M5.5 2.5H12L15.5 6V16C15.5 16.83 14.83 17.5 14 17.5H5.5C4.67 17.5 4 16.83 4 16V4C4 3.17 4.67 2.5 5.5 2.5Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <rect
      x="6.8"
      y="8.8"
      width="6.4"
      height="5.4"
      rx="1"
      stroke="currentColor"
      strokeWidth="1.3"
    />
    <path d="M10 8.8V14.2M6.8 11.5H13.2" stroke="currentColor" strokeWidth="1.1" />
  </svg>
);

/* ── Bottom Navigation Icons (Matching video) ── */
export const NavHomeIcon: React.FC<{ active: boolean }> = ({ active }) => {
  const stroke = active ? '#2CA824' : '#111111';
  return (
    <svg viewBox="0 0 28 28" className="w-[22px] h-[22px]" fill="none" aria-hidden="true">
      <path
        d="M4.5 12.2L14 4.5L23.5 12.2V22.5C23.5 23.33 22.83 24 22 24H6C5.17 24 4.5 23.33 4.5 22.5V12.2Z"
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M11 24V17C11 16.17 11.67 15.5 12.5 15.5H15.5C16.33 15.5 17 16.17 17 17V24"
        stroke={stroke}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const NavWalletIcon: React.FC<{ active: boolean }> = ({ active }) => {
  const stroke = active ? '#2CA824' : '#111111';
  return (
    <svg viewBox="0 0 28 28" className="w-[22px] h-[22px]" fill="none" aria-hidden="true">
      {/* Hand icon cradling small card/wallet matching video Mpamba tab */}
      <path
        d="M4.5 18.5C4.5 16 6.5 14 9 14H19C21.5 14 23.5 16 23.5 18.5V20.5C23.5 21.6 22.6 22.5 21.5 22.5H6.5C5.4 22.5 4.5 21.6 4.5 18.5Z"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8 14V11.5C8 9.5 9.5 8 11.5 8H16.5C18.5 8 20 9.5 20 11.5V14"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="14" cy="17.5" r="1.5" fill={stroke} />
    </svg>
  );
};

export const NavServicesIcon: React.FC<{ active: boolean }> = ({ active }) => {
  const stroke = active ? '#2CA824' : '#111111';
  return (
    <svg viewBox="0 0 28 28" className="w-[22px] h-[22px]" fill="none" aria-hidden="true">
      {/* Four sparkle stars / services grid icon matching video Services tab */}
      <path
        d="M14 4.5V10.5M11 7.5H17"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M7 14.5L10 17.5L7 20.5M17 14.5L14 17.5L17 20.5"
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="5" y="5" width="7" height="7" rx="1.5" stroke={stroke} strokeWidth="1.7" />
      <rect x="16" y="5" width="7" height="7" rx="1.5" stroke={stroke} strokeWidth="1.7" />
      <rect x="5" y="16" width="7" height="7" rx="1.5" stroke={stroke} strokeWidth="1.7" />
      <rect x="16" y="16" width="7" height="7" rx="1.5" stroke={stroke} strokeWidth="1.7" />
    </svg>
  );
};

/* ── Quick Links Duotone Icons (Matching video exactly) ── */
export const BuyBundleDuotoneIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    {/* Wi-Fi arcs matching video Buy bundle icon */}
    <path
      d="M7 12.5C10 9.5 18 9.5 21 12.5"
      stroke="#111111"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M9.5 15.5C12 13 16 13 18.5 15.5"
      stroke="#111111"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <circle cx="14" cy="19.5" r="1.8" fill="#2CA824" />
  </svg>
);

export const SendMoneyDuotoneIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <path
      d="M21.5 6.5L5.5 13.2L12.5 16.5L15.5 23.5L21.5 6.5Z"
      stroke="#111111"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M12.5 16.5L21.5 6.5"
      stroke="#111111"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="18" r="4.2" fill="#2CA824" />
    <text
      x="16"
      y="19.8"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="6"
      fontWeight="800"
      fontFamily="system-ui, sans-serif"
    >
      K
    </text>
  </svg>
);

export const CashOutDuotoneIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    {/* ATM / Cash out icon: machine slot with card/bill being dispensed matching video */}
    <rect x="5.5" y="7.5" width="17" height="14" rx="2" stroke="#111111" strokeWidth="1.8" />
    <path d="M9 11.5H19" stroke="#111111" strokeWidth="1.8" strokeLinecap="round" />
    <rect x="10" y="15" width="8" height="6" rx="1" fill="#2CA824" />
    <circle cx="14" cy="18" r="1.2" fill="#FFFFFF" />
  </svg>
);

export const WalletQuickDuotoneIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    {/* Mpamba / Wallet pouch icon matching video */}
    <path
      d="M6 9.5H22V21C22 21.83 21.33 22.5 20.5 22.5H7.5C6.67 22.5 6 21.83 6 21V9.5Z"
      stroke="#111111"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M9 9.5V7C9 5.62 10.12 4.5 11.5 4.5H16.5C17.88 4.5 19 5.62 19 7V9.5"
      stroke="#111111"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <circle cx="14" cy="15.5" r="2.2" fill="#2CA824" />
  </svg>
);

export const ScanToPayDuotoneIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <path
      d="M6.5 10.2V7.6C6.5 6.99 6.99 6.5 7.6 6.5H10.2"
      stroke="#111111"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M17.8 6.5H20.4C21.01 6.5 21.5 6.99 21.5 7.6V10.2"
      stroke="#111111"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M6.5 17.8V20.4C6.5 21.01 6.99 21.5 7.6 21.5H10.2"
      stroke="#111111"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M17.8 21.5H20.4C21.01 21.5 21.5 21.01 21.5 20.4V17.8"
      stroke="#111111"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <rect x="9.8" y="9.8" width="3.2" height="3.2" rx="0.6" stroke="#111111" strokeWidth="1.4" />
    <rect x="15" y="9.8" width="3.2" height="3.2" rx="0.6" stroke="#111111" strokeWidth="1.4" />
    <rect x="9.8" y="15" width="3.2" height="3.2" rx="0.6" stroke="#111111" strokeWidth="1.4" />
    <rect x="15.3" y="15.3" width="2.6" height="2.6" rx="0.5" fill="#2CA824" />
    <path d="M5.5 14H22.5" stroke="#2CA824" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/* ── Home Cards Icons (Matching video) ── */
export const AirtimeSimCardIcon: React.FC<{ className?: string }> = ({
  className = 'w-11 h-12',
}) => (
  <svg viewBox="0 0 44 48" className={className} fill="none" aria-hidden="true">
    <path
      d="M10 6H27L35 14V39C35 41.2 33.2 43 31 43H10C7.8 43 6 41.2 6 39V10C6 7.8 7.8 6 10 6Z"
      fill="#FFFFFF"
      stroke="#2CA824"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <rect
      x="11.5"
      y="20"
      width="18"
      height="16"
      rx="2"
      stroke="#2CA824"
      strokeWidth="2"
    />
    <path
      d="M15.5 31V24.5M20.5 31V24.5M25.5 31V24.5M15.5 24.5H25.5"
      stroke="#2CA824"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const RewardEmblemIcon: React.FC<{ className?: string }> = ({
  className = 'w-16 h-12',
}) => (
  <svg viewBox="0 0 74 44" className={className} fill="none" aria-hidden="true">
    <text
      x="6"
      y="22"
      fill="#2CA824"
      fontSize="18"
      fontWeight="800"
      fontStyle="italic"
      fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      letterSpacing="-0.5"
    >
      Smile
    </text>
    <text
      x="12"
      y="34"
      fill="#2CA824"
      fontSize="9.5"
      fontWeight="700"
      fontFamily="DM Sans, system-ui, sans-serif"
    >
      Rewards
    </text>
    <path
      d="M8 38C22 44 42 42 54 34"
      stroke="#2CA824"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

export const AgentKioskBadgeIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <rect x="4" y="6" width="16" height="17" rx="2" fill="#F3F4F6" stroke="#374151" strokeWidth="1.6" />
    <path d="M4 10H20" stroke="#374151" strokeWidth="1.6" />
    <rect x="7" y="13" width="10" height="4.5" rx="0.8" fill="#FFFFFF" stroke="#374151" strokeWidth="1.2" />
    <path d="M9.5 19.5H14.5" stroke="#374151" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="20.5" cy="9.5" r="4.2" fill="#EF4444" />
    <path
      d="M20.5 7.5C19.6 7.5 18.8 8.2 18.8 9.2C18.8 10.6 20.5 12 20.5 12C20.5 12 22.2 10.6 22.2 9.2C22.2 8.2 21.4 7.5 20.5 7.5Z"
      fill="#FFFFFF"
    />
  </svg>
);

export const EmptyAlertsBubbleIcon: React.FC<{ className?: string }> = ({
  className = 'w-28 h-24',
}) => (
  <svg viewBox="0 0 120 92" className={className} fill="none" aria-hidden="true">
    <path
      d="M22 24C22 17.37 27.37 12 34 12H78C84.63 12 90 17.37 90 24V50C90 56.63 84.63 62 78 62H44L26 76V62H34C27.37 62 22 56.63 22 50V24Z"
      fill="#A3A3A3"
    />
    <path
      d="M48 30C48 25.58 51.58 22 56 22H94C98.42 22 102 25.58 102 30V48C102 52.42 98.42 56 94 56H72L58 66V56H56C51.58 56 48 52.42 48 48V30Z"
      fill="#D4D4D8"
      stroke="#F3F4F6"
      strokeWidth="2.5"
    />
    <circle cx="67" cy="39" r="3" fill="#71717A" />
    <circle cx="77" cy="39" r="3" fill="#71717A" />
    <circle cx="87" cy="39" r="3" fill="#71717A" />
    <circle cx="82" cy="70" r="14" fill="#737373" />
    <text
      x="82"
      y="75"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="14"
      fontWeight="700"
      fontFamily="system-ui, sans-serif"
    >
      0
    </text>
  </svg>
);
