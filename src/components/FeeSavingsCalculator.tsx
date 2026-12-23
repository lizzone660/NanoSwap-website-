import React, { useMemo, useState } from 'react';
import { Calculator, Flame, Info, Sparkles } from 'lucide-react';
import { COMPETITOR_FEES, NANOSWAP_FEES } from '../utils/fees';

type CalcTab = 'swap' | 'launch';

export const FeeSavingsCalculator: React.FC = () => {
  const [tab, setTab] = useState<CalcTab>('swap');

  // Swap mode state
  const [monthlyVol, setMonthlyVol] = useState<number>(25000);
  const [pairType, setPairType] = useState<'standard' | 'stable'>('standard');

  // Launchpad mode state
  const [tokensLaunched, setTokensLaunched] = useState<number>(3);
  const [curveVolPerToken, setCurveVolPerToken] = useState<number>(50000);
  const [isPromo, setIsPromo] = useState<boolean>(true);

  const nanoSwapFeePct = pairType === 'stable' ? NANOSWAP_FEES.swapStablePct : NANOSWAP_FEES.swapStandardPct;

  const swapRows = useMemo(() => {
    return COMPETITOR_FEES.map((c) => {
      const feePct = pairType === 'stable' ? c.stableSwapFeePct : c.swapFeePct;
      const monthlyFee = monthlyVol * (feePct / 100);
      const nanoMonthlyFee = monthlyVol * (nanoSwapFeePct / 100);
      const monthlySaved = Math.max(0, monthlyFee - nanoMonthlyFee);
      const yearlySaved = monthlySaved * 12;
      return {
        ...c,
        feePct,
        monthlyFee,
        monthlySaved,
        yearlySaved,
      };
    });
  }, [monthlyVol, nanoSwapFeePct, pairType]);

  const maxSwapFee = useMemo(() => Math.max(1, ...swapRows.map((r) => r.monthlyFee)), [swapRows]);

  const launchRows = useMemo(() => {
    const nanoCurvePct = isPromo ? NANOSWAP_FEES.curvePromoPct : NANOSWAP_FEES.curveStandardPct;
    const nanoGradUsd = isPromo ? NANOSWAP_FEES.graduationPromoUsd : NANOSWAP_FEES.graduationStandardUsd;
    const nanoTotal =
      tokensLaunched * (NANOSWAP_FEES.tokenCreationUsd + curveVolPerToken * (nanoCurvePct / 100) + nanoGradUsd);

    const platforms = [
      {
        id: 'nanoswap',
        name: isPromo ? 'NanoSwap (First 250 Promo)' : 'NanoSwap (Standard)',
        accent: '#00F5D4',
        createUsd: 0,
        curvePct: nanoCurvePct,
        gradUsd: nanoGradUsd,
      },
      {
        id: 'pumpfun',
        name: 'Pump.fun',
        accent: '#FB7185',
        createUsd: 0,
        curvePct: 1.25,
        gradUsd: 3.0,
      },
      {
        id: 'moonshot',
        name: 'Moonshot EVM',
        accent: '#C77DFF',
        createUsd: 0,
        curvePct: 0.5,
        gradUsd: 400,
      },
    ];

    return platforms.map((p) => {
      const total = tokensLaunched * (p.createUsd + curveVolPerToken * (p.curvePct / 100) + p.gradUsd);
      return {
        ...p,
        total,
        savedVsNano: Math.max(0, total - nanoTotal),
      };
    });
  }, [tokensLaunched, curveVolPerToken, isPromo]);

  const maxLaunchCost = useMemo(() => Math.max(1, ...launchRows.map((r) => r.total)), [launchRows]);
  const bestAnnualSwapSavings = useMemo(
    () => Math.max(...swapRows.map((r) => r.yearlySaved)),
    [swapRows]
  );

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
      {/* Header + Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#39FF14]/15 border border-[#39FF14]/35 flex items-center justify-center">
            <Calculator className="w-4.5 h-4.5 text-[#39FF14]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-base sm:text-lg text-white">
                Global Fee Savings Calculator
              </h3>
              <span
                className="text-slate-400 hover:text-[#00F5D4] cursor-help"
                title="Compare NanoSwap's real-time fees against Pump.fun, Moonshot, PancakeSwap, and Uniswap."
              >
                <Info className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="text-[11px] font-mono-num text-[#39FF14]">
              $0.00 Creation · 0.00% Stable Swaps · 0.10% Standard Swaps
            </p>
          </div>
        </div>

        <div className="flex p-1 rounded-xl bg-[#050912] border border-white/10">
          <button
            onClick={() => setTab('swap')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              tab === 'swap' ? 'bg-[#00F5D4]/20 text-[#00F5D4]' : 'text-slate-400 hover:text-white'
            }`}
          >
            DEX Swaps
          </button>
          <button
            onClick={() => setTab('launch')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              tab === 'launch' ? 'bg-[#39FF14]/20 text-[#39FF14]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Launchpad &amp; Curve
          </button>
        </div>
      </div>

      {/* ===== TAB 1: DEX SWAP SAVINGS ===== */}
      {tab === 'swap' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPairType('standard')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono-num font-semibold transition-colors ${
                  pairType === 'standard'
                    ? 'border-[#00F5D4]/60 bg-[#00F5D4]/15 text-[#00F5D4]'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                }`}
              >
                Standard Pairs (0.10%)
              </button>
              <button
                onClick={() => setPairType('stable')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono-num font-semibold transition-colors ${
                  pairType === 'stable'
                    ? 'border-[#39FF14]/60 bg-[#39FF14]/15 text-[#39FF14]'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                }`}
              >
                Stablecoin USDT/USDC (0.00%)
              </button>
            </div>
            <span className="text-xs font-mono-num text-[#39FF14] font-semibold">
              Up to +${bestAnnualSwapSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })}/yr saved
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Monthly Swap Volume</span>
              <span className="font-mono-num font-bold text-white">
                ${monthlyVol.toLocaleString()} / mo
              </span>
            </div>
            <input
              type="range"
              min={1000}
              max={500000}
              step={1000}
              value={monthlyVol}
              onChange={(e) => setMonthlyVol(Number(e.target.value))}
              className="w-full accent-[#00F5D4]"
            />
          </div>

          {/* Real-Time Comparison Bars vs 4 Competitors */}
          <div className="space-y-2.5 pt-1">
            {swapRows.map((row) => {
              const widthPct = maxSwapFee > 0 ? Math.max(row.feePct === 0 ? 1.5 : 4, (row.monthlyFee / maxSwapFee) * 100) : 2;
              const isNano = row.id === 'nanoswap';
              return (
                <div
                  key={row.id}
                  className={`p-3 rounded-2xl border transition-colors ${
                    isNano
                      ? 'bg-[#00F5D4]/[0.08] border-[#00F5D4]/45'
                      : 'bg-[#050912] border-white/[0.08]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-white">{row.name}</span>
                      <span
                        className="font-mono-num font-semibold text-[11px]"
                        style={{ color: row.accent }}
                      >
                        {row.feePct === 0 ? '0.00% FREE' : `${row.feePct.toFixed(2)}%`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono-num">
                      <span className={isNano ? 'text-[#00F5D4] font-bold' : 'text-slate-300'}>
                        ${row.monthlyFee.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo
                      </span>
                      {!isNano && (
                        <span className="text-[#39FF14] font-semibold">
                          Save ${row.yearlySaved.toLocaleString(undefined, { maximumFractionDigits: 0 })}/yr
                        </span>
                      )}
                      {isNano && (
                        <span className="text-[#39FF14] inline-flex items-center gap-1 font-bold">
                          <Sparkles className="w-3 h-3" /> Lowest
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: row.accent,
                        boxShadow: isNano ? `0 0 12px ${row.accent}` : undefined,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ===== TAB 2: LAUNCHPAD, CURVE & GRADUATION SAVINGS ===== */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPromo(true)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono-num font-semibold inline-flex items-center gap-1 ${
                  isPromo
                    ? 'border-[#39FF14]/60 bg-[#39FF14]/15 text-[#39FF14]'
                    : 'border-white/10 bg-white/[0.03] text-slate-400'
                }`}
              >
                <Flame className="w-3.5 h-3.5" /> First 250 Promo (0% Curve · $1.50 Grad)
              </button>
              <button
                onClick={() => setIsPromo(false)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono-num font-semibold ${
                  !isPromo
                    ? 'border-[#00F5D4]/60 bg-[#00F5D4]/15 text-[#00F5D4]'
                    : 'border-white/10 bg-white/[0.03] text-slate-400'
                }`}
              >
                Post-Promo (0.25% Curve · $2.00 Grad)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                <span>Tokens Launched</span>
                <span className="font-mono-num font-bold text-white">{tokensLaunched}</span>
              </div>
              <input
                type="range"
                min={1}
                max={25}
                step={1}
                value={tokensLaunched}
                onChange={(e) => setTokensLaunched(Number(e.target.value))}
                className="w-full accent-[#39FF14]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                <span>Curve Volume / Token</span>
                <span className="font-mono-num font-bold text-white">
                  ${curveVolPerToken.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={5000}
                max={250000}
                step={5000}
                value={curveVolPerToken}
                onChange={(e) => setCurveVolPerToken(Number(e.target.value))}
                className="w-full accent-[#00F5D4]"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {launchRows.map((row) => {
              const widthPct = maxLaunchCost > 0 ? Math.max(row.total === 0 ? 1.5 : 4, (row.total / maxLaunchCost) * 100) : 2;
              const isNano = row.id === 'nanoswap';
              return (
                <div
                  key={row.id}
                  className={`p-3 rounded-2xl border ${
                    isNano
                      ? 'bg-[#00F5D4]/[0.08] border-[#00F5D4]/45'
                      : 'bg-[#050912] border-white/[0.08]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                    <div>
                      <span className="font-display font-bold text-white mr-2">{row.name}</span>
                      <span className="text-[11px] font-mono-num text-slate-400">
                        $0.00 create · {row.curvePct.toFixed(2)}% curve · ${row.gradUsd.toFixed(2)} grad
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono-num">
                      <span className={isNano ? 'text-[#00F5D4] font-bold' : 'text-slate-300'}>
                        ${row.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      {!isNano && (
                        <span className="text-[#39FF14] font-semibold">
                          Save ${row.savedVsNano.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: row.accent,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Cheat-Sheet Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-white/[0.08] text-center text-[11px]">
        <div className="p-2.5 rounded-xl bg-[#050912] border border-white/10">
          <p className="text-slate-400">Token Creation</p>
          <p className="font-mono-num font-bold text-[#39FF14] mt-0.5">$0.00 FREE</p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#050912] border border-white/10">
          <p className="text-slate-400">Curve Fee</p>
          <p className="font-mono-num font-bold text-[#00F5D4] mt-0.5">0.00% / 0.25%</p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#050912] border border-white/10">
          <p className="text-slate-400">Graduation Fee</p>
          <p className="font-mono-num font-bold text-[#FFBE0B] mt-0.5">$1.50 / $2.00</p>
        </div>
        <div className="p-2.5 rounded-xl bg-[#050912] border border-white/10">
          <p className="text-slate-400">Swap Fee</p>
          <p className="font-mono-num font-bold text-[#00F5D4] mt-0.5">0% Stable / 0.10%</p>
        </div>
      </div>
    </div>
  );
};
