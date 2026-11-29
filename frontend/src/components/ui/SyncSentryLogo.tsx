import React from 'react';

export const SyncSentryLogo: React.FC<{ size?: number }> = ({ size = 30 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect x="1.5" y="1.5" width="33" height="33" rx="6" fill="#191D18" stroke="#30372D" strokeWidth="1.2" />
    {/* Left device branch */}
    <path d="M8 12H16L19 15" stroke="#A5C9C0" strokeWidth="1.75" strokeLinecap="round" />
    <circle cx="8" cy="12" r="2.2" fill="#A5C9C0" />
    {/* Right device branch */}
    <path d="M28 24H20L17 21" stroke="#A5C9C0" strokeWidth="1.75" strokeLinecap="round" />
    <circle cx="28" cy="24" r="2.2" fill="#A5C9C0" />
    {/* Central authoritative reconciliation node */}
    <path d="M18 11.5L23.5 18L18 24.5L12.5 18L18 11.5Z" fill="#272D25" stroke="#B5D67A" strokeWidth="1.75" />
    <circle cx="18" cy="18" r="2" fill="#B5D67A" />
  </svg>
);
