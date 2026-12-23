import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Droplets,
  ExternalLink,
  Flame,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { TokenAvatar } from './TokenAvatar';

export const PoolsPage: React.FC = () => {
  const {
    pools,
    tokens,
    burnedLps,
    wallet,
    addLiquidity,
    removeLiquidity,
    simulateTriDexArb,
  } = useNanoSwap();

  const [selectedPoolId, setSelectedPoolId] = useState<string>(pools[0]?.id ?? '');
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [amountAStr, setAmountAStr] = useState('500');
  const [removePct, setRemovePct] = useState(50);

  const selectedPool = pools.find((p) => p.id === selectedPoolId) ?? pools[0] ?? null;
  const priceA = selectedPool ? (tokens.find((t) => t.symbol === selectedPool.tokenA)?.priceUsd ?? 0) : 0;
  const priceB = selectedPool ? (tokens.find((t) => t.symbol === selectedPool.tokenB)?.priceUsd ?? 0) : 0;

  const amountA = parseFloat(amountAStr) || 0;
  const amountB = priceB > 0 && priceA > 0 ? (amountA * priceA) / priceB : 0;
  const addedValueUsd = amountA * priceA + amountB * priceB;
  const estAnnualYieldUsd = selectedPool ? addedValueUsd * (selectedPool.apr / 100) : 0;
  const totalTvl = useMemo(() => pools.reduce((acc, p) => acc + p.tvlUsd, 0), [pools]);

  // Live BSC token reference table derived strictly from DexScreener spot prices (zero mock spreads)
  const liveMarketRows = useMemo(() => {
    return tokens.filter((t) => t.priceUsd > 0 && t.liquidityUsd > 0).slice(0, 8);
  }, [tokens]);

  const handleAction = () => {
    if (!selectedPool) return;
    if (mode === 'add') addLiquidity(selectedPool.id, amountA, Number(amountB.toFixed(6)));
    else removeLiquidity(selectedPool.id, removePct);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-num text-[#00F5D4] mb-1.5">
            Tri-DEX Liquidity Engine · 60% NanoSwap / 25% PancakeSwap / 15% Biswap
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
            Pools, Spread Scanner &amp; LP Burn Explorer
          </h1>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-[11px] text-slate-400">Total Value Locked</p>
            <p className="font-mono-num font-bold text-xl text-white">${(totalTvl / 1_000_000).toFixed(2)}M</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Active Pools</p>
            <p className="font-mono-num font-bold text-xl text-[#00F5D4]">{pools.length}</p>
          </div>
        </div>
      </div>

      {/* Live BSC Liquidity & Price Reference (DexScreener) */}
      <div className="glass-panel-violet rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-[#00F5D4]" />
              Live BSC Market Depth (DexScreener)
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Real-time BNB Smart Chain prices, liquidity, and 24h volume fetched live from DexScreener API.
            </p>
          </div>
          <button
            onClick={simulateTriDexArb}
            className="led-btn-violet px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Sync Routers
          </button>
        </div>

        {liveMarketRows.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Loading live BNB Smart Chain market data from DexScreener...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Token</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Spot Price</th>
                  <th className="py-2.5 pr-4 font-medium text-right">24h Change</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Liquidity</th>
                  <th className="py-2.5 font-medium text-right">24h Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono-num">
                {liveMarketRows.map((tok) => {
                  const dec = tok.priceUsd < 0.01 ? 6 : tok.priceUsd < 10 ? 4 : 2;
                  return (
                    <tr key={tok.symbol} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <TokenAvatar symbol={tok.symbol} imageUrl={tok.imageUrl} accentColor={tok.accentColor} size={26} />
                          <span className="font-display font-bold text-sm text-white">${tok.symbol}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right text-[#00F5D4]">${tok.priceUsd.toFixed(dec)}</td>
                      <td className={`py-3 pr-4 text-right font-bold ${tok.change24h >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>
                        {tok.change24h >= 0 ? '+' : ''}{tok.change24h.toFixed(2)}%
                      </td>
                      <td className="py-3 pr-4 text-right text-white">
                        ${tok.liquidityUsd >= 1_000_000 ? `${(tok.liquidityUsd / 1_000_000).toFixed(2)}M` : `${(tok.liquidityUsd / 1000).toFixed(1)}K`}
                      </td>
                      <td className="py-3 text-right text-slate-300">
                        ${tok.volume24hUsd >= 1_000_000 ? `${(tok.volume24hUsd / 1_000_000).toFixed(2)}M` : `${(tok.volume24hUsd / 1000).toFixed(1)}K`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pools Table + Add/Remove Liquidity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Droplets className="w-4 h-4 text-[#00F5D4]" />
            <h3 className="font-display font-bold text-lg text-white">Active Liquidity Pools</h3>
          </div>
          {pools.length === 0 ? (
            <div className="py-10 text-center space-y-2 rounded-2xl bg-[#050912] border border-white/10">
              <p className="text-sm font-semibold text-white">No NanoSwap Native Pools Indexed Yet</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                NanoSwap contracts are pending deployment on this network. All live BSC swaps currently route via the official PancakeSwap V2 Router.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Pool</th>
                    <th className="py-2.5 pr-4 font-medium text-right">TVL</th>
                    <th className="py-2.5 pr-4 font-medium text-right">24h Vol</th>
                    <th className="py-2.5 pr-4 font-medium text-right">APR</th>
                    <th className="py-2.5 font-medium text-right">Your LP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {pools.map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedPoolId(p.id)}
                      className={`cursor-pointer transition-colors ${p.id === selectedPool?.id ? 'bg-[#00F5D4]/[0.08]' : 'hover:bg-white/[0.03]'}`}
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex -space-x-2">
                            <TokenAvatar symbol={p.tokenA} size={26} />
                            <TokenAvatar symbol={p.tokenB} size={26} />
                          </div>
                          <span className="font-display font-bold text-sm text-white">{p.tokenA} / {p.tokenB}</span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono-num text-white font-semibold">
                        ${p.tvlUsd >= 1_000_000 ? `${(p.tvlUsd / 1_000_000).toFixed(2)}M` : `${(p.tvlUsd / 1000).toFixed(1)}K`}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono-num text-slate-300">
                        ${p.volume24hUsd >= 1_000_000 ? `${(p.volume24hUsd / 1_000_000).toFixed(2)}M` : `${(p.volume24hUsd / 1000).toFixed(1)}K`}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono-num text-[#39FF14] font-semibold">{p.apr.toFixed(1)}%</td>
                      <td className="py-3.5 text-right font-mono-num text-white">{p.userLpTokens.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add/Remove Panel */}
        <div className="xl:col-span-5 glass-panel-cyan rounded-3xl p-5 sm:p-6 space-y-4">
          {!selectedPool ? (
            <div className="py-10 text-center space-y-2">
              <Droplets className="w-8 h-8 text-[#00F5D4]/60 mx-auto" />
              <p className="font-display font-bold text-lg text-white">Not Deployed Yet</p>
              <p className="text-xs text-slate-400">
                LP deposits and withdrawals activate once <code className="font-mono-num text-[#00F5D4]">NanoDexRouter</code> is deployed in <code className="font-mono-num">deployedAddresses.json</code>.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-lg text-white">{selectedPool.tokenA} / {selectedPool.tokenB}</h3>
                  <p className="text-xs font-mono-num text-[#39FF14]">
                    {selectedPool.apr.toFixed(1)}% APR · {selectedPool.feeRate === 0 ? '0.00% Zero-Fee Stable' : `${(selectedPool.feeRate * 100).toFixed(2)}% Swap Fee`}
                  </p>
                </div>
                <div className="flex p-1 rounded-xl bg-[#050912] border border-white/10">
                  <button onClick={() => setMode('add')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${mode === 'add' ? 'bg-[#00F5D4]/20 text-[#00F5D4]' : 'text-slate-400'}`}>
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                  <button onClick={() => setMode('remove')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${mode === 'remove' ? 'bg-amber-500/20 text-[#FFBE0B]' : 'text-slate-400'}`}>
                    <Minus className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>

              {mode === 'add' ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-[#050912] border border-white/10">
                    <div className="flex justify-between text-xs text-slate-400 mb-2">
                      <span>{selectedPool.tokenA} Deposit</span>
                      <span className="font-mono-num">Bal {(wallet.balances[selectedPool.tokenA] ?? 0).toFixed(2)}</span>
                    </div>
                    <input type="number" value={amountAStr} onChange={(e) => setAmountAStr(e.target.value)} className="w-full bg-transparent font-mono-num font-bold text-2xl text-white focus:outline-none" />
                  </div>
                  <div className="p-4 rounded-2xl bg-[#050912] border border-white/10">
                    <div className="flex justify-between text-xs text-slate-400 mb-2">
                      <span>{selectedPool.tokenB} Matched</span>
                      <span className="font-mono-num">Bal {(wallet.balances[selectedPool.tokenB] ?? 0).toFixed(2)}</span>
                    </div>
                    <p className="font-mono-num font-bold text-2xl text-[#00F5D4]">{amountB.toFixed(4)}</p>
                  </div>
                  <div className="flex justify-between text-xs font-mono-num pt-1">
                    <span className="text-slate-400 font-sans">Est. Annual Yield</span>
                    <span className="text-[#39FF14] font-semibold inline-flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" /> +${estAnnualYieldUsd.toFixed(2)}/yr</span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#050912] border border-white/10 space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Remove %</span>
                    <span className="font-mono-num font-bold text-2xl text-[#FFBE0B]">{removePct}%</span>
                  </div>
                  <input type="range" min={10} max={100} step={5} value={removePct} onChange={(e) => setRemovePct(Number(e.target.value))} className="w-full accent-[#FFBE0B]" />
                </div>
              )}

              <button onClick={handleAction} disabled={mode === 'remove' && selectedPool.userLpTokens <= 0} className="w-full py-3.5 rounded-2xl led-btn-primary font-display font-bold text-base disabled:opacity-45">
                {mode === 'add' ? 'Supply Liquidity' : `Remove ${removePct}% Liquidity`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Liquidity Lock & Burn Explorer */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#FFBE0B]" />
            <div>
              <h3 className="font-display font-bold text-lg text-white">Liquidity Lock &amp; Burn Explorer</h3>
              <p className="text-xs text-slate-400">Verifiable dead-address LP burns from graduated Tri-DEX tokens</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono-num text-[#39FF14]">
            <Lock className="w-3.5 h-3.5" /> Dead-Address Verified
          </span>
        </div>

        {burnedLps.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 rounded-2xl bg-[#050912] border border-white/10">
            No graduated LP burn transactions recorded on-chain yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Project</th>
                  <th className="py-2.5 pr-4 font-medium">DEX Split</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Burned %</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Burned Value</th>
                  <th className="py-2.5 font-medium text-right">Dead Tx Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono-num">
                {burnedLps.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <TokenAvatar symbol={b.symbol} size={26} />
                        <div>
                          <p className="font-display font-bold text-sm text-white">{b.name}</p>
                          <p className="text-[10px] text-slate-400">{b.pair}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-300 font-sans text-xs">{b.dexSplit}</td>
                    <td className="py-3 pr-4 text-right text-[#39FF14] font-bold">{b.burnedPercent}%</td>
                    <td className="py-3 pr-4 text-right text-white">${b.burnedValueUsd.toLocaleString()}</td>
                    <td className="py-3 text-right">
                      <a
                        href={`https://bscscan.com/tx/${b.burnTxHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#00F5D4] hover:underline"
                      >
                        {b.burnTxHash.slice(0, 12)}... <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
