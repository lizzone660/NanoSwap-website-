import React, { useState } from 'react';
import { NanoLogo } from './NanoLogo';

interface TokenAvatarProps {
  symbol: string;
  imageUrl?: string;
  accentColor?: string;
  size?: number;
  className?: string;
}

export const TokenAvatar: React.FC<TokenAvatarProps> = ({
  symbol,
  imageUrl,
  accentColor = '#00F5D4',
  size = 36,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div
        className={`relative rounded-xl overflow-hidden shrink-0 border border-white/15 bg-[#080C14] ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={imageUrl}
          alt={`${symbol} token`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (symbol === 'NANO') {
    return <NanoLogo size={size} className={className} />;
  }

  if (symbol === 'BNB') {
    return (
      <div
        className={`rounded-xl flex items-center justify-center shrink-0 border border-[#FFBE0B]/35 bg-[#1B1506] ${className}`}
        style={{ width: size, height: size }}
      >
        <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
          <path d="M12 2L7 7L8.8 8.8L12 5.6L15.2 8.8L17 7L12 2Z" fill="#FFBE0B" />
          <path d="M2 12L5.2 8.8L7 10.6L5.6 12L7 13.4L5.2 15.2L2 12Z" fill="#FFBE0B" />
          <path d="M22 12L18.8 8.8L17 10.6L18.4 12L17 13.4L18.8 15.2L22 12Z" fill="#FFBE0B" />
          <path d="M12 22L7 17L8.8 15.2L12 18.4L15.2 15.2L17 17L12 22Z" fill="#FFBE0B" />
          <path d="M12 8.5L15.5 12L12 15.5L8.5 12L12 8.5Z" fill="#FFBE0B" />
        </svg>
      </div>
    );
  }

  if (symbol === 'USDT') {
    return (
      <div
        className={`rounded-xl flex items-center justify-center shrink-0 border border-[#39FF14]/35 bg-[#071B0D] ${className}`}
        style={{ width: size, height: size }}
      >
        <span
          className="font-display font-bold text-[#39FF14]"
          style={{ fontSize: size * 0.48, lineHeight: 1 }}
        >
          ₮
        </span>
      </div>
    );
  }

  if (symbol === 'CAKE') {
    return (
      <div
        className={`rounded-xl flex items-center justify-center shrink-0 border border-[#9D4EDD]/40 bg-[#180B24] ${className}`}
        style={{ width: size, height: size }}
      >
        <span
          className="font-display font-bold text-[#C77DFF]"
          style={{ fontSize: size * 0.36, lineHeight: 1 }}
        >
          CK
        </span>
      </div>
    );
  }

  if (symbol === 'ETH') {
    return (
      <div
        className={`rounded-xl flex items-center justify-center shrink-0 border border-sky-400/35 bg-[#071324] ${className}`}
        style={{ width: size, height: size }}
      >
        <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
          <path d="M12 2L5 12.2L12 16.4L19 12.2L12 2Z" fill="#60A5FA" fillOpacity="0.9" />
          <path d="M12 17.8L5 13.6L12 22L19 13.6L12 17.8Z" fill="#93C5FD" fillOpacity="0.7" />
        </svg>
      </div>
    );
  }

  if (symbol === 'BTCB') {
    return (
      <div
        className={`rounded-xl flex items-center justify-center shrink-0 border border-amber-400/40 bg-[#1B1206] ${className}`}
        style={{ width: size, height: size }}
      >
        <span
          className="font-display font-bold text-amber-400"
          style={{ fontSize: size * 0.48, lineHeight: 1 }}
        >
          ₿
        </span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl flex items-center justify-center shrink-0 font-display font-bold border ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: `${accentColor}55`,
        background: `radial-gradient(circle at 30% 25%, ${accentColor}35, #080C14 82%)`,
        color: accentColor,
        fontSize: Math.max(11, size * 0.31),
      }}
    >
      {symbol.slice(0, 3)}
    </div>
  );
};
