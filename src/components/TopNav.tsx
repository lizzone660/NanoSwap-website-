import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  Briefcase,
  CandlestickChart,
  Code2,
  Droplets,
  Flame,
  Fuel,
  Globe,
  HelpCircle,
  Keyboard,
  Menu,
  Moon,
  Rocket,
  Search,
  Sparkles,
  Star,
  Vault,
  Volume2,
  VolumeX,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { getRankFromXp, useNanoSwap } from '../context/NanoSwapContext';
import { AppLanguage, LANGUAGE_OPTIONS } from '../i18n/translations';
import { GasSpeed, NavPage } from '../types/nanoswap';
import { NanoLogo } from './NanoLogo';

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: React.ReactNode }> = [
  { id: 'swap', label: 'Swap', icon: <ArrowLeftRight className="w-4 h-4" /> },
  { id: 'pro-trade', label: 'Pro Trade', icon: <CandlestickChart className="w-4 h-4" /> },
  { id: 'launchpad', label: 'Launchpad', icon: <Rocket className="w-4 h-4" /> },
  { id: 'pools', label: 'Pools', icon: <Droplets className="w-4 h-4" /> },
  { id: 'tools', label: 'Tools', icon: <Wrench className="w-4 h-4" /> },
  { id: 'treasury', label: 'Treasury', icon: <Vault className="w-4 h-4" /> },
];

