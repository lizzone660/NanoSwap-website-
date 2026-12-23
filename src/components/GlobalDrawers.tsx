import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Bell,
  Briefcase,
  Check,
  Copy,
  Download,
  Flame,
  Gift,
  Keyboard,
  Plus,
  Rocket,
  Search,
  Share2,
  Star,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { TokenAvatar } from './TokenAvatar';

export const GlobalDrawers: React.FC = () => {
  const {
    watchlistOpen,
    setWatchlistOpen,
    portfolioOpen,
    setPortfolioOpen,
    alertsModalOpen,
    setAlertsModalOpen,
    referralModalOpen,
    setReferralModalOpen,
    compareModalOpen,
    setCompareModalOpen,
    onboardingOpen,
    setOnboardingOpen,
    shortcutsOpen,
    setShortcutsOpen,
    searchModalOpen,
    setSearchModalOpen,
    pnlCardData,
    setPnlCardData,
    tokens,
    launchpadTokens,
    wallet,
    watchlist,
    toggleWatchlist,
    alerts,
    addAlert,
    removeAlert,
    sellAllPosition,
    bnbPriceUsd,
    setActivePage,
    setSelectedLaunchTokenId,
    navigateToLaunchCreator,
    importCustomToken,
    pushToast,
    promoTokensRemaining,
    protocolSettings,
    setWalletModalOpen,
  } = useNanoSwap();

  // Alerts form state
  const [alertSymbol, setAlertSymbol] = useState('NANO');
  const [alertKind, setAlertKind] = useState<'price' | 'curve'>('price');
  const [alertCond, setAlertCond] = useState<'above' | 'below'>('above');
  const [alertThreshold, setAlertThreshold] = useState('0.50');

  // Compare state
  const [compareA, setCompareA] = useState('CSHIB');
  const [compareB, setCompareB] = useState('QPEPE');

  // Search state
  const [searchQ, setSearchQ] = useState('');
  const [refCopied, setRefCopied] = useState(false);
  const pnlRef = useRef<HTMLDivElement>(null);

  const allMarketEntries = useMemo(() => {
    const core = tokens.map((t) => ({
      symbol: t.symbol,
      name: t.name,
      priceUsd: t.priceUsd,
      change24h: t.change24h,
      marketCapUsd: t.liquidityUsd * 2.6,
      volume24hUsd: t.volume24hUsd,
      holders: 8400,
      liquidityUsd: t.liquidityUsd,
      progress: 100,
      accentColor: t.accentColor,
      imageUrl: t.imageUrl,
      contractAddress: t.contractAddress,
      launchId: null as string | null,
    }));
    const lp = launchpadTokens.map((t) => ({
      symbol: t.symbol,
      name: t.name,
      priceUsd: t.priceUsd,
      change24h: t.change24h,
      marketCapUsd: t.marketCapUsd,
      volume24hUsd: t.volume24hUsd,
      holders: t.holders,
      liquidityUsd: t.raisedBnb * bnbPriceUsd,
      progress: t.progress,
      accentColor: t.accentColor,
      imageUrl: t.imageUrl,
      contractAddress: `0xCurve${t.promoIndex}...${t.symbol}`,
      launchId: t.id,
    }));
    return [...core, ...lp];
  }, [tokens, launchpadTokens, bnbPriceUsd]);

  const positions = useMemo(() => {
    return Object.entries(wallet.balances)
      .filter(([, qty]) => qty > 0.0001)
      .map(([sym, qty]) => {
        const entry = allMarketEntries.find((m) => m.symbol === sym);
        const priceUsd = entry?.priceUsd ?? 0;
        const avgEntry = wallet.avgEntryPrices[sym] ?? priceUsd;
        const valueUsd = qty * priceUsd;
        const costUsd = qty * avgEntry;
        const pnlUsd = valueUsd - costUsd;
        const gainPct = costUsd > 0 ? (pnlUsd / costUsd) * 100 : 0;
        return { symbol: sym, name: entry?.name ?? sym, qty, priceUsd, avgEntry, valueUsd, pnlUsd, gainPct, imageUrl: entry?.imageUrl, accentColor: entry?.accentColor };
      })
      .sort((a, b) => b.valueUsd - a.valueUsd);
  }, [wallet.balances, wallet.avgEntryPrices, allMarketEntries]);

  const totalPortfolioUsd = positions.reduce((a, p) => a + p.valueUsd, 0);

  const searchResults = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return allMarketEntries.slice(0, 8);
    return allMarketEntries.filter(
      (e) =>
        e.symbol.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        e.contractAddress.toLowerCase().includes(q)
    );
  }, [allMarketEntries, searchQ]);

  const compTokenA = allMarketEntries.find((e) => e.symbol === compareA) ?? allMarketEntries[0];
  const compTokenB = allMarketEntries.find((e) => e.symbol === compareB) ?? allMarketEntries[1];

  const referralUrl = `https://nanoswap.app/?ref=${wallet.referralCode}`;

  const handleDownloadPnlPng = () => {
    if (!pnlCardData) return;
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 900, 500);
    grad.addColorStop(0, '#030508');
    grad.addColorStop(0.5, '#0B1224');
    grad.addColorStop(1, '#120821');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 500);

    ctx.strokeStyle = pnlCardData.gainPct >= 0 ? '#00F5D4' : '#FF3B6B';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 860, 460);

    ctx.fillStyle = '#00F5D4';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('NANOSWAP ($NANO) · BSC DEX', 60, 82);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(`$${pnlCardData.symbol}`, 60, 175);

    ctx.fillStyle = pnlCardData.gainPct >= 0 ? '#39FF14' : '#FF3B6B';
    ctx.font = 'bold 88px monospace';
    ctx.fillText(`${pnlCardData.gainPct >= 0 ? '+' : ''}${pnlCardData.gainPct.toFixed(1)}%`, 60, 295);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '24px monospace';
    ctx.fillText(`Profit: $${pnlCardData.profitUsd.toFixed(2)} (${pnlCardData.profitBnb.toFixed(3)} BNB)`, 60, 365);
    ctx.fillText(`Entry: $${pnlCardData.entryPrice.toPrecision(4)}  |  Current: $${pnlCardData.currentPrice.toPrecision(4)}`, 60, 412);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `nanoswap-pnl-${pnlCardData.symbol.toLowerCase()}.png`;
    a.click();
    pushToast({ title: 'PnL Flex Card Downloaded', description: `Saved PNG for $${pnlCardData.symbol}.`, variant: 'success' });
  };

  return (
    <>
      {/* 1. WATCHLIST DRAWER (Feature 8) */}
      <AnimatePresence>
        {watchlistOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWatchlistOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-sm h-full bg-[#060B14] border-l border-[#00F5D4]/25 p-5 overflow-y-auto flex flex-col"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-[#FFBE0B]" />
                  <h3 className="font-display font-bold text-lg text-white">Watchlist</h3>
                </div>
                <button onClick={() => setWatchlistOpen(false)} className="p-2 rounded-xl text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2.5 flex-1">
                {watchlist.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-8">Star any token to track it live here.</p>
                )}
                {watchlist.map((sym) => {
                  const item = allMarketEntries.find((m) => m.symbol === sym);
                  if (!item) return null;
                  return (
                    <div key={sym} className="p-3.5 rounded-2xl bg-[#0A111F] border border-white/10 flex items-center justify-between gap-3">
                      <button
                        onClick={() => {
                          if (item.launchId) {
                            setSelectedLaunchTokenId(item.launchId);
                            setActivePage('launchpad');
                          } else {
                            setActivePage('swap');
                          }
                          setWatchlistOpen(false);
                        }}
                        className="flex items-center gap-3 min-w-0 text-left flex-1"
                      >
                        <TokenAvatar symbol={item.symbol} imageUrl={item.imageUrl} accentColor={item.accentColor} size={34} />
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-white truncate">${item.symbol}</p>
                          <p className="text-[11px] font-mono-num text-slate-400">
                            {item.launchId ? `Curve ${item.progress.toFixed(1)}%` : item.name}
                          </p>
                        </div>
                      </button>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-mono-num font-bold text-white">
                          ${item.priceUsd < 0.001 ? item.priceUsd.toFixed(6) : item.priceUsd.toFixed(3)}
                        </p>
                        <p className={`text-[11px] font-mono-num ${item.change24h >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>
                          {item.change24h >= 0 ? '+' : ''}{item.change24h.toFixed(1)}%
                        </p>
                      </div>
                      <button
                        onClick={() => toggleWatchlist(sym)}
                        className="text-[#FFBE0B] hover:opacity-70"
                        title="Remove from watchlist"
                      >
                        <Star className="w-4 h-4 fill-[#FFBE0B]" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 2. PORTFOLIO & ACTIVE POSITIONS DRAWER (Feature 14) */}
      <AnimatePresence>
        {portfolioOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPortfolioOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-md h-full bg-[#060B14] border-l border-[#00F5D4]/25 p-5 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#00F5D4]" />
                  <h3 className="font-display font-bold text-lg text-white">Portfolio &amp; Positions</h3>
                </div>
                <button onClick={() => setPortfolioOpen(false)} className="p-2 rounded-xl text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 rounded-2xl glass-panel-cyan mb-4">
                <p className="text-xs text-slate-400">Total On-Chain Value</p>
                <p className="font-mono-num font-bold text-3xl text-white mt-1">
                  ${wallet.connected ? totalPortfolioUsd.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '0.00'}
                </p>
              </div>

              <div className="space-y-2.5">
                {!wallet.connected && (
                  <div className="p-5 rounded-2xl bg-[#0A111F] border border-white/10 text-center space-y-3">
                    <p className="text-xs text-slate-300">Connect your BSC wallet to load real on-chain balances and positions.</p>
                    <button
                      onClick={() => { setPortfolioOpen(false); setWalletModalOpen(true); }}
                      className="led-btn-primary px-4 py-2 rounded-xl text-xs font-bold"
                    >
                      Connect Wallet to Trade
                    </button>
                  </div>
                )}
                {positions.map((pos) => (
                  <div key={pos.symbol} className="p-3.5 rounded-2xl bg-[#0A111F] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TokenAvatar symbol={pos.symbol} imageUrl={pos.imageUrl} accentColor={pos.accentColor} size={32} />
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-white truncate">${pos.symbol}</p>
                          <p className="text-[11px] font-mono-num text-slate-400">
                            {pos.qty.toLocaleString(undefined, { maximumFractionDigits: 2 })} · Avg ${pos.avgEntry < 0.001 ? pos.avgEntry.toFixed(6) : pos.avgEntry.toFixed(3)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-mono-num font-bold text-white">${pos.valueUsd.toFixed(2)}</p>
                        <p className={`text-[11px] font-mono-num font-semibold ${pos.gainPct >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>
                          {pos.gainPct >= 0 ? '+' : ''}{pos.gainPct.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1.5 border-t border-white/[0.06]">
                      <button
                        onClick={() =>
                          setPnlCardData({
                            symbol: pos.symbol,
                            name: pos.name,
                            entryPrice: pos.avgEntry,
                            currentPrice: pos.priceUsd,
                            gainPct: pos.gainPct,
                            profitUsd: pos.pnlUsd,
                            profitBnb: bnbPriceUsd > 0 ? pos.pnlUsd / bnbPriceUsd : 0,
                            imageUrl: pos.imageUrl,
                          })
                        }
                        className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold border border-[#00F5D4]/35 bg-[#00F5D4]/10 text-[#00F5D4]"
                      >
                        Flex PnL Card
                      </button>
                      {pos.symbol !== 'BNB' && pos.symbol !== 'USDT' && (
                        <button
                          onClick={() => sellAllPosition(pos.symbol)}
                          className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                        >
                          Sell All
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 3. PRICE ALERTS MODAL (Feature 20) */}
      <AnimatePresence>
        {alertsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAlertsModalOpen(false)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative z-10 w-full max-w-md glass-panel-cyan rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#00F5D4]" /> Price &amp; Curve Alerts
                </h3>
                <button onClick={() => setAlertsModalOpen(false)} className="p-1.5 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={alertSymbol} onChange={(e) => setAlertSymbol(e.target.value)} className="px-3 py-2 rounded-xl bg-[#050912] border border-white/15 text-xs text-white">
                  {allMarketEntries.map((m) => <option key={m.symbol} value={m.symbol}>${m.symbol}</option>)}
                </select>
                <select value={alertKind} onChange={(e) => setAlertKind(e.target.value as 'price' | 'curve')} className="px-3 py-2 rounded-xl bg-[#050912] border border-white/15 text-xs text-white">
                  <option value="price">Token Price ($)</option>
                  <option value="curve">Bonding Curve (%)</option>
                </select>
                <select value={alertCond} onChange={(e) => setAlertCond(e.target.value as 'above' | 'below')} className="px-3 py-2 rounded-xl bg-[#050912] border border-white/15 text-xs text-white">
                  <option value="above">Crosses Above</option>
                  <option value="below">Drops Below</option>
                </select>
                <input type="number" step="any" value={alertThreshold} onChange={(e) => setAlertThreshold(e.target.value)} className="px-3 py-2 rounded-xl bg-[#050912] border border-white/15 text-xs font-mono-num text-white" />
              </div>
              <button
                onClick={() => addAlert(alertSymbol, alertKind, alertCond, parseFloat(alertThreshold) || 1)}
                className="w-full py-2.5 rounded-xl led-btn-primary text-sm font-bold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Create Alert
              </button>
              <div className="space-y-2 max-h-52 overflow-y-auto pt-2 border-t border-white/10">
                {alerts.map((al) => (
                  <div key={al.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#050912] border border-white/10 text-xs font-mono-num">
                    <span className="text-white">${al.symbol} {al.kind === 'curve' ? 'curve' : 'price'} {al.condition} {al.kind === 'curve' ? `${al.threshold}%` : `$${al.threshold}`}</span>
                    <button onClick={() => removeAlert(al.id)} className="text-slate-400 hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4. REFERRAL LINK GENERATOR MODAL (Feature 13) */}
      <AnimatePresence>
        {referralModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setReferralModalOpen(false)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative z-10 w-full max-w-md glass-panel-violet rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <Gift className="w-5 h-5 text-[#E0AAFF]" /> Affiliate &amp; Fee-Share Link
                </h3>
                <button onClick={() => setReferralModalOpen(false)} className="p-1.5 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <p className="text-xs text-slate-300">Share your on-chain referral link. Earn 10% of swap &amp; bonding curve protocol fees whenever friends trade or launch.</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10">
                  <p className="text-[11px] text-slate-400">Earned Rewards</p>
                  <p className="font-mono-num font-bold text-xl text-[#39FF14]">${wallet.referralEarningsUsd.toFixed(2)}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10">
                  <p className="text-[11px] text-slate-400">Active Traders</p>
                  <p className="font-mono-num font-bold text-xl text-white">{wallet.referralsCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#050912] border border-[#9D4EDD]/40">
                <span className="flex-1 text-xs font-mono-num text-[#E0AAFF] truncate">{referralUrl}</span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(referralUrl);
                    setRefCopied(true);
                    pushToast({ title: 'Referral Link Copied', description: referralUrl, variant: 'success' });
                    setTimeout(() => setRefCopied(false), 1800);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#9D4EDD] text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  {refCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. TOKEN COMPARE MODAL (Feature 18) */}
      <AnimatePresence>
        {compareModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCompareModalOpen(false)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative z-10 w-full max-w-2xl glass-panel-cyan rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <ArrowLeftRight className="w-5 h-5 text-[#00F5D4]" /> Side-by-Side Token Compare
                </h3>
                <button onClick={() => setCompareModalOpen(false)} className="p-1.5 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <select value={compareA} onChange={(e) => setCompareA(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm text-white font-semibold">
                  {allMarketEntries.map((m) => <option key={m.symbol} value={m.symbol}>{m.name} (${m.symbol})</option>)}
                </select>
                <select value={compareB} onChange={(e) => setCompareB(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm text-white font-semibold">
                  {allMarketEntries.map((m) => <option key={m.symbol} value={m.symbol}>{m.name} (${m.symbol})</option>)}
                </select>
              </div>
              <div className="divide-y divide-white/[0.08] text-xs font-mono-num">
                {[
                  { label: 'Price', a: `$${compTokenA.priceUsd < 0.001 ? compTokenA.priceUsd.toFixed(6) : compTokenA.priceUsd.toFixed(3)}`, b: `$${compTokenB.priceUsd < 0.001 ? compTokenB.priceUsd.toFixed(6) : compTokenB.priceUsd.toFixed(3)}` },
                  { label: 'Market Cap', a: `$${compTokenA.marketCapUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, b: `$${compTokenB.marketCapUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}` },
                  { label: '24h Volume', a: `$${compTokenA.volume24hUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, b: `$${compTokenB.volume24hUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}` },
                  { label: 'Holders', a: compTokenA.holders.toLocaleString(), b: compTokenB.holders.toLocaleString() },
                  { label: 'Liquidity', a: `$${compTokenA.liquidityUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, b: `$${compTokenB.liquidityUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}` },
                  { label: 'Bonding Curve', a: `${compTokenA.progress.toFixed(1)}%`, b: `${compTokenB.progress.toFixed(1)}%` },
                ].map((row) => (
                  <div key={row.label} className="grid grid-cols-3 py-3 items-center">
                    <span className="text-left text-[#00F5D4] font-bold">{row.a}</span>
                    <span className="text-center text-slate-400 font-sans">{row.label}</span>
                    <span className="text-right text-[#E0AAFF] font-bold">{row.b}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. ONBOARDING "HOW IT WORKS" MODAL (Feature 23) */}
      <AnimatePresence>
        {onboardingOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOnboardingOpen(false)} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative z-10 w-full max-w-2xl glass-panel-cyan rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-mono-num text-[#39FF14] flex items-center gap-1.5 mb-1">
                    <Flame className="w-3.5 h-3.5" /> {promoTokensRemaining} / {protocolSettings.promoMaxTokens} Free Launch Slots Left
                  </p>
                  <h3 className="font-display font-bold text-2xl sm:text-3xl text-white">
                    How NanoSwap Works in 3 Steps
                  </h3>
                </div>
                <button onClick={() => setOnboardingOpen(false)} className="p-2 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { step: '01', title: 'Swap at 0.00% / 0.10%', desc: '0.00% Zero Fee on USDT/USDC (matching Lighter) and 0.10% on standard pairs — 60% cheaper than PancakeSwap.' },
                  { step: '02', title: 'Launch for $0.00 Forever', desc: 'FREE creation forever. 0.00% curve fee for the first 250 tokens, then 0.25% (5x cheaper than Pump.fun, 50% cheaper than Moonshot).' },
                  { step: '03', title: '$1.50 / $2.00 Graduation', desc: 'Migrate to Tri-DEX for $1.50 USDT (promo) or $2.00 USDT — beating Pump.fun (~$3) and Moonshot EVM (~$400).' },
                ].map((s) => (
                  <div key={s.step} className="p-4 rounded-2xl bg-[#050912] border border-white/10 space-y-2">
                    <span className="font-mono-num font-bold text-lg text-[#00F5D4]">{s.step}</span>
                    <p className="font-display font-bold text-base text-white">{s.title}</p>
                    <p className="text-xs text-slate-300 leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <button onClick={() => setOnboardingOpen(false)} className="px-4 py-2.5 rounded-xl border border-white/15 text-sm text-slate-300 hover:text-white">
                  Explore App
                </button>
                <button
                  onClick={() => { setOnboardingOpen(false); navigateToLaunchCreator(); }}
                  className="led-btn-primary px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5"
                >
                  <Rocket className="w-4 h-4" /> Launch Free Token
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. KEYBOARD SHORTCUTS HUD (Feature 24) */}
      <AnimatePresence>
        {shortcutsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShortcutsOpen(false)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative z-10 w-full max-w-sm glass-panel rounded-3xl p-6 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <Keyboard className="w-5 h-5 text-[#00F5D4]" /> Shortcuts
                </h3>
                <button onClick={() => setShortcutsOpen(false)} className="p-1 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              {[
                { key: '/', label: 'Quick Search / Import BEP-20' },
                { key: 'S', label: 'Open Swap Terminal' },
                { key: 'T', label: 'Open Pro Chart Terminal' },
                { key: 'L', label: 'Launch New Token (Bonding Curve)' },
                { key: 'E', label: 'Open Ecosystem Hub & Pro Tools' },
                { key: 'W', label: 'Toggle Watchlist Drawer' },
                { key: 'P', label: 'Toggle Portfolio Drawer' },
                { key: '?', label: 'Toggle Shortcuts HUD' },
              ].map((sc) => (
                <div key={sc.key} className="flex items-center justify-between text-xs py-1.5 border-b border-white/[0.06] last:border-0">
                  <span className="text-slate-300">{sc.label}</span>
                  <kbd className="font-mono-num font-bold px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[#00F5D4]">{sc.key}</kbd>
                </div>
              ))}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 8. GLOBAL QUICK SEARCH MODAL (/) */}
      <AnimatePresence>
        {searchModalOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSearchModalOpen(false)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="relative z-10 w-full max-w-lg glass-panel-cyan rounded-3xl overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
                <Search className="w-5 h-5 text-[#00F5D4]" />
                <input
                  autoFocus
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search token name, ticker, or paste 0x BEP-20 address..."
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
                <button onClick={() => setSearchModalOpen(false)} className="text-xs text-slate-400 hover:text-white">ESC</button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                {searchQ.trim().startsWith('0x') && searchResults.length === 0 && (
                  <button
                    onClick={async () => {
                      const imported = await importCustomToken(searchQ);
                      if (imported) {
                        setSearchModalOpen(false);
                        setSearchQ('');
                        setActivePage('swap');
                      }
                    }}
                    className="w-full p-3 rounded-xl bg-[#9D4EDD]/20 border border-[#9D4EDD]/45 text-left text-xs text-white flex items-center justify-between"
                  >
                    <span>Import custom BEP-20 contract: <span className="font-mono-num text-[#E0AAFF]">{searchQ.slice(0, 14)}...</span></span>
                    <span className="font-bold text-[#00F5D4]">Import</span>
                  </button>
                )}
                {searchResults.map((res) => (
                  <button
                    key={res.symbol}
                    onClick={() => {
                      if (res.launchId) {
                        setSelectedLaunchTokenId(res.launchId);
                        setActivePage('launchpad');
                      } else {
                        setActivePage('swap');
                      }
                      setSearchModalOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.06] text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <TokenAvatar symbol={res.symbol} imageUrl={res.imageUrl} accentColor={res.accentColor} size={32} />
                      <div>
                        <p className="text-sm font-semibold text-white">{res.name} <span className="text-xs font-mono-num text-[#00F5D4]">${res.symbol}</span></p>
                        <p className="text-[11px] font-mono-num text-slate-400">{res.contractAddress.slice(0, 14)}...</p>
                      </div>
                    </div>
                    <span className={`text-xs font-mono-num font-semibold ${res.change24h >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>
                      {res.change24h >= 0 ? '+' : ''}{res.change24h.toFixed(1)}%
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 9. PnL FLEX CARD GENERATOR MODAL (Feature 7) */}
      <AnimatePresence>
        {pnlCardData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPnlCardData(null)} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} className="relative z-10 w-full max-w-md space-y-4">
              <div
                ref={pnlRef}
                className="rounded-3xl p-6 bg-gradient-to-br from-[#04070D] via-[#0B1426] to-[#1A092B] border border-[#00F5D4]/55 shadow-[0_0_40px_-8px_rgba(0,245,212,0.5)] space-y-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-[#00F5D4]">NanoSwap · PnL Card</span>
                  <button onClick={() => setPnlCardData(null)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
                </div>
                <div className="flex items-center gap-3">
                  <TokenAvatar symbol={pnlCardData.symbol} imageUrl={pnlCardData.imageUrl} size={46} />
                  <div>
                    <p className="font-display font-bold text-2xl text-white">${pnlCardData.symbol}</p>
                    <p className="text-xs text-slate-400">{pnlCardData.name}</p>
                  </div>
                </div>
                <div>
                  <p className={`font-mono-num font-bold text-5xl ${pnlCardData.gainPct >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>
                    {pnlCardData.gainPct >= 0 ? '+' : ''}{pnlCardData.gainPct.toFixed(1)}%
                  </p>
                  <p className="text-sm font-mono-num text-slate-200 mt-2 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-[#00F5D4]" />
                    {pnlCardData.profitUsd >= 0 ? '+' : ''}${pnlCardData.profitUsd.toFixed(2)} ({pnlCardData.profitBnb.toFixed(3)} BNB)
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs font-mono-num text-slate-400">
                  <span>Entry ${pnlCardData.entryPrice < 0.001 ? pnlCardData.entryPrice.toFixed(6) : pnlCardData.entryPrice.toFixed(3)}</span>
                  <span>Now ${pnlCardData.currentPrice < 0.001 ? pnlCardData.currentPrice.toFixed(6) : pnlCardData.currentPrice.toFixed(3)}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={handleDownloadPnlPng} className="led-btn-primary py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2">
                  <Download className="w-4 h-4" /> Download PNG
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`Just hit ${pnlCardData.gainPct >= 0 ? '+' : ''}${pnlCardData.gainPct.toFixed(1)}% on $${pnlCardData.symbol} trading at 0.10% fee (0% on stablecoins) on NanoSwap! #BSC #NANO`);
                    pushToast({ title: 'Flex Copy Ready', description: 'Copied shareable PnL text for X / Telegram.', variant: 'success' });
                  }}
                  className="py-3 rounded-2xl border border-white/20 bg-white/[0.08] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-white/[0.15]"
                >
                  <Share2 className="w-4 h-4" /> Copy Share Text
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
