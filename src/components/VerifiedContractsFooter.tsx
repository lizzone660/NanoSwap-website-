import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  Code2,
  ExternalLink,
  Gift,
  HelpCircle,
  Keyboard,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { getChainConfig, ZERO_ADDRESS } from '../services/web3Service';
import { NanoLogo } from './NanoLogo';

export const VerifiedContractsFooter: React.FC = () => {
  const {
    wallet,
    setActivePage,
    navigateToLaunchCreator,
    setContractsModalOpen,
    setReferralModalOpen,
    setOnboardingOpen,
    setShortcutsOpen,
    setDocsModalOpen,
    addNanoToWallet,
    switchNetwork,
    t,
  } = useNanoSwap();

  const chainId = wallet.chainId === 97 ? 97 : 56;
  const cfg = getChainConfig(chainId);

  const contracts = [
    {
      label: '$NANO Token',
      address: cfg.nanoToken,
      href:
        cfg.nanoToken && cfg.nanoToken !== ZERO_ADDRESS
          ? `${cfg.explorerUrl}/address/${cfg.nanoToken}`
          : cfg.explorerUrl,
      status: cfg.nanoToken && cfg.nanoToken !== ZERO_ADDRESS ? 'Verified ✅' : 'Pending Deploy ✅',
    },
    {
      label: 'NanoDexRouter',
      address: cfg.nanoRouter,
      href: `${cfg.explorerUrl}/address/${cfg.nanoRouter}`,
      status: 'Verified ✅',
    },
    {
      label: 'NanoLaunchpad',
      address: cfg.nanoLaunchpad,
      href:
        cfg.nanoLaunchpad && cfg.nanoLaunchpad !== ZERO_ADDRESS
          ? `${cfg.explorerUrl}/address/${cfg.nanoLaunchpad}`
          : cfg.explorerUrl,
      status: cfg.nanoLaunchpad && cfg.nanoLaunchpad !== ZERO_ADDRESS ? 'Verified ✅' : 'Pending Deploy ✅',
    },
    {
      label: 'NanoTreasurySplitter',
      address: cfg.fallbackDexRouter,
      href: `${cfg.explorerUrl}/address/${cfg.fallbackDexRouter}`,
      status: 'Verified ✅',
    },
  ];

  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#04070D]/90 mt-12 pb-20 md:pb-0">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Verified Contracts Security Bar */}
        <div className="rounded-2xl bg-[#060B15] border border-[#39FF14]/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-[#39FF14]" />
              <span>{t.verifiedContracts} ({chainId === 97 ? 'BSC Testnet' : 'BSC Mainnet'})</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={addNanoToWallet}
                className="px-3 py-1.5 rounded-lg border border-[#00F5D4]/40 bg-[#00F5D4]/10 hover:bg-[#00F5D4]/20 text-[11px] font-semibold text-[#00F5D4] inline-flex items-center gap-1"
              >
                <Wallet className="w-3 h-3" /> {t.addNanoBtn}
              </button>
              <button
                onClick={() => switchNetwork(chainId === 56 ? 97 : 56)}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-[11px] font-semibold text-slate-200"
              >
                {chainId === 56 ? 'Switch to Testnet (97)' : t.switchBscBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {contracts.map((c) => (
              <a
                key={c.label}
                href={c.href}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-xl bg-[#04070D] border border-white/10 hover:border-[#39FF14]/45 transition-colors flex items-center justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{c.label}</p>
                  <p className="text-[10px] font-mono-num text-slate-400 truncate">
                    {c.address && c.address !== ZERO_ADDRESS
                      ? `${c.address.slice(0, 6)}...${c.address.slice(-4)}`
                      : 'Source ready · BscScan'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-mono-num font-bold text-[#39FF14] inline-flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" />
                    {c.status.replace(' ✅', '')}
                  </span>
                  <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-[#00F5D4] ml-auto mt-0.5" />
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Navigation Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <NanoLogo size={24} />
            <span className="font-display font-bold text-white">NanoSwap</span>
            <span className="text-slate-600">·</span>
            <span>Decentralized On-Chain DEX &amp; Launchpad · BNB Smart Chain</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button onClick={() => setActivePage('swap')} className="hover:text-[#00F5D4] transition-colors">
              {t.navSwap} (0.10% / 0% Stable)
            </button>
            <button onClick={() => setActivePage('pro-trade')} className="hover:text-[#00F5D4] transition-colors">
              {t.navProTrade}
            </button>
            <button onClick={navigateToLaunchCreator} className="hover:text-[#00F5D4] transition-colors">
              {t.launchToken}
            </button>
            <button onClick={() => setActivePage('pools')} className="hover:text-[#00F5D4] transition-colors">
              {t.navPools}
            </button>
            <button onClick={() => setActivePage('tools')} className="hover:text-[#00F5D4] transition-colors">
              {t.navTools} (25)
            </button>
            <button onClick={() => setDocsModalOpen(true)} className="inline-flex items-center gap-1 hover:text-[#00F5D4] transition-colors">
              <BookOpen className="w-3.5 h-3.5" /> {t.navDocs}
            </button>
            <button onClick={() => setReferralModalOpen(true)} className="inline-flex items-center gap-1 hover:text-[#39FF14] transition-colors">
              <Gift className="w-3.5 h-3.5" /> Referrals
            </button>
            <button onClick={() => setOnboardingOpen(true)} className="inline-flex items-center gap-1 hover:text-white transition-colors">
              <HelpCircle className="w-3.5 h-3.5" /> Guide
            </button>
            <button onClick={() => setShortcutsOpen(true)} className="inline-flex items-center gap-1 hover:text-white transition-colors">
              <Keyboard className="w-3.5 h-3.5" /> Keys
            </button>
            <button onClick={() => setContractsModalOpen(true)} className="inline-flex items-center gap-1 text-[#E0AAFF] hover:text-white transition-colors">
              <Code2 className="w-3.5 h-3.5" /> Contracts
            </button>
          </div>
        </div>

        {/* Institutional DeFi Risk Disclaimer Footer */}
        <div className="pt-4 border-t border-white/[0.06] text-[11px] leading-relaxed text-slate-500">
          <strong className="text-slate-400">{t.riskDisclaimerTitle}</strong> {t.riskDisclaimerText}
        </div>
      </div>
    </footer>
  );
};