export const TopNav: React.FC = () => {
  const {
    activePage,
    setActivePage,
    navigateToLaunchCreator,
    setWalletModalOpen,
    setContractsModalOpen,
    setWatchlistOpen,
    setPortfolioOpen,
    setAlertsModalOpen,
    setOnboardingOpen,
    setShortcutsOpen,
    setDocsModalOpen,
    setSearchModalOpen,
    themeMode,
    toggleThemeMode,
    soundEnabled,
    toggleSoundEnabled,
    gasSpeed,
    setGasSpeed,
    language,
    setLanguage,
    t,
    wallet,
    switchNetwork,
    activities,
    promoTokensRemaining,
    protocolSettings,
    gasGwei,
    whaleAlertActive,
    alerts,
    watchlist,
    importCustomToken,
  } = useNanoSwap();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [gasPopoverOpen, setGasPopoverOpen] = useState(false);
  const [contractQuery, setContractQuery] = useState('');
  const [contractSearchBusy, setContractSearchBusy] = useState(false);

  const navLabelMap: Record<NavPage, string> = {
    swap: t.navSwap,
    'pro-trade': t.navProTrade,
    launchpad: t.navLaunchpad,
    pools: t.navPools,
    tools: t.navTools,
    treasury: t.navTreasury,
  };

  const tickerItems = activities.slice(0, 12);
  const rank = getRankFromXp(wallet.xp);

  const handleNav = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const handleContractSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^0x[a-fA-F0-9]{40}$/.test(contractQuery.trim())) return;
    setContractSearchBusy(true);
    try {
      const token = await importCustomToken(contractQuery.trim());
      if (token) { setActivePage('swap'); setContractQuery(''); }
    } finally { setContractSearchBusy(false); }
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Live Trade & Whale Alert Ticker Tape (Feature 3) */}
      <div
        className={`w-full overflow-hidden border-b h-8 flex items-center transition-colors ${
          whaleAlertActive
            ? 'bg-[#261805] border-[#FFBE0B]/60 animate-whale-pulse'
            : 'bg-[#04070D]/95 border-[#00F5D4]/15'
        }`}
      >
        {tickerItems.length === 0 ? (
          <div className="w-full px-4 flex items-center justify-center gap-3 text-[11px] font-mono-num text-slate-300">
            <span className="text-[#00F5D4] font-semibold">BNB SMART CHAIN LIVE</span>
            <span className="text-slate-600">·</span>
            <span>Synced to DexScreener, GeckoTerminal &amp; PancakeSwap V2 Router</span>
            <span className="hidden sm:inline text-slate-600">·</span>
            <span className="hidden sm:inline text-[#39FF14]">0.00% Stablecoin Swaps · 0.10% Standard</span>
          </div>
        ) : (
          <div className="animate-ticker flex items-center gap-8 text-[11px] font-mono-num whitespace-nowrap">
            {[...tickerItems, ...tickerItems].map((ev, idx) => {
              const colorClass = {
                cyan: 'text-[#00F5D4]',
                green: 'text-[#39FF14]',
                violet: 'text-[#C77DFF]',
                amber: 'text-[#FFBE0B]',
                crimson: 'text-rose-400',
              }[ev.accent];
              return (
                <div key={`${ev.id}-${idx}`} className="flex items-center gap-2 shrink-0">
                  <span className={`font-semibold ${colorClass}`}>
                    {ev.isWhale ? 'WHALE' : ev.type.replace('_', ' ')}
                  </span>
                  <span className="text-slate-300">{ev.summary}</span>
                  <span className="text-white font-semibold">{ev.amountText}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Glassmorphic Navbar */}
      <div className="bg-[#05080F]/84 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand + Nav */}
          <div className="flex items-center gap-5 shrink-0">
            <button
              onClick={() => handleNav('swap')}
              className="flex items-center gap-2.5 shrink-0 whitespace-nowrap focus:outline-none"
            >
              <NanoLogo size={32} />
              <span className="font-display font-bold text-xl tracking-tight text-white">
                Nano<span className="text-[#00F5D4]">Swap</span>
              </span>
            </button>

            <nav className="hidden lg:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`relative px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                      isActive
                        ? 'text-[#00F5D4] bg-[#00F5D4]/10'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    {item.icon}
                    <span>{navLabelMap[item.id]}</span>
                    {isActive && (
                      <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-[#00F5D4] to-[#39FF14] shadow-[0_0_8px_#00F5D4]" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right HUD Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <form onSubmit={handleContractSearch} className="hidden md:flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#00F5D4]" />
              <input aria-label="Search by contract address" value={contractQuery} onChange={e => setContractQuery(e.target.value)} placeholder="Paste 0x contract address" className="w-36 bg-transparent text-[10px] text-white outline-none placeholder:text-slate-500 xl:w-44" />
              <button type="submit" disabled={contractSearchBusy || !contractQuery.trim()} className="text-[10px] font-semibold text-[#00F5D4] disabled:opacity-40">{contractSearchBusy ? '…' : 'GO'}</button>
            </form>

            {/* Global Search (/) */}
            <button
              onClick={() => setSearchModalOpen(true)}
              className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0 transition-colors"
              title="Search tokens or paste BEP-20 address (/)"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
              <kbd className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-white/10 text-slate-300">/</kbd>
            </button>

            {/* 200 Free Curve Promo Trigger */}
            <button
              onClick={navigateToLaunchCreator}
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#39FF14]/35 bg-[#39FF14]/10 text-[#39FF14] text-xs font-mono-num whitespace-nowrap shrink-0 hover:bg-[#39FF14]/18 transition-colors"
              title="$0.00 FREE Forever creation · 0.00% curve fee for first 200 tokens (then 0.25%) · $1.50 USDT promo graduation"
            >
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>
                {promoTokensRemaining}/{protocolSettings.promoMaxTokens} 0% CURVE
              </span>
            </button>

            {/* Gas Tracker & Speed Selector (Feature 15) */}
            <div className="relative hidden md:block">
              <button
                onClick={() => setGasPopoverOpen((v) => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-mono-num text-slate-300 whitespace-nowrap"
              >
                <Fuel className="w-3.5 h-3.5 text-[#00F5D4]" />
                <span>{gasGwei} Gwei</span>
                <span className="text-[10px] uppercase text-[#FFBE0B] font-bold">{gasSpeed === 'turbo' ? 'TURBO' : gasSpeed === 'fast' ? 'FAST' : 'STD'}</span>
              </button>
              {gasPopoverOpen && (
                <div className="absolute right-0 mt-2 w-56 glass-panel-cyan rounded-2xl p-3 space-y-2 z-50">
                  <p className="text-[11px] font-semibold text-slate-300">Execution Speed</p>
                  {(
                    [
                      { id: 'standard', label: 'Standard', desc: '1.0x Gwei · Normal BSC' },
                      { id: 'fast', label: 'Fast', desc: '1.3x Gwei · Priority' },
                      { id: 'turbo', label: 'Turbo Sniper', desc: '2.1x Gwei · Front-Block' },
                    ] as Array<{ id: GasSpeed; label: string; desc: string }>
                  ).map((sp) => (
                    <button
                      key={sp.id}
                      onClick={() => {
                        setGasSpeed(sp.id);
                        setGasPopoverOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors ${
                        gasSpeed === sp.id
                          ? 'border-[#00F5D4]/55 bg-[#00F5D4]/15 text-white'
                          : 'border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/[0.07]'
                      }`}
                    >
                      <span className="font-semibold block">{sp.label}</span>
                      <span className="text-[10px] text-slate-400">{sp.desc}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Utility Icon Strip */}
            <button
              onClick={() => setWatchlistOpen(true)}
              className="relative p-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-[#FFBE0B] transition-colors"
              title="Watchlist (W)"
              aria-label="Open watchlist"
            >
              <Star className="w-4 h-4" />
              {watchlist.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FFBE0B] text-[#030508] text-[9px] font-bold flex items-center justify-center">
                  {watchlist.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setPortfolioOpen(true)}
              className="hidden sm:flex p-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-[#00F5D4] transition-colors"
              title="Portfolio & Positions (P)"
              aria-label="Open portfolio"
            >
              <Briefcase className="w-4 h-4" />
            </button>

            <button
              onClick={() => setAlertsModalOpen(true)}
              className="relative hidden sm:flex p-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-[#00F5D4] transition-colors"
              title="Price & Curve Alerts"
              aria-label="Price alerts"
            >
              <Bell className="w-4 h-4" />
              {alerts.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#00F5D4] text-[#030508] text-[9px] font-bold flex items-center justify-center">
                  {alerts.length}
                </span>
              )}
            </button>

            {/* Theme Intensity (Feature 25) */}
            <button
              onClick={toggleThemeMode}
              className="hidden xl:flex p-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors"
              title={`Theme: ${themeMode === 'neon' ? 'Ultra Neon LED' : 'Stealth Dark'}`}
              aria-label="Toggle theme intensity"
            >
              {themeMode === 'neon' ? <Sparkles className="w-4 h-4 text-[#00F5D4]" /> : <Moon className="w-4 h-4 text-slate-300" />}
            </button>

            {/* Sound FX Toggle (Feature 25) */}
            <button
              onClick={toggleSoundEnabled}
              className="hidden xl:flex p-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors"
              title={soundEnabled ? 'Sound FX: ON' : 'Sound FX: OFF'}
              aria-label="Toggle sound effects"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#39FF14]" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>

            <button
              onClick={() => setOnboardingOpen(true)}
              className="hidden xl:flex p-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors"
              title="How It Works & 200 Promo"
              aria-label="How it works"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              onClick={() => setShortcutsOpen(true)}
              className="hidden xl:flex p-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors"
              title="Keyboard Shortcuts (?)"
              aria-label="Keyboard shortcuts"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            <button
              onClick={() => setDocsModalOpen(true)}
              className="hidden sm:flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#00F5D4]/30 bg-[#00F5D4]/10 text-[#00F5D4] hover:bg-[#00F5D4]/20 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              title="Tokenomics & Protocol Mechanics Docs"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">{t.navDocs}</span>
            </button>

            {/* Multi-Language Switcher (EN / SW / ZH / ES) */}
            <label className="hidden md:flex items-center gap-1 px-2 py-1.5 rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 hover:border-[#00F5D4]/40 transition-colors">
              <Globe className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
              <select
                aria-label="Select language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="bg-transparent text-[11px] font-mono-num font-bold text-white focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code} className="bg-[#080C14] text-white">
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              onClick={() => setContractsModalOpen(true)}
              className="hidden sm:flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#9D4EDD]/40 bg-[#9D4EDD]/12 text-[#E0AAFF] hover:bg-[#9D4EDD]/20 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              title="View Solidity Smart Contracts"
            >
              <Code2 className="w-3.5 h-3.5" />
            </button>

            {/* Network Status Badge + 1-Click BSC Switch */}
            {wallet.connected && (
              <button
                onClick={() => switchNetwork(wallet.chainId === 56 ? 97 : 56)}
                className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-mono-num whitespace-nowrap shrink-0 transition-colors ${
                  wallet.chainId === 56
                    ? 'border-[#39FF14]/40 bg-[#39FF14]/10 text-[#39FF14]'
                    : wallet.chainId === 97
                    ? 'border-[#FFBE0B]/45 bg-[#FFBE0B]/12 text-[#FFBE0B]'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                }`}
                title="Click to switch between BSC Mainnet (56) and BSC Testnet (97)"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    wallet.chainId === 56 ? 'bg-[#39FF14]' : wallet.chainId === 97 ? 'bg-[#FFBE0B]' : 'bg-rose-400'
                  }`}
                />
                <span>
                  {wallet.chainId === 56 ? 'BSC' : wallet.chainId === 97 ? 'BSC Test' : 'Wrong Net'}
                </span>
              </button>
            )}

            {/* Connect Wallet Button + Live BNB Balance */}
            <button
              onClick={() => setWalletModalOpen(true)}
              className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                wallet.connected
                  ? 'border border-[#00F5D4]/45 bg-[#00F5D4]/12 text-white hover:bg-[#00F5D4]/20'
                  : 'led-btn-primary'
              }`}
            >
              <Wallet className={`w-4 h-4 ${wallet.connected ? 'text-[#00F5D4]' : 'text-[#030508]'}`} />
              {wallet.connected ? (
                <>
                  <span className="hidden md:inline font-mono-num text-[#39FF14]">
                    {(wallet.balances.BNB ?? 0).toFixed(3)} BNB
                  </span>
                  <span className="font-mono-num">
                    {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
                  </span>
                  <span
                    className="hidden 2xl:inline text-[10px] font-mono-num font-bold"
                    style={{ color: rank.color }}
                  >
                    {rank.tier.split('-')[0]}
                  </span>
                </>
              ) : (
                <span>{t.connectWallet}</span>
              )}
            </button>

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-white/10 bg-white/[0.04] text-slate-200"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#05080F]/98 px-4 py-3 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium border ${
                    activePage === item.id
                      ? 'bg-[#00F5D4]/12 text-[#00F5D4] border-[#00F5D4]/30'
                      : 'text-slate-300 border-white/10 bg-white/[0.02]'
                  }`}
                >
                  {item.icon}
                  {navLabelMap[item.id]}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/10">
              <button
                onClick={() => { setPortfolioOpen(true); setMobileMenuOpen(false); }}
                className="py-2 rounded-xl bg-white/[0.05] text-xs text-slate-200"
              >
                Portfolio
              </button>
              <button
                onClick={() => { setAlertsModalOpen(true); setMobileMenuOpen(false); }}
                className="py-2 rounded-xl bg-white/[0.05] text-xs text-slate-200"
              >
                Alerts
              </button>
              <button
                onClick={() => { setDocsModalOpen(true); setMobileMenuOpen(false); }}
                className="py-2 rounded-xl bg-[#00F5D4]/15 text-xs text-[#00F5D4] font-semibold"
              >
                {t.navDocs}
              </button>
              <button
                onClick={() => { setContractsModalOpen(true); setMobileMenuOpen(false); }}
                className="py-2 rounded-xl bg-[#9D4EDD]/20 text-xs text-[#E0AAFF]"
              >
                Contracts
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/10">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLanguage(opt.code)}
                  className={`py-1.5 rounded-xl text-xs font-mono-num font-bold border ${
                    language === opt.code
                      ? 'border-[#00F5D4] bg-[#00F5D4]/15 text-[#00F5D4]'
                      : 'border-white/10 bg-white/[0.02] text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
