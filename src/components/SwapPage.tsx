import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  ChevronDown,
  Clock,
  ExternalLink,
  Grid2x2,
  Layers,
  Maximize2,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { isStablecoinPair } from '../utils/fees';
import { TokenAvatar } from './TokenAvatar';
import { TradingChart } from './TradingChart';
import { FeeSavingsCalculator } from './FeeSavingsCalculator';
import { BurnFloorTreasuryWidget } from './BurnFloorTreasuryWidget';
import { fetchRealOnChainQuote } from '../services/marketDataService';

type SwapTab = 'swap' | 'limit' | 'dca';

function timeAgo(ts: number): string {
  const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  return `${Math.floor(min / 60)}h ago`;
}

export const SwapPage: React.FC = () => {
  const {
    tokens,
    wallet,
    activities,
    swapHistory,
    limitOrders,
    dcaOrders,
    watchlist,
    toggleWatchlist,
    importCustomToken,
    executeSwap,
    createLimitOrder,
    cancelLimitOrder,
    createDcaOrder,
    cancelDcaOrder,
    protocolSettings,
    totalVolumeUsd,
    promoTokensRemaining,
    navigateToLaunchCreator,
    setCompareModalOpen,
    setWalletModalOpen,
    balancesLoading,
    refreshOnChainBalances,
    estimatedSwapGasBnb,
    estimatedSwapGasUsd,
    explorerTxUrl,
    pendingTx,
    chartMarkers,
    mevProtection,
    setMevProtection,
    t,
  } = useNanoSwap();

  const [swapTab, setSwapTab] = useState<SwapTab>('swap');
  const [fromSymbol, setFromSymbol] = useState('BNB');
  const [toSymbol, setToSymbol] = useState('USDT');
  const [fromAmountStr, setFromAmountStr] = useState('1.0');
  const [onChainQuoteOut, setOnChainQuoteOut] = useState<number | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [slippagePct, setSlippagePct] = useState(0.5);
  const [customSlippage, setCustomSlippage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [flipAngle, setFlipAngle] = useState(0);

  // Token selector modal with contract address search
  const [selectingSide, setSelectingSide] = useState<'from' | 'to' | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  // Pro Terminal Multi-Chart Split View (Feature 9)
  const [multiChartMode, setMultiChartMode] = useState(false);

  // Limit Order State (Feature 10)
  const [limitSide, setLimitSide] = useState<'BUY' | 'SELL'>('BUY');
  const [limitAmountStr, setLimitAmountStr] = useState('500');
  const [limitPriceStr, setLimitPriceStr] = useState('0.38');

  // DCA State (Feature 10)
  const [dcaAmountStr, setDcaAmountStr] = useState('100');
  const [dcaInterval, setDcaInterval] = useState<'Hourly' | 'Daily' | 'Weekly'>('Daily');
  const [dcaCycles, setDcaCycles] = useState(14);

  const fromToken = tokens.find((t) => t.symbol === fromSymbol) ?? tokens[0];
  const toToken = tokens.find((t) => t.symbol === toSymbol) ?? tokens[1] ?? tokens[0];
  const fromAmount = parseFloat(fromAmountStr) || 0;
  const isStableRoute = isStablecoinPair(fromToken.symbol, toToken.symbol);
  const isNativeRoute = isStableRoute || (fromToken.isNativePool && toToken.isNativePool);
  const feeRate = isStableRoute
    ? protocolSettings.stableSwapFeeBps / 10000
    : isNativeRoute
    ? protocolSettings.dexSwapFeeBps / 10000
    : 0.002;

  useEffect(() => {
    let cancelled = false;
    if (fromAmount <= 0 || fromToken.symbol === toToken.symbol) {
      setOnChainQuoteOut(null);
      setQuoteLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      const quote = await fetchRealOnChainQuote({
        chainId: wallet.chainId || 56,
        fromAddress: fromToken.contractAddress,
        toAddress: toToken.contractAddress,
        fromAmount,
        fromDecimals: fromToken.decimals,
        toDecimals: toToken.decimals,
      });
      if (!cancelled) {
        setOnChainQuoteOut(quote);
        setQuoteLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fromAmount, fromToken.contractAddress, fromToken.decimals, fromToken.symbol, toToken.contractAddress, toToken.decimals, toToken.symbol, wallet.chainId]);

  const tradeCalc = useMemo(() => {
    const usdValue = fromToken.priceUsd > 0 ? fromAmount * fromToken.priceUsd : 0;
    const feeUsd = usdValue * feeRate;
    const savedUsd = Math.max(0, usdValue * 0.0025 - feeUsd);
    const impactPct = isStableRoute
      ? Math.min(0.05, usdValue / 10_000_000)
      : toToken.liquidityUsd > 0
      ? Math.min(3.5, (usdValue / Math.max(120000, toToken.liquidityUsd)) * 100)
      : 0;
    const fallbackOut =
      usdValue > 0 && toToken.priceUsd > 0
        ? ((usdValue - feeUsd) / toToken.priceUsd) * (1 - impactPct / 100)
        : 0;
    const toAmount =
      onChainQuoteOut !== null && onChainQuoteOut > 0 ? onChainQuoteOut : fallbackOut;
    const minReceived = toAmount * (1 - slippagePct / 100);
    const quoteSource: 'onchain' | 'dexscreener' | 'none' =
      onChainQuoteOut !== null && onChainQuoteOut > 0
        ? 'onchain'
        : fallbackOut > 0
        ? 'dexscreener'
        : 'none';
    return { usdValue, feeUsd, savedUsd, impactPct, toAmount, minReceived, quoteSource };
  }, [fromAmount, fromToken.priceUsd, toToken.priceUsd, toToken.liquidityUsd, feeRate, isStableRoute, slippagePct, onChainQuoteOut]);

  const fromBalance = wallet.connected ? (wallet.balances[fromSymbol] ?? 0) : 0;
  const toBalance = wallet.connected ? (wallet.balances[toSymbol] ?? 0) : 0;
  const chartToken = toSymbol === 'USDT' ? fromToken : toToken;

  const pickerMatches = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return tokens;
    return tokens.filter(
      (t) =>
        t.symbol.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.contractAddress.toLowerCase().includes(q)
    );
  }, [tokens, pickerQuery]);

  const impactColor =
    tradeCalc.impactPct < 0.5
      ? 'text-[#39FF14]'
      : tradeCalc.impactPct <= 1.5
      ? 'text-[#FFBE0B]'
      : 'text-rose-400';

  const handleReverse = () => {
    setFlipAngle((a) => a + 180);
    setFromSymbol(toSymbol);
    setToSymbol(fromSymbol);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className="text-xs font-mono-num text-[#00F5D4] mb-1.5"
            title="0.00% Zero Fee on USDT/USDC (matching Lighter) · 0.10% on standard pairs (60% cheaper than PancakeSwap's 0.25%)"
          >
            {t.swapSubtitle}
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
            {t.swapTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setCompareModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-slate-200 transition-colors"
          >
            Compare Tokens
          </button>
          <button
            onClick={navigateToLaunchCreator}
            className="led-btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
          >
            <Rocket className="w-4 h-4" />
            Launch Token ({promoTokensRemaining} Free)
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Charts + Fee Savings Calculator + Live Feed */}
        <div className="xl:col-span-7 space-y-6">
          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <TokenAvatar symbol={chartToken.symbol} accentColor={chartToken.accentColor} size={38} />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display font-bold text-lg text-white">
                      {multiChartMode ? 'Pro Terminal (2x2 Split View)' : `${chartToken.symbol} / USDT`}
                    </h2>
                    {!multiChartMode && (
                      <button
                        onClick={() => toggleWatchlist(chartToken.symbol)}
                        className="text-slate-400 hover:text-[#FFBE0B]"
                        title="Star token to Watchlist"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            watchlist.includes(chartToken.symbol) ? 'fill-[#FFBE0B] text-[#FFBE0B]' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>
                  <p className="text-xs font-mono-num text-slate-400">
                    24h Vol ${(totalVolumeUsd / 1_000_000).toFixed(2)}M · {isStableRoute ? '0.00% Zero-Fee Stable Pair' : '0.10% Native LP Fee'}
                  </p>
                </div>
              </div>

              {/* Multi-Chart Pro Terminal Mode Toggle (Feature 9) */}
              <div className="flex p-1 rounded-xl bg-white/[0.04] border border-white/10">
                <button
                  onClick={() => setMultiChartMode(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                    !multiChartMode ? 'bg-[#00F5D4]/18 text-[#00F5D4]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" /> Single
                </button>
                <button
                  onClick={() => setMultiChartMode(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                    multiChartMode ? 'bg-[#00F5D4]/18 text-[#00F5D4]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Grid2x2 className="w-3.5 h-3.5" /> 2x2 Grid
                </button>
              </div>
            </div>

            {multiChartMode ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tokens.slice(0, 4).map((tok) => (
                  <div key={tok.symbol} className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                        <TokenAvatar symbol={tok.symbol} size={20} accentColor={tok.accentColor} />
                        {tok.symbol}/USDT
                      </span>
                      <span className={`text-xs font-mono-num ${tok.change24h >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>
                        {tok.change24h >= 0 ? '+' : ''}{tok.change24h.toFixed(1)}%
                      </span>
                    </div>
                    <TradingChart
                      symbol={tok.symbol}
                      currentPrice={tok.priceUsd}
                      change24h={tok.change24h}
                      accentColor={tok.accentColor}
                      poolAddress={tok.pairAddress}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <TradingChart
                symbol={chartToken.symbol}
                currentPrice={chartToken.priceUsd}
                change24h={chartToken.change24h}
                accentColor={chartToken.accentColor}
                poolAddress={chartToken.pairAddress}
                entryPrice={wallet.connected ? wallet.avgEntryPrices[chartToken.symbol] : undefined}
                markers={chartMarkers}
              />
            )}
          </div>

          {/* Interactive Global Fee Savings Calculator (Feature 16) */}
          <FeeSavingsCalculator />

          {/* Live Burn Floor & Treasury Counter */}
          <BurnFloorTreasuryWidget />

          {/* Live On-Chain Feed */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#00F5D4]" />
                <h3 className="font-display font-bold text-base text-white">
                  Live On-Chain Swap &amp; Whale Feed
                </h3>
              </div>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {activities.length === 0 ? (
                <div className="py-8 text-center space-y-1">
                  <p className="text-sm text-slate-300 font-medium">Listening to live BNB Smart Chain blocks...</p>
                  <p className="text-xs text-slate-500">Confirmed on-chain swaps from the WBNB/USDT pool and your wallet appear here automatically.</p>
                </div>
              ) : (
                activities.slice(0, 7).map((ev) => {
                  const col = {
                    cyan: 'text-[#00F5D4]',
                    green: 'text-[#39FF14]',
                    violet: 'text-[#C77DFF]',
                    amber: 'text-[#FFBE0B]',
                    crimson: 'text-rose-400',
                  }[ev.accent];
                  return (
                    <div key={ev.id} className="py-2.5 flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className={`font-mono-num font-semibold ${col}`}>
                            {ev.isWhale ? 'WHALE' : ev.type}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="font-mono-num text-slate-400">{ev.wallet}</span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-500">{timeAgo(ev.timestamp)}</span>
                        </div>
                        <p className="text-sm text-slate-200 truncate">{ev.summary}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-mono-num font-semibold text-white">{ev.amountText}</p>
                        <a
                          href={`https://bscscan.com/tx/${ev.txHash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-mono-num text-slate-400 hover:text-[#00F5D4]"
                        >
                          {ev.txHash.slice(0, 7)} <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Universal Swap / Limit / DCA Card */}
        <div className="xl:col-span-5 space-y-5">
          <div className="glass-panel-cyan rounded-3xl p-5 sm:p-6">
            {/* Swap | Limit | DCA Tabs (Feature 10) */}
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex p-1 rounded-xl bg-[#050912] border border-white/10">
                {(
                  [
                    { id: 'swap', label: 'Swap' },
                    { id: 'limit', label: 'Limit' },
                    { id: 'dca', label: 'DCA' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSwapTab(t.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      swapTab === t.id ? 'bg-[#00F5D4]/20 text-[#00F5D4]' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowHistory((v) => !v)}
                  className={`p-2 rounded-xl border text-xs ${
                    showHistory ? 'border-[#00F5D4]/50 bg-[#00F5D4]/15 text-[#00F5D4]' : 'border-white/10 bg-white/[0.04] text-slate-300'
                  }`}
                  title="Recent Swap History"
                >
                  <Clock className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowSettings((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-mono-num ${
                    showSettings ? 'border-[#00F5D4]/50 bg-[#00F5D4]/15 text-[#00F5D4]' : 'border-white/10 bg-white/[0.04] text-slate-300'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {slippagePct}%
                </button>
              </div>
            </div>

            {showSettings && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#040811] border border-white/10 space-y-3">
                <div className="flex items-center gap-2">
                  {[0.1, 0.5, 1.0].map((v) => (
                    <button
                      key={v}
                      onClick={() => { setSlippagePct(v); setCustomSlippage(''); }}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-mono-num font-semibold border ${
                        slippagePct === v && !customSlippage ? 'border-[#00F5D4]/60 bg-[#00F5D4]/18 text-[#00F5D4]' : 'border-white/10 text-slate-300'
                      }`}
                    >
                      {v}%
                    </button>
                  ))}
                  <input
                    type="number"
                    placeholder="Custom"
                    value={customSlippage}
                    onChange={(e) => {
                      setCustomSlippage(e.target.value);
                      const n = parseFloat(e.target.value);
                      if (n > 0 && n <= 20) setSlippagePct(n);
                    }}
                    className="w-20 px-2 py-1.5 rounded-lg bg-[#080E1A] border border-white/15 text-xs font-mono-num text-white"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-white/10">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#39FF14]" /> {t.mevProtection}
                    </p>
                    <p className="text-[10px] text-slate-400">{t.mevDesc}</p>
                  </div>
                  <button
                    onClick={() => setMevProtection(!mevProtection)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border shrink-0 transition-colors ${
                      mevProtection
                        ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]'
                        : 'border-white/15 bg-white/[0.04] text-slate-400'
                    }`}
                  >
                    {mevProtection ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            )}

            {/* Recent Swap History Drawer */}
            {showHistory && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#040811] border border-[#00F5D4]/25 space-y-2 max-h-48 overflow-y-auto">
                <p className="text-xs font-semibold text-white">Recent Swaps</p>
                {swapHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">Your completed swaps appear here.</p>
                ) : (
                  swapHistory.map((sw) => (
                    <div key={sw.id} className="flex items-center justify-between text-xs font-mono-num border-t border-white/[0.06] pt-2 gap-2">
                      <span className="text-slate-200 truncate">
                        {sw.fromAmount.toFixed(2)} {sw.fromSymbol} → {sw.toAmount.toFixed(2)} {sw.toSymbol}
                      </span>
                      <a
                        href={explorerTxUrl(sw.txHash)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#00F5D4] hover:underline shrink-0 inline-flex items-center gap-1"
                      >
                        ${sw.usdValue.toFixed(0)} <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ===== TAB: SWAP ===== */}
            {swapTab === 'swap' && (
              <>
                <div className="p-4 rounded-2xl bg-[#050912] border border-white/10">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span>{t.youPay}</span>
                    <div className="flex items-center gap-2 font-mono-num">
                      <span>Bal: {wallet.connected ? fromBalance.toLocaleString(undefined, { maximumFractionDigits: 4 }) : '0.00'}</span>
                      {wallet.connected && (
                        <button
                          onClick={refreshOnChainBalances}
                          disabled={balancesLoading}
                          className="text-slate-400 hover:text-[#00F5D4]"
                          title="Refresh live on-chain balances"
                        >
                          <RefreshCw className={`w-3 h-3 ${balancesLoading ? 'animate-spin' : ''}`} />
                        </button>
                      )}
                      <button onClick={() => setFromAmountStr((fromBalance * 0.5).toFixed(4))} className="text-[10px] font-bold text-[#00F5D4] hover:underline">50%</button>
                      <button onClick={() => setFromAmountStr(fromBalance.toFixed(4))} className="text-[10px] font-bold text-[#00F5D4] hover:underline">MAX</button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={fromAmountStr}
                      onChange={(e) => setFromAmountStr(e.target.value)}
                      placeholder="0.0"
                      className="w-full bg-transparent font-mono-num font-bold text-2xl sm:text-3xl text-white focus:outline-none"
                    />
                    <button
                      onClick={() => { setSelectingSide('from'); setPickerQuery(''); }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 shrink-0"
                    >
                      <TokenAvatar symbol={fromToken.symbol} accentColor={fromToken.accentColor} size={26} />
                      <span className="font-display font-bold text-sm text-white">{fromToken.symbol}</span>
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                  <p className="text-xs font-mono-num text-slate-400 mt-2">≈ ${tradeCalc.usdValue.toFixed(2)} USD</p>
                </div>

                {/* Rotating Reverse Button */}
                <div className="relative h-3 flex items-center justify-center z-10">
                  <button
                    onClick={handleReverse}
                    className="w-10 h-10 rounded-xl bg-[#0B1220] border border-[#00F5D4]/45 text-[#00F5D4] hover:bg-[#00F5D4] hover:text-[#030508] flex items-center justify-center transition-all"
                    aria-label="Reverse swap pair"
                  >
                    <ArrowDownUp
                      className="w-4 h-4 transition-transform duration-300"
                      style={{ transform: `rotate(${flipAngle}deg)` }}
                    />
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-[#050912] border border-white/10">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span>{t.youReceive}</span>
                    <span className="font-mono-num">Bal: {wallet.connected ? toBalance.toLocaleString(undefined, { maximumFractionDigits: 4 }) : '0.00'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-full font-mono-num font-bold text-2xl sm:text-3xl text-[#00F5D4] truncate">
                      {quoteLoading ? 'Quoting...' : tradeCalc.toAmount > 0 ? tradeCalc.toAmount.toLocaleString(undefined, { maximumFractionDigits: 4 }) : '0.00'}
                    </div>
                    <button
                      onClick={() => { setSelectingSide('to'); setPickerQuery(''); }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 shrink-0"
                    >
                      <TokenAvatar symbol={toToken.symbol} accentColor={toToken.accentColor} size={26} />
                      <span className="font-display font-bold text-sm text-white">{toToken.symbol}</span>
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                  <p className="text-xs font-mono-num text-slate-400 mt-2">
                    ≈ ${(toToken.priceUsd > 0 ? tradeCalc.toAmount * toToken.priceUsd : 0).toFixed(2)} USD
                    {tradeCalc.quoteSource === 'onchain' && (
                      <span className="text-[#39FF14] ml-2">· Live Router Quote</span>
                    )}
                    {tradeCalc.quoteSource === 'dexscreener' && (
                      <span className="text-[#00F5D4] ml-2">· DexScreener Spot</span>
                    )}
                  </p>
                </div>

                {/* Universal Search & Contract Address Token Picker */}
                {selectingSide && (
                  <div className="mt-3 p-3.5 rounded-2xl bg-[#060B15] border border-[#00F5D4]/35 space-y-2.5">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#030508] border border-white/15">
                      <Search className="w-4 h-4 text-[#00F5D4]" />
                      <input
                        autoFocus
                        value={pickerQuery}
                        onChange={(e) => setPickerQuery(e.target.value)}
                        placeholder="Search name, ticker, or paste 0x BEP-20..."
                        className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                      />
                      <button onClick={() => setSelectingSide(null)} className="text-xs text-slate-400">Close</button>
                    </div>
                    {pickerQuery.trim().startsWith('0x') && pickerMatches.length === 0 && (
                      <button
                        onClick={async () => {
                          const imported = await importCustomToken(pickerQuery);
                          if (imported) {
                            if (selectingSide === 'from') setFromSymbol(imported.symbol);
                            else setToSymbol(imported.symbol);
                            setSelectingSide(null);
                          }
                        }}
                        className="w-full p-2.5 rounded-xl bg-[#9D4EDD]/20 border border-[#9D4EDD]/45 text-xs text-white flex items-center justify-between"
                      >
                        <span>Import BEP-20 {pickerQuery.slice(0, 12)}...</span>
                        <span className="font-bold text-[#00F5D4]">Import</span>
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
                      {pickerMatches.map((tok) => (
                        <button
                          key={tok.symbol}
                          onClick={() => {
                            if (selectingSide === 'from') setFromSymbol(tok.symbol);
                            else setToSymbol(tok.symbol);
                            setSelectingSide(null);
                          }}
                          className="flex items-center gap-2 p-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-left"
                        >
                          <TokenAvatar symbol={tok.symbol} accentColor={tok.accentColor} size={24} />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{tok.symbol}</p>
                            <p className="text-[10px] font-mono-num text-slate-400">${tok.priceUsd < 0.01 ? tok.priceUsd.toFixed(4) : tok.priceUsd.toFixed(2)}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Live Transaction Cost & Fee Breakdown */}
                <div className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs font-mono-num">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Exact Amount In</span>
                    <span className="text-white">{fromAmount > 0 ? fromAmount.toFixed(4) : '0.00'} {fromToken.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Estimated Output</span>
                    <span className="text-[#00F5D4]">{tradeCalc.toAmount > 0 ? tradeCalc.toAmount.toFixed(4) : '0.00'} {toToken.symbol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span
                      className="text-slate-400 font-sans cursor-help"
                      title="0.00% on USDT/USDC (matching Lighter) · 0.10% on standard pairs (60% cheaper than PancakeSwap's 0.25%)"
                    >
                      NanoSwap Fee
                    </span>
                    <span className={isStableRoute ? 'text-[#39FF14] font-semibold' : 'text-white'}>
                      {isStableRoute ? '0.00% (Zero Fee)' : `${(feeRate * 100).toFixed(2)}% ($${tradeCalc.feeUsd.toFixed(2)})`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Est. Network Gas Fee</span>
                    <span className="text-slate-200">{estimatedSwapGasBnb.toFixed(5)} BNB (${estimatedSwapGasUsd.toFixed(2)})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Saved vs PancakeSwap (0.25%)</span>
                    <span className="text-[#39FF14] font-semibold">+${tradeCalc.savedUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Price Impact</span>
                    <span className={`font-semibold ${impactColor}`}>{tradeCalc.impactPct.toFixed(2)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Minimum Received</span>
                    <span className="text-slate-200">{tradeCalc.minReceived.toFixed(4)} {toToken.symbol}</span>
                  </div>
                </div>

                {!wallet.connected ? (
                  <button
                    onClick={() => setWalletModalOpen(true)}
                    className="mt-5 w-full py-3.5 rounded-2xl led-btn-primary font-display font-bold text-base flex items-center justify-center gap-2"
                  >
                    <Wallet className="w-4 h-4" /> Connect Wallet to Trade
                  </button>
                ) : (
                  <button
                    onClick={() => executeSwap(fromSymbol, toSymbol, fromAmount, slippagePct)}
                    disabled={fromAmount <= 0 || pendingTx.status === 'signing'}
                    className="mt-5 w-full py-3.5 rounded-2xl led-btn-primary font-display font-bold text-base disabled:opacity-45 flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" /> {pendingTx.status === 'signing' ? 'Confirm in Wallet...' : t.swapNow}
                  </button>
                )}
              </>
            )}

            {/* ===== TAB: LIMIT ORDERS ===== */}
            {swapTab === 'limit' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setLimitSide('BUY')} className={`py-2 rounded-xl text-xs font-bold border ${limitSide === 'BUY' ? 'border-[#39FF14]/60 bg-[#39FF14]/15 text-[#39FF14]' : 'border-white/10 text-slate-400'}`}>Buy Limit</button>
                  <button onClick={() => setLimitSide('SELL')} className={`py-2 rounded-xl text-xs font-bold border ${limitSide === 'SELL' ? 'border-rose-500/60 bg-rose-500/15 text-rose-400' : 'border-white/10 text-slate-400'}`}>Sell Limit</button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                    <label className="text-[11px] text-slate-400 block mb-1">Amount ({fromSymbol})</label>
                    <input type="number" value={limitAmountStr} onChange={(e) => setLimitAmountStr(e.target.value)} className="w-full bg-transparent font-mono-num font-bold text-xl text-white focus:outline-none" />
                  </div>
                  <div className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                    <label className="text-[11px] text-slate-400 block mb-1">Target Price ($)</label>
                    <input type="number" step="0.01" value={limitPriceStr} onChange={(e) => setLimitPriceStr(e.target.value)} className="w-full bg-transparent font-mono-num font-bold text-xl text-[#00F5D4] focus:outline-none" />
                  </div>
                </div>
                <button
                  onClick={() => createLimitOrder(limitSide, fromSymbol, toSymbol, parseFloat(limitAmountStr) || 100, parseFloat(limitPriceStr) || 0.38)}
                  className="w-full py-3 rounded-2xl led-btn-primary font-display font-bold text-sm"
                >
                  Place {limitSide} Limit Order
                </button>
                <div className="space-y-2 pt-3 border-t border-white/10 max-h-48 overflow-y-auto">
                  {limitOrders.filter((o) => o.status === 'Open').map((o) => (
                    <div key={o.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#050912] border border-white/10 text-xs font-mono-num">
                      <span className="text-white">{o.side} {o.amount} {o.fromSymbol} → {o.toSymbol} @ ${o.targetPriceUsd}</span>
                      <button onClick={() => cancelLimitOrder(o.id)} className="text-slate-400 hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===== TAB: DCA ===== */}
            {swapTab === 'dca' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10">
                  <label className="text-[11px] text-slate-400 block mb-1">Buy Amount per Cycle ({fromSymbol})</label>
                  <input type="number" value={dcaAmountStr} onChange={(e) => setDcaAmountStr(e.target.value)} className="w-full bg-transparent font-mono-num font-bold text-2xl text-white focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select value={dcaInterval} onChange={(e) => setDcaInterval(e.target.value as 'Hourly' | 'Daily' | 'Weekly')} className="px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-xs text-white">
                    <option value="Hourly">Every Hour</option>
                    <option value="Daily">Every Day</option>
                    <option value="Weekly">Every Week</option>
                  </select>
                  <input type="number" min={2} max={90} value={dcaCycles} onChange={(e) => setDcaCycles(Number(e.target.value))} className="px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-xs font-mono-num text-white" />
                </div>
                <button
                  onClick={() => createDcaOrder(fromSymbol, toSymbol, parseFloat(dcaAmountStr) || 50, dcaInterval, dcaCycles)}
                  className="w-full py-3 rounded-2xl led-btn-violet font-display font-bold text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Start Automated DCA
                </button>
                <div className="space-y-2 pt-3 border-t border-white/10 max-h-48 overflow-y-auto">
                  {dcaOrders.filter((d) => d.status === 'Active').map((d) => (
                    <div key={d.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#050912] border border-white/10 text-xs font-mono-num">
                      <span className="text-white">{d.amountPerInterval} {d.fromSymbol} → {d.toSymbol} · {d.interval} ({d.completedCycles}/{d.totalCycles})</span>
                      <button onClick={() => cancelDcaOrder(d.id)} className="text-slate-400 hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Multi-Hop Smart Route Visualizer */}
          <div className="glass-panel rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#9D4EDD]" />
                <h3 className="font-display font-bold text-sm text-white">Multi-Hop Route</h3>
              </div>
              <span className="text-[11px] font-mono-num text-[#00F5D4]">
                {isNativeRoute ? 'NanoSwap Native' : 'Universal Router'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#050912] border border-white/10">
              <TokenAvatar symbol={fromToken.symbol} accentColor={fromToken.accentColor} size={30} />
              <ArrowRight className="w-4 h-4 text-[#00F5D4]" />
              <div className="flex-1 text-center px-2 py-1.5 rounded-xl border border-dashed border-[#00F5D4]/45 bg-[#00F5D4]/[0.06]">
                <p className="text-[11px] font-semibold text-white">
                  {isStableRoute
                    ? 'NanoSwap Stable Pool (0.00%)'
                    : isNativeRoute
                    ? 'NanoSwap Pool (0.10%)'
                    : toToken.externalRouter || 'PancakeSwap V3'}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#39FF14]" />
              <TokenAvatar symbol={toToken.symbol} accentColor={toToken.accentColor} size={30} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
