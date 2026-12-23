import React from 'react';
import { WalletDirectoryEntry } from '../config/walletDirectory';

interface WalletBrandIconProps {
  entry: WalletDirectoryEntry;
  detectedIcon?: string;
  size?: number;
}

export const WalletBrandIcon: React.FC<WalletBrandIconProps> = ({
  entry,
  detectedIcon,
  size = 40,
}) => {
  if (detectedIcon) {
    return (
      <div
        className="rounded-xl overflow-hidden flex items-center justify-center shrink-0 border border-white/15 bg-white/[0.06] p-1.5"
        style={{ width: size, height: size }}
      >
        <img src={detectedIcon} alt={entry.name} className="w-full h-full object-contain" />
      </div>
    );
  }

  return (
    <div
      className="rounded-xl flex items-center justify-center shrink-0 relative overflow-hidden border"
      style={{
        width: size,
        height: size,
        borderColor: `${entry.accent}66`,
        background: `linear-gradient(135deg, ${entry.accent}28 0%, ${entry.accentSecondary}18 100%)`,
        boxShadow: `0 0 18px -6px ${entry.accent}88`,
      }}
    >
      <WalletGlyph id={entry.id} accent={entry.accent} secondary={entry.accentSecondary} />
    </div>
  );
};

const WalletGlyph: React.FC<{ id: string; accent: string; secondary: string }> = ({
  id,
  accent,
  secondary,
}) => {
  switch (id) {
    case 'metamask':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <polygon points="4,5 10,8 12,15 6,17" fill={accent} opacity="0.95" />
          <polygon points="20,5 14,8 12,15 18,17" fill={secondary} opacity="0.85" />
          <polygon points="10,8 14,8 12,19" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );
    case 'trust':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <path
            d="M12 3L5 6V11.5C5 16.2 8 19.8 12 21C16 19.8 19 16.2 19 11.5V6L12 3Z"
            stroke={secondary}
            strokeWidth="2.2"
            fill={`${accent}55`}
          />
        </svg>
      );
    case 'binance':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill={accent}>
          <path d="M12 3l3.2 3.2-1.8 1.8L12 6.6 10.6 8 8.8 6.2 12 3zm5.8 5.8L21 12l-3.2 3.2-1.8-1.8L17.4 12 16 10.6l1.8-1.8zM6.2 8.8L8 10.6 6.6 12 8 13.4l-1.8 1.8L3 12l3.2-3.2zm5.8 8.6l1.4-1.4 1.8 1.8L12 21l-3.2-3.2 1.8-1.8 1.4 1.4zM12 9.4L14.6 12 12 14.6 9.4 12 12 9.4z" />
        </svg>
      );
    case 'rabby':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <path
            d="M6 15c0-3.5 2.5-6 6-6h4a3 3 0 0 1 0 6h-2l-1 4h-3l.8-4H6z"
            fill={accent}
            stroke={secondary}
            strokeWidth="1.2"
          />
          <path d="M11 9L9 4m5 5l1-5" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'okx':
      return (
        <svg viewBox="0 0 24 24" className="w-5.5 h-5.5" fill={accent}>
          <rect x="4" y="4" width="6" height="6" rx="1" />
          <rect x="14" y="4" width="6" height="6" rx="1" />
          <rect x="9" y="9" width="6" height="6" rx="1" fill={secondary} />
          <rect x="4" y="14" width="6" height="6" rx="1" />
          <rect x="14" y="14" width="6" height="6" rx="1" />
        </svg>
      );
    case 'bybit':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <path d="M4 17V7h3v10H4zm6 0V7h3v4h4V7h3v10h-3v-3.5h-4V17h-3z" fill={accent} />
        </svg>
      );
    case 'bitget':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <path d="M6 8l5 4-5 4h4l5-4-5-4H6zm7 0l5 4-5 4" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'coinbase':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <circle cx="12" cy="12" r="8" fill={accent} />
          <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" fill="#FFFFFF" />
        </svg>
      );
    case 'walletconnect':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <path
            d="M5.5 9.5c3.6-3.4 9.4-3.4 13 0l.4.4-1.5 1.5-.3-.3c-2.8-2.6-7.4-2.6-10.2 0l-.3.3-1.5-1.5.4-.4zm11 5l-2 2-2.5-2.4-2.5 2.4-2-2 2.5-2.4 2 1.9 2-1.9 2.5 2.4z"
            fill={accent}
          />
        </svg>
      );
    case 'rainbow':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <path d="M4 17a8 8 0 0 1 16 0" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M7.5 17a4.5 4.5 0 0 1 9 0" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'phantom':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <path
            d="M12 4a7 7 0 0 0-7 7v5.5c0 1.2 1.4 1.8 2.2 1l1.6-1.5 1.5 1.5a1.5 1.5 0 0 0 2.1 0l1.5-1.5 1.6 1.5c.8.8 2.2.2 2.2-1V11a7 7 0 0 0-7-7z"
            fill={accent}
          />
          <circle cx="9.8" cy="10.8" r="1.1" fill="#030508" />
          <circle cx="14.2" cy="10.8" r="1.1" fill="#030508" />
        </svg>
      );
    case 'safepal':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
          <path d="M5 6h14l-3 5H9l5 4-3 4H5l3-5h7l-5-4 3-4z" fill={accent} />
        </svg>
      );
    default:
      return (
        <span
          className="font-display font-bold text-sm tracking-tight"
          style={{ color: '#FFFFFF' }}
        >
          {id === 'oneinch' ? '1I' : id === 'tokenpocket' ? 'TP' : id === 'brave' ? 'BR' : id === 'zerion' ? 'ZR' : id === 'mathwallet' ? 'MW' : id === 'ledger' ? 'LG' : id.slice(0, 2).toUpperCase()}
        </span>
      );
  }
};
