import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CandlestickChart,
  ExternalLink,
  Fuel,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { isStablecoinPair } from '../utils/fees';
import { TokenAvatar } from './TokenAvatar';
import { TradingChart } from './TradingChart';
import { fetchRealOnChainQuote } from '../services/marketDataService';

export const ProTradePage: React.FC = () => {
  const {
    tokens,
    wallet,
    balancesLoading,
    refreshOnChainBalances,
    executeSwap,
    sellAllPosition,
    setWalletModalOpen,
    chartMarkers,
    swapHistory,
    explorerTxUrl,
    gasGwei,
    estimatedSwapGasBnb,
    estimatedSwapGasUsd,
    protocolSettings,
    pendingTx,
  } = useNanoSwap();

  const [selectedSymbol, setSelectedSymbol] = useState<string>('NANO');
  const [quoteSymbol, setQuoteSymbol] = useState<'USDT' | 'BNB'>('BNB');
  const [amountStr, setAmountStr] = useState<string>('0.5');
  const [orderSideUnit, setOrderSideUnit] = useState<'QUOTE' | 'BASE'>('QUOTE');
  const [tpStr, setTpStr] = useState<string>('');
  const [slStr, setSlStr] = useState<string>('');
  const [slippagePct, setSlippagePct] = useState<number>(0.5);
  const slippageStorageKey = wallet.connected && wallet.address ? `nanoswap_v1_${wallet.chainId}_${wallet.address.toLowerCase()}_slippage_pro-trade` : null;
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
  const [submittingSide, setSubmittingSide] = useState<'BUY' | 'SELL' | null>(null);

  const tradableTokens = useMemo(
    () => tokens.filter((t) => t.symbol !== 'USDT' && t.symbol !== 'USDC' && t.contractAddress !== '0x0000000000000000000000000000000000000000'),
    [tokens]
  );

  const baseToken = tokens.find((t) => t.symbol === selectedSymbol) ?? tradableTokens[0] ?? tokens[0];
  const quoteToken = tokens.find((t) => t.symbol === quoteSymbol) ?? tokens[1] ?? tokens[0];

  const basePrice = baseToken.priceUsd;
  const priceDecimals = basePrice < 0.001 ? 7 : basePrice < 10 ? 4 : 2;
  const [bidPrice, setBidPrice] = useState<number | null>(null);
  const [askPrice, setAskPrice] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setBidPrice(null);
    setAskPrice(null);
    if (!baseToken || !quoteToken || !baseToken.contractAddress || !quoteToken.contractAddress) return;
    const loadExecutableQuotes = async () => {
      const [buyOut, sellOut] = await Promise.all([
        fetchRealOnChainQuote({ chainId: wallet.chainId || 56, fromAddress: quoteToken.contractAddress, toAddress: baseToken.contractAddress, fromAmount: 1, fromDecimals: quoteToken.decimals, toDecimals: baseToken.decimals }),
        fetchRealOnChainQuote({ chainId: wallet.chainId || 56, fromAddress: baseToken.contractAddress, toAddress: quoteToken.contractAddress, fromAmount: 1, fromDecimals: baseToken.decimals, toDecimals: quoteToken.decimals }),
      ]);
      if (cancelled) return;
      if (buyOut && buyOut > 0) setAskPrice(quoteToken.priceUsd / buyOut);
      if (sellOut && sellOut > 0) setBidPrice(sellOut * quoteToken.priceUsd);
    };
    void loadExecutableQuotes();
    return () => { cancelled = true; };
  }, [baseToken.contractAddress, baseToken.decimals, quoteToken.contractAddress, quoteToken.decimals, quoteToken.priceUsd, wallet.chainId]);

  const baseBalance = wallet.connected ? (wallet.balances[baseToken.symbol] ?? 0) : 0;
  const quoteBalance = wallet.connected ? (wallet.balances[quoteSymbol] ?? 0) : 0;
  const bnbBalance = wallet.connected ? (wallet.balances.BNB ?? 0) : 0;
  const avgEntry = wallet.connected ? (wallet.avgEntryPrices[baseToken.symbol] ?? undefined) : undefined;

  const tpPrice = parseFloat(tpStr) > 0 ? parseFloat(tpStr) : undefined;
  const slPrice = parseFloat(slStr) > 0 ? parseFloat(slStr) : undefined;

  const rawAmount = parseFloat(amountStr) || 0;
  const buyFromAmount =
    orderSideUnit === 'QUOTE'
      ? rawAmount
      : quoteToken.priceUsd > 0
      ? (rawAmount * basePrice) / quoteToken.priceUsd
      : 0;
  const sellFromAmount =
    orderSideUnit === 'BASE'
      ? rawAmount
      : basePrice > 0
      ? (rawAmount * quoteToken.priceUsd) / basePrice
      : 0;

  const isStable = isStablecoinPair(baseToken.symbol, quoteSymbol);
  const estFeePct = isStable
    ? (protocolSettings.stableSwapFeeBps / 10000) * 100
    : (protocolSettings.dexSwapFeeBps / 10000) * 100;
  const positionValueUsd = baseBalance * basePrice;
  const costBasisUsd = avgEntry ? baseBalance * avgEntry : 0;
  const unrealizedPnlUsd = avgEntry && baseBalance > 0 ? positionValueUsd - costBasisUsd : 0;
  const unrealizedPnlPct = costBasisUsd > 0 ? (unrealizedPnlUsd / costBasisUsd) * 100 : 0;

  const handlePreset = (pct: number) => {
    if (orderSideUnit === 'QUOTE') {
      setAmountStr((quoteBalance * pct).toFixed(quoteSymbol === 'BNB' ? 4 : 2));
    } else {
      setAmountStr((baseBalance * pct).toFixed(4));
    }
  };

  const handleTrade = async (side: 'BUY' | 'SELL') => {
    if (!wallet.connected) {
      setWalletModalOpen(true);
      return;
    }
    setSubmittingSide(side);
    try {
      if (side === 'BUY') {
        await executeSwap(quoteSymbol, baseToken.symbol, buyFromAmount, slippagePct);
      } else {
        await executeSwap(baseToken.symbol, quoteSymbol, sellFromAmount, slippagePct);
      }
    } finally {
      setSubmittingSide(null);
    }
  };

  const pairMarkers = useMemo(
    () => chartMarkers.filter((m) => m.symbol.toUpperCase() === baseToken.symbol.toUpperCase()),
    [chartMarkers, baseToken.symbol]
  );

  const activeChainLabel =
    wallet.chainId === 56 ? 'BSC Mainnet' : wallet.chainId === 97 ? 'BSC Testnet' : `Chain ${wallet.chainId}`;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
      {/* Terminal Header & Market Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center">
              <CandlestickChart className="w-5 h-5 text-[#00F5D4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight">
                  Pro Chart Terminal
                </h1>
                <span
                  className="text-[11px] font-mono-num text-[#39FF14] cursor-help"
                  title="0.00% on USDT/USDC (matching Lighter) · 0.10% on standard pairs (60% cheaper than PancakeSwap)"
                >
                  {isStable ? '0.00% Zero Fee' : '0.10% Fee'}
                </span>
              </div>
              <p className="text-xs font-mono-num text-slate-400">
                Forex-Style One-Click On-Chain Execution · {wallet.connected ? activeChainLabel : 'Connect Wallet to Trade'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pl-0 sm:pl-3">
            {tradableTokens.slice(0, 6).map((tok) => {
              const active = tok.symbol === baseToken.symbol;
              return (
                <button
                  key={tok.symbol}
                  onClick={() => setSelectedSymbol(tok.symbol)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono-num font-semibold transition-all ${
                    active
                      ? 'border-[#00F5D4]/60 bg-[#00F5D4]/15 text-white shadow-[0_0_16px_-6px_#00F5D4]'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  <TokenAvatar symbol={tok.symbol} accentColor={tok.accentColor} size={18} />
                  <span>{tok.symbol}/{quoteSymbol}</span>
                  <span className={tok.change24h >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}>
                    {tok.change24h >= 0 ? '+' : ''}
                    {tok.change24h.toFixed(1)}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quote Pair + Live Gas & Refresh */}
        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-xl bg-[#060B15] border border-white/10">
            {(['USDT', 'BNB'] as const).map((q) => (
              <button
                key={q}
                onClick={() => setQuoteSymbol(q)}
                className={`px-3 py-1 rounded-lg text-xs font-mono-num font-bold transition-colors ${
                  quoteSymbol === q ? 'bg-[#00F5D4]/20 text-[#00F5D4]' : 'text-slate-400 hover:text-white'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.03] text-xs font-mono-num text-slate-300">
            <Fuel className="w-3.5 h-3.5 text-[#00F5D4]" />
            <span>{gasGwei} Gwei</span>
          </div>
          {wallet.connected && (
            <button
              onClick={refreshOnChainBalances}
              disabled={balancesLoading}
              className="p-2 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-[#00F5D4]"
              title="Refresh live on-chain balances"
            >
              <RefreshCw className={`w-4 h-4 ${balancesLoading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Main Chart + Floating Forex-Style One-Click Order Panel */}
      <div className="relative glass-panel-cyan rounded-3xl p-4 sm:p-5 overflow-hidden">
        {/* Pair Info Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <TokenAvatar symbol={baseToken.symbol} accentColor={baseToken.accentColor} size={36} />
            <div>
              <p className="font-display font-bold text-lg text-white">
                {baseToken.symbol} / {quoteSymbol}
              </p>
              <p className="text-[11px] font-mono-num text-slate-400">
                Spread: 0.16% · Liq ${(baseToken.liquidityUsd / 1000).toFixed(0)}K · 24h Vol ${(baseToken.volume24hUsd / 1000).toFixed(0)}K
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num">
            <div>
              <span className="text-slate-400 mr-1.5">Available {baseToken.symbol}:</span>
              <span className="text-white font-bold">
                {wallet.connected ? baseBalance.toLocaleString(undefined, { maximumFractionDigits: 4 }) : '0.00'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">Available BNB:</span>
              <span className="text-[#00F5D4] font-bold">
                {wallet.connected ? bnbBalance.toFixed(4) : '0.00'}
              </span>
            </div>
            {quoteSymbol === 'USDT' && (
              <div>
                <span className="text-slate-400 mr-1.5">Available USDT:</span>
                <span className="text-[#39FF14] font-bold">
                  {wallet.connected ? quoteBalance.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '0.00'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Chart Area with Floating Order Ticket Overlay */}
        <div className="relative flex flex-col lg:block gap-4">
          <div className="w-full lg:pr-[312px]">
            <TradingChart
              symbol={baseToken.symbol}
              chainId={wallet.chainId || 56}
              currentPrice={basePrice}
              change24h={baseToken.change24h}
              accentColor={baseToken.accentColor}
              poolAddress={baseToken.pairAddress}
              entryPrice={avgEntry}
              takeProfitPrice={tpPrice}
              stopLossPrice={slPrice}
              markers={pairMarkers}
              tall
            />
          </div>

          {/* Floating One-Click Buy / Sell Trade Box */}
          <aside className="lg:absolute lg:top-12 lg:right-1 w-full lg:w-[292px] rounded-2xl bg-[#050A14]/95 backdrop-blur-xl border border-[#00F5D4]/35 shadow-[0_0_32px_-12px_rgba(0,245,212,0.5)] p-4 space-y-3.5 z-20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-display font-bold text-white uppercase tracking-wider">
                One-Click Execution
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono-num text-[#39FF14]">
                <ShieldCheck className="w-3 h-3" /> On-Chain
              </span>
            </div>

            {/* Unit Toggle + Amount */}
            <div className="p-3 rounded-xl bg-[#03060C] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Order Size</span>
                <div className="flex items-center gap-1 font-mono-num">
                  <button
                    onClick={() => setOrderSideUnit('QUOTE')}
                    className={`px-1.5 py-0.5 rounded ${orderSideUnit === 'QUOTE' ? 'bg-[#00F5D4]/20 text-[#00F5D4]' : 'text-slate-400'}`}
                  >
                    {quoteSymbol}
                  </button>
                  <button
                    onClick={() => setOrderSideUnit('BASE')}
                    className={`px-1.5 py-0.5 rounded ${orderSideUnit === 'BASE' ? 'bg-[#00F5D4]/20 text-[#00F5D4]' : 'text-slate-400'}`}
                  >
                    {baseToken.symbol}
                  </button>
                </div>
              </div>
              <input
                type="number"
                min="0"
                step="any"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full bg-transparent font-mono-num font-bold text-2xl text-white focus:outline-none"
              />
              <div className="grid grid-cols-4 gap-1">
                {[0.25, 0.5, 0.75, 1].map((pct) => (
                  <button
                    key={pct}
                    onClick={() => handlePreset(pct)}
                    className="py-1 rounded-lg bg-white/[0.05] hover:bg-[#00F5D4]/20 hover:text-[#00F5D4] text-[10px] font-mono-num font-semibold text-slate-300 border border-white/10 transition-colors"
                  >
                    {Math.round(pct * 100)}%
                  </button>
                ))}
              </div>
            </div>

            {/* Take Profit / Stop Loss Lines on Chart */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded-xl bg-[#03060C] border border-[#39FF14]/25">
                <label className="text-[10px] font-mono-num text-[#39FF14] block mb-0.5">
                  Take Profit ($)
                </label>
                <input
                  type="number"
                  step="any"
                  value={tpStr}
                  onChange={(e) => setTpStr(e.target.value)}
                  placeholder={(basePrice * 1.15).toFixed(priceDecimals)}
                  className="w-full bg-transparent text-xs font-mono-num font-semibold text-white placeholder:text-slate-600 focus:outline-none"
                />
              </div>
              <div className="p-2 rounded-xl bg-[#03060C] border border-rose-500/30">
                <label className="text-[10px] font-mono-num text-rose-400 block mb-0.5">
                  Stop Loss ($)
                </label>
                <input
                  type="number"
                  step="any"
                  value={slStr}
                  onChange={(e) => setSlStr(e.target.value)}
                  placeholder={(basePrice * 0.92).toFixed(priceDecimals)}
                  className="w-full bg-transparent text-xs font-mono-num font-semibold text-white placeholder:text-slate-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Slippage mini row */}
            <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400">
              <span>Slippage</span>
              <div className="flex items-center gap-1">
                {[0.5, 1.0, 2.0].map((v) => (
                  <button
                    key={v}
                    onClick={() => setSlippagePct(v)}
                    className={`px-1.5 py-0.5 rounded border ${
                      slippagePct === v
                        ? 'border-[#00F5D4]/50 bg-[#00F5D4]/15 text-[#00F5D4]'
                        : 'border-white/10 text-slate-400'
                    }`}
                  >
                    {v}%
                  </button>
                ))}
              </div>
            </div>

            {/* Live Cost & Gas Breakdown */}
            <div className="space-y-1 text-[11px] font-mono-num pt-2 border-t border-white/10">
              <div className="flex justify-between">
                <span
                  className="text-slate-400 font-sans cursor-help"
                  title="0.00% stablecoin pairs · 0.10% standard pairs (60% cheaper than PancakeSwap)"
                >
                  NanoSwap Fee
                </span>
                <span className="text-[#39FF14]">{isStable ? '0.00% (Zero Fee)' : `${estFeePct.toFixed(2)}%`}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">Est. Gas Fee</span>
                <span className="text-slate-200">
                  {estimatedSwapGasBnb.toFixed(5)} BNB (${estimatedSwapGasUsd.toFixed(2)})
                </span>
              </div>
            </div>

            {/* Instant BUY & SELL Buttons */}
            {!wallet.connected ? (
              <button
                onClick={() => setWalletModalOpen(true)}
                className="w-full py-3 rounded-xl led-btn-primary font-display font-bold text-sm flex items-center justify-center gap-2"
              >
                <Wallet className="w-4 h-4" /> Connect Wallet to Trade
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleTrade('BUY')}
                  disabled={submittingSide !== null || pendingTx.status === 'signing' || rawAmount <= 0 || askPrice === null || bidPrice === null}
                  className="py-3 px-2 rounded-xl bg-[#39FF14] hover:bg-[#52FF33] text-[#030508] font-display font-bold transition-all shadow-[0_0_20px_-6px_#39FF14] disabled:opacity-45 flex flex-col items-center justify-center"
                >
                  <span className="text-xs inline-flex items-center gap-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    {submittingSide === 'BUY' ? 'SIGN...' : 'BUY'}
                  </span>
                  <span className="text-[10px] font-mono-num opacity-80">
                    ${askPrice === null ? 'Quote unavailable' : askPrice.toFixed(priceDecimals)}
                  </span>
                </button>
                <button
                  onClick={() => handleTrade('SELL')}
                  disabled={submittingSide !== null || pendingTx.status === 'signing' || rawAmount <= 0 || askPrice === null || bidPrice === null}
                  className="py-3 px-2 rounded-xl bg-[#FF3B6B] hover:bg-[#FF547E] text-white font-display font-bold transition-all shadow-[0_0_20px_-6px_#FF3B6B] disabled:opacity-45 flex flex-col items-center justify-center"
                >
                  <span className="text-xs inline-flex items-center gap-0.5">
                    <ArrowDownRight className="w-3.5 h-3.5" />
                    {submittingSide === 'SELL' ? 'SIGN...' : 'SELL'}
                  </span>
                  <span className="text-[10px] font-mono-num opacity-85">
                    ${bidPrice === null ? 'Quote unavailable' : bidPrice.toFixed(priceDecimals)}
                  </span>
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Live Positions, Entry Price & PnL Strip Directly Below Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#00F5D4]" />
              Active Position — {baseToken.symbol}
            </h2>
            {wallet.connected && baseBalance > 0 && (
              <button
                onClick={() => sellAllPosition(baseToken.symbol)}
                className="px-3 py-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-300 transition-colors"
              >
                Close / Sell 100%
              </button>
            )}
          </div>

          {!wallet.connected ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-sm text-slate-400">Connect your BSC wallet to view real on-chain holdings and live PnL.</p>
              <button
                onClick={() => setWalletModalOpen(true)}
                className="text-xs font-semibold text-[#00F5D4] hover:underline"
              >
                Connect Wallet to Trade
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-num">
              <div className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                <p className="text-slate-400 font-sans mb-1">Holdings</p>
                <p className="text-white font-bold text-sm">
                  {baseBalance.toLocaleString(undefined, { maximumFractionDigits: 4 })} {baseToken.symbol}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                <p className="text-slate-400 font-sans mb-1">Avg Entry</p>
                <p className="text-[#00F5D4] font-bold text-sm">
                  {avgEntry ? `$${avgEntry.toFixed(priceDecimals)}` : '—'}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                <p className="text-slate-400 font-sans mb-1">Position Value</p>
                <p className="text-white font-bold text-sm">${positionValueUsd.toFixed(2)}</p>
              </div>
              <div className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                <p className="text-slate-400 font-sans mb-1">Unrealized PnL</p>
                <p className={`font-bold text-sm ${unrealizedPnlUsd >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>
                  {avgEntry && baseBalance > 0
                    ? `${unrealizedPnlUsd >= 0 ? '+' : ''}$${unrealizedPnlUsd.toFixed(2)} (${unrealizedPnlPct >= 0 ? '+' : ''}${unrealizedPnlPct.toFixed(1)}%)`
                    : '$0.00 (0.0%)'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Recent On-Chain Executions with BscScan Links */}
        <div className="xl:col-span-5 glass-panel rounded-3xl p-5">
          <h2 className="font-display font-bold text-base text-white mb-3">
            Recent On-Chain Trade Markers
          </h2>
          {swapHistory.length === 0 ? (
            <p className="text-xs text-slate-400 py-5 text-center">
              Confirmed swaps plot BUY/SELL arrows on the chart and appear here with BscScan links.
            </p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {swapHistory.slice(0, 6).map((sw) => (
                <div
                  key={sw.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#050912] border border-white/10 text-xs font-mono-num"
                >
                  <span className="text-slate-200 truncate">
                    {sw.fromAmount.toFixed(3)} {sw.fromSymbol} → {sw.toAmount.toFixed(3)} {sw.toSymbol}
                  </span>
                  <a
                    href={explorerTxUrl(sw.txHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#00F5D4] hover:underline shrink-0"
                  >
                    {sw.txHash.slice(0, 8)} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
