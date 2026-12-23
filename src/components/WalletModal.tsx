import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Gift,
  LogOut,
  RefreshCw,
  Search,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { getRankFromXp, useNanoSwap } from '../context/NanoSwapContext';
import { matchDiscoveredWallet, SupportedChainId } from '../services/web3Service';
import {
  buildWalletConnectUri,
  getDappDeepLink,
  isMobileBrowser,
  WALLET_DIRECTORY,
  WalletDirectoryEntry,
} from '../config/walletDirectory';
import { WalletBrandIcon } from './WalletBrandIcon';

export const WalletModal: React.FC = () => {
  const {
    walletModalOpen,
    setWalletModalOpen,
    setPortfolioOpen,
    setReferralModalOpen,
    wallet,
    discoveredWallets,
    refreshDiscoveredWallets,
    connectRealWallet,
    switchNetwork,
    disconnectWallet,
    balancesLoading,
    refreshOnChainBalances,
    protocolSettings,
    pushToast,
  } = useNanoSwap();

  const [copied, setCopied] = useState(false);
  const [uriCopied, setUriCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMoreExpanded, setShowMoreExpanded] = useState(true);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [fallbackEntry, setFallbackEntry] = useState<WalletDirectoryEntry | null>(null);

  const rank = getRankFromXp(wallet.xp);
  const xpPct = Math.min(100, (wallet.xp / rank.nextXp) * 100);
  const isSupportedChain = wallet.chainId === 56 || wallet.chainId === 97;

  const filteredWallets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return WALLET_DIRECTORY;
    return WALLET_DIRECTORY.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.tagline.toLowerCase().includes(q) ||
        w.id.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const popularWallets = useMemo(
    () => filteredWallets.filter((w) => w.category === 'popular'),
    [filteredWallets]
  );
  const moreWallets = useMemo(
    () => filteredWallets.filter((w) => w.category === 'more'),
    [filteredWallets]
  );

  const installedCount = useMemo(
    () => WALLET_DIRECTORY.filter((entry) => Boolean(matchDiscoveredWallet(entry, discoveredWallets))).length,
    [discoveredWallets]
  );

  const handleClose = () => {
    setFallbackEntry(null);
    setWalletModalOpen(false);
  };

  const handleCopyAddress = () => {
    navigator.clipboard?.writeText(wallet.address);
    setCopied(true);
    pushToast({ title: 'Address Copied', description: wallet.address, variant: 'info' });
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSelectWallet = async (entry: WalletDirectoryEntry) => {
    // Step 1: Check EIP-6963 / window.ethereum injected provider
    const matched = matchDiscoveredWallet(entry, discoveredWallets);
    if (matched) {
      setConnectingId(entry.id);
      try {
        await connectRealWallet(matched);
        setFallbackEntry(null);
      } finally {
        setConnectingId(null);
      }
      return;
    }

    // Step 2: Mobile browser deep-link handoff
    const mobile = isMobileBrowser();
    const deepLink = getDappDeepLink(entry);
    if (mobile && deepLink && !entry.isWalletConnect) {
      pushToast({
        title: `Opening ${entry.name}...`,
        description: `Approve the connection inside your ${entry.name} app.`,
        variant: 'info',
      });
      setFallbackEntry(entry);
      window.location.href = deepLink;
      return;
    }

    // Step 3: Desktop PC & extension not installed -> show integrated QR + Download panel
    setFallbackEntry(entry);
  };

  const explorerAddressUrl =
    wallet.chainId === 97
      ? `https://testnet.bscscan.com/address/${wallet.address}`
      : `https://bscscan.com/address/${wallet.address}`;

  const renderWalletTile = (entry: WalletDirectoryEntry) => {
    const matched = matchDiscoveredWallet(entry, discoveredWallets);
    const isInstalled = Boolean(matched);
    const isBusy = connectingId === entry.id;
    const isActive =
      wallet.connected &&
      matched &&
      (wallet.provider === (matched.rdns || matched.name) || wallet.providerName === matched.name);

    return (
      <button
        key={entry.id}
        disabled={isBusy}
        onClick={() => handleSelectWallet(entry)}
        className={`group relative flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
          isActive
            ? 'border-[#39FF14]/60 bg-[#39FF14]/10 shadow-[0_0_20px_-8px_#39FF14]'
            : isInstalled
            ? 'border-[#00F5D4]/45 bg-[#00F5D4]/[0.07] hover:bg-[#00F5D4]/[0.13]'
            : 'border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.06]'
        }`}
      >
        <WalletBrandIcon entry={entry} detectedIcon={matched?.icon} size={38} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-semibold text-white truncate">{entry.name}</p>
          </div>
          <p className="text-[11px] text-slate-400 truncate mt-0.5">
            {isBusy ? 'Confirm in wallet...' : isActive ? 'Connected' : entry.tagline}
          </p>
        </div>
        {isInstalled && (
          <span
            className="shrink-0 text-[10px] font-mono-num font-bold text-[#39FF14] flex items-center gap-1"
            title="Detected in your browser"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#39FF14] shadow-[0_0_6px_#39FF14]" />
            Installed
          </span>
        )}
        {!isInstalled && entry.isWalletConnect && (
          <span className="shrink-0 text-[10px] font-mono-num text-[#38BDF8]">300+</span>
        )}
      </button>
    );
  };

  const fallbackWcUri = fallbackEntry ? buildWalletConnectUri(fallbackEntry.id) : '';
  const fallbackDeepLink = fallbackEntry ? getDappDeepLink(fallbackEntry) : null;

  return (
    <AnimatePresence>
      {walletModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#020408]/82 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl glass-panel-cyan p-5 sm:p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                {fallbackEntry ? (
                  <button
                    onClick={() => setFallbackEntry(null)}
                    className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 flex items-center justify-center text-white shrink-0"
                    aria-label="Back to wallet list"
                  >
                    <ArrowLeft className="w-4.5 h-4.5" />
                  </button>
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/35 flex items-center justify-center shrink-0">
                    <Wallet className="w-4.5 h-4.5 text-[#00F5D4]" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-lg sm:text-xl text-white truncate">
                    {fallbackEntry
                      ? `Connect ${fallbackEntry.name}`
                      : wallet.connected
                      ? 'Universal On-Chain Wallet'
                      : 'Connect Web3 Wallet'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {fallbackEntry
                      ? 'Scan QR on mobile or install the official extension'
                      : `${WALLET_DIRECTORY.length} Wallets · EIP-6963 · BNB Smart Chain (56 / 97)`}
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
                aria-label="Close wallet modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ===== SUB-PANEL: QR CODE & OFFICIAL DOWNLOAD FALLBACK ===== */}
            {fallbackEntry ? (
              <div className="space-y-5 py-1">
                <div className="flex flex-col sm:flex-row items-center gap-5 p-5 rounded-2xl bg-[#050912] border border-[#00F5D4]/30">
                  <div className="p-3.5 rounded-2xl bg-white shadow-[0_0_28px_-6px_rgba(0,245,212,0.55)] shrink-0">
                    <QRCodeSVG
                      value={fallbackWcUri}
                      size={168}
                      bgColor="#FFFFFF"
                      fgColor="#050912"
                      level="M"
                    />
                  </div>
                  <div className="flex-1 space-y-3 text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2.5">
                      <WalletBrandIcon entry={fallbackEntry} size={36} />
                      <div>
                        <p className="font-display font-bold text-base text-white">
                          Scan with {fallbackEntry.name} on your Phone
                        </p>
                        <p className="text-xs text-slate-400">WalletConnect v2 Instant Pairing</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Open <strong>{fallbackEntry.name}</strong> on your phone, tap the QR scanner icon, and scan this code to connect directly to NanoSwap on BNB Smart Chain.
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(fallbackWcUri);
                          setUriCopied(true);
                          pushToast({
                            title: 'Pairing URI Copied',
                            description: `Paste inside ${fallbackEntry.name} WalletConnect input.`,
                            variant: 'success',
                          });
                          setTimeout(() => setUriCopied(false), 1800);
                        }}
                        className="px-3.5 py-2 rounded-xl border border-[#00F5D4]/40 bg-[#00F5D4]/10 hover:bg-[#00F5D4]/20 text-xs font-semibold text-[#00F5D4] inline-flex items-center gap-1.5"
                      >
                        {uriCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {uriCopied ? 'Copied URI' : 'Copy WC URI'}
                      </button>
                      {fallbackDeepLink && !fallbackEntry.isWalletConnect && (
                        <a
                          href={fallbackDeepLink}
                          className="px-3.5 py-2 rounded-xl border border-[#39FF14]/40 bg-[#39FF14]/12 hover:bg-[#39FF14]/20 text-xs font-semibold text-[#39FF14] inline-flex items-center gap-1.5"
                        >
                          <Smartphone className="w-3.5 h-3.5" /> Open Mobile App
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Direct Download / Web Portal CTA */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <a
                    href={fallbackEntry.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 led-btn-primary py-3 px-4 rounded-2xl font-display font-bold text-sm inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    {fallbackEntry.webPortalLabel} / Open Web Portal
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={async () => {
                      await refreshDiscoveredWallets();
                      setFallbackEntry(null);
                    }}
                    className="px-4 py-3 rounded-2xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Rescan Extensions
                  </button>
                </div>

                {discoveredWallets.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-[#39FF14]/[0.06] border border-[#39FF14]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-200">
                      Detected installed wallet: <strong className="text-[#39FF14]">{discoveredWallets[0].name}</strong>
                    </span>
                    <button
                      onClick={async () => {
                        await connectRealWallet(discoveredWallets[0]);
                        setFallbackEntry(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#39FF14] text-[#030508] font-bold"
                    >
                      Connect Now
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* ===== CONNECTED ACCOUNT SUMMARY ===== */}
                {wallet.connected && (
                  <div className="mb-5 p-4 rounded-2xl bg-[#050911] border border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-300 font-semibold">{wallet.providerName}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleCopyAddress}
                          className="inline-flex items-center gap-1 text-xs font-mono-num text-[#00F5D4] hover:underline"
                        >
                          {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
                          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <a
                          href={explorerAddressUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-400 hover:text-[#00F5D4]"
                          title="View on BscScan"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    {!isSupportedChain && (
                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Unsupported network (Chain {wallet.chainId}). Switch to BSC below.</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      {([
                        { id: 56 as SupportedChainId, label: 'BSC Mainnet (56)' },
                        { id: 97 as SupportedChainId, label: 'BSC Testnet (97)' },
                      ]).map((net) => {
                        const active = wallet.chainId === net.id;
                        return (
                          <button
                            key={net.id}
                            onClick={() => switchNetwork(net.id)}
                            className={`py-2 px-2.5 rounded-xl border text-[11px] font-mono-num font-semibold transition-colors ${
                              active
                                ? 'border-[#39FF14]/55 bg-[#39FF14]/15 text-[#39FF14]'
                                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-[#00F5D4]/40'
                            }`}
                          >
                            {net.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Balances */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] text-slate-400">Live On-Chain Balances</span>
                        <button
                          onClick={refreshOnChainBalances}
                          disabled={balancesLoading}
                          className="inline-flex items-center gap-1 text-[10px] font-mono-num text-[#00F5D4] hover:underline"
                        >
                          <RefreshCw className={`w-3 h-3 ${balancesLoading ? 'animate-spin' : ''}`} />
                          {balancesLoading ? 'Syncing...' : 'Refresh'}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'BNB', val: (wallet.balances.BNB ?? 0).toFixed(4), col: 'text-white' },
                          { label: 'USDT', val: (wallet.balances.USDT ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 }), col: 'text-white' },
                          { label: 'USDC', val: (wallet.balances.USDC ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 }), col: 'text-[#38BDF8]' },
                          { label: '$NANO', val: (wallet.balances.NANO ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 }), col: 'text-[#00F5D4]' },
                        ].map((b) => (
                          <div key={b.label} className="p-2 rounded-xl bg-white/[0.03] border border-white/10">
                            <p className="text-[10px] text-slate-400">{b.label}</p>
                            <p className={`text-sm font-mono-num font-semibold ${b.col}`}>{b.val}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* XP Rank + Promo Slots */}
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: rank.color }}>
                          <Award className="w-4 h-4" />
                          {rank.tier} Rank
                        </span>
                        <span className="font-mono-num text-slate-300">
                          {wallet.streakDays}d · {wallet.xp} XP · 0% Curve Slots: {wallet.freeTokensLaunchedByWallet}/{protocolSettings.maxFreePerWallet}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/50 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#00F5D4] to-[#39FF14]"
                          style={{ width: `${xpPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => { setWalletModalOpen(false); setPortfolioOpen(true); }}
                        className="flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold border border-[#00F5D4]/35 bg-[#00F5D4]/10 text-[#00F5D4]"
                      >
                        <Briefcase className="w-3.5 h-3.5" /> Portfolio
                      </button>
                      <button
                        onClick={() => { setWalletModalOpen(false); setReferralModalOpen(true); }}
                        className="flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold border border-[#9D4EDD]/40 bg-[#9D4EDD]/15 text-[#E0AAFF]"
                      >
                        <Gift className="w-3.5 h-3.5" /> Referrals
                      </button>
                      <button
                        onClick={disconnectWallet}
                        className="flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold border border-rose-500/35 bg-rose-500/10 text-rose-300"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Exit
                      </button>
                    </div>
                  </div>
                )}

                {/* ===== LIVE SEARCH INPUT ===== */}
                <div className="flex items-center gap-2 mb-4">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#00F5D4] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search wallet (MetaMask, Binance, Trust, Rabby, Ledger...)"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#050912] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]/60"
                    />
                  </div>
                  <button
                    onClick={refreshDiscoveredWallets}
                    className="px-3 py-2.5 rounded-2xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-mono-num text-[#00F5D4] inline-flex items-center gap-1.5 shrink-0"
                    title="Rescan browser extensions"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{installedCount} Detected</span>
                  </button>
                </div>

                {/* ===== 1. POPULAR & EXCHANGE WEB3 WALLETS ===== */}
                {popularWallets.length > 0 && (
                  <div className="mb-5">
                    <p className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Popular &amp; Exchange Web3 Wallets
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {popularWallets.map(renderWalletTile)}
                    </div>
                  </div>
                )}

                {/* ===== 2. MORE SUPPORTED WALLETS ===== */}
                {moreWallets.length > 0 && (
                  <div>
                    <button
                      onClick={() => setShowMoreExpanded((v) => !v)}
                      className="w-full flex items-center justify-between text-[11px] font-mono-num font-bold uppercase tracking-wider text-slate-400 hover:text-white mb-2.5 transition-colors"
                    >
                      <span>More Supported Wallets ({moreWallets.length})</span>
                      {showMoreExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    {showMoreExpanded && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
                        {moreWallets.map(renderWalletTile)}
                      </div>
                    )}
                  </div>
                )}

                {filteredWallets.length === 0 && (
                  <div className="py-8 text-center text-sm text-slate-400">
                    No wallets match &ldquo;{searchQuery}&rdquo;. Try WalletConnect to pair 300+ wallets.
                  </div>
                )}
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
