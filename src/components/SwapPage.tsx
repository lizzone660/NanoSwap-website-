import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronDown,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { isStablecoinPair } from '../utils/fees';
import { TokenAvatar } from './TokenAvatar';
import { NanoInstantTradePanel } from './NanoInstantTradePanel';
import { fetchRealOnChainQuote, fetchOnChainTokenPrices, hasConfiguredNanoMarket, OnChainTokenPrice } from '../services/marketDataService';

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
    swapHistory,
    limitOrders,
    dcaOrders,
    importCustomToken,
    executeSwap,
    createLimitOrder,
    cancelLimitOrder,
    createDcaOrder,
    cancelDcaOrder,
    protocolSettings,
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
    mevProtection,
    setMevProtection,
    t,
  } = useNanoSwap();

  const [swapTab, setSwapTab] = useState<SwapTab>('swap');
  const [fromSymbol, setFromSymbol] = useState('BNB');
  const [toSymbol, setToSymbol] = useState('USDT');
  const [fromAmountStr, setFromAmountStr] = useState('1.0');
  const [onChainQuoteOut, setOnChainQuoteOut] = useState<number | null>(null);
  const [liveOnChainPrices, setLiveOnChainPrices] = useState<Record<string, OnChainTokenPrice>>({});
  const [onChainPricesLoading, setOnChainPricesLoading] = useState(false);
  const [onChainMarketConfigured, setOnChainMarketConfigured] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const chainId = wallet.chainId || 56;
    const refresh = async () => {
      const configured = hasConfiguredNanoMarket(chainId);
      if (!cancelled) setOnChainMarketConfigured(configured);
      if (!configured) { if (!cancelled) setLiveOnChainPrices({}); return; }
      if (!cancelled) setOnChainPricesLoading(true);
      const prices = await fetchOnChainTokenPrices(tokens, chainId);
      if (!cancelled) { setLiveOnChainPrices(prices); setOnChainPricesLoading(false); }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 20_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [tokens, wallet.chainId]);

  const [quoteLoading, setQuoteLoading] = useState(false);
  const [slippagePct, setSlippagePct] = useState(0.5);
  const slippageStorageKey = wallet.connected && wallet.address ? `nanoswap_v1_${wallet.chainId}_${wallet.address.toLowerCase()}_slippage_swap` : null;
  useEffect(() => {
    if (!slippageStorageKey) return;
    try {
      const stored = Number(localStorage.getItem(slippageStorageKey));
      if (Number.isFinite(stored) && stored > 0 && stored <= 50) setSlippagePct(stored);
    } catch { /* local storage may be unavailable */ }
  }, [slippageStorageKey]);
  useEffect(() => {
    if (!slippageStorageKey) return;
    try { localStorage.setItem(slippageStorageKey, String(slippagePct)); } catch { /* local storage may be unavailable */ }
  }, [slippagePct, slippageStorageKey]);
  const [customSlippage, setCustomSlippage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [flipAngle, setFlipAngle] = useState(0);

  // Token selector modal with contract address search
  const [selectingSide, setSelectingSide] = useState<'from' | 'to' | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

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
      <div className="mx-auto grid w-full max-w-2xl grid-cols-1 gap-6 items-start">
        {/* RIGHT: Universal Swap / Limit / DCA Card */}
        <div className="w-full space-y-5">
          <NanoInstantTradePanel />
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


        </div>
      </div>

      <section className="mx-auto mt-6 w-full max-w-5xl rounded-3xl border border-white/10 bg-[#07101d]/90 p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#00F5D4]">Market feed</p>
            <h2 className="mt-1 font-display text-lg font-bold text-white">Live Tokens &amp; Coins</h2>
          </div>
          <span className="text-[10px] text-slate-500">{onChainMarketConfigured ? (onChainPricesLoading ? 'Reading on-chain quotes…' : 'On-chain router / pool quotes') : 'External market quotes · Nano contracts not deployed'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-500">
              <tr><th className="pb-3 font-semibold">Asset</th><th className="pb-3 text-right font-semibold">Price (USD)</th><th className="pb-3 text-right font-semibold">24h</th><th className="pb-3 text-right font-semibold">Volume</th><th className="pb-3 text-right font-semibold">Liquidity</th></tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {tokens.filter((token) => token.contractAddress !== '0x0000000000000000000000000000000000000000').map((token) => (
                <tr key={token.symbol} className="hover:bg-white/[0.025]">
                  <td className="py-3"><div className="flex items-center gap-2"><TokenAvatar symbol={token.symbol} accentColor={token.accentColor} size={26}/><div><p className="font-semibold text-white">{token.symbol}</p><p className="text-[10px] text-slate-500">{token.name}{onChainMarketConfigured ? ` · ${(liveOnChainPrices[token.symbol.toUpperCase()] ?? liveOnChainPrices[token.contractAddress.toLowerCase()])?.source ?? 'on-chain quote pending'}` : ' · external snapshot'}</p></div></div></td>
                  <td className="py-3 text-right font-mono-num text-white">{(() => { const quote = (liveOnChainPrices[token.symbol.toUpperCase()] ?? liveOnChainPrices[token.contractAddress.toLowerCase()]); const price = onChainMarketConfigured ? quote?.priceUsd : token.priceUsd; return price && price > 0 ? `$${price < 0.01 ? price.toPrecision(4) : price.toFixed(4)}` : '—'; })()}</td>
                  <td className={`py-3 text-right font-mono-num ${token.change24h >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>{onChainMarketConfigured ? '—' : `${token.change24h >= 0 ? '+' : ''}${token.change24h.toFixed(2)}%`}</td>
                  <td className="py-3 text-right font-mono-num text-slate-300">{onChainMarketConfigured ? '—' : `$${token.volume24hUsd.toLocaleString(undefined,{maximumFractionDigits:0})}`}</td>
                  <td className="py-3 text-right font-mono-num text-slate-300">{onChainMarketConfigured ? '—' : `$${token.liquidityUsd.toLocaleString(undefined,{maximumFractionDigits:0})}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
