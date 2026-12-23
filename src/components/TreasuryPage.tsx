import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExternalLink, RefreshCw, Vault, Zap } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { BurnFloorTreasuryWidget } from './BurnFloorTreasuryWidget';

const SPLIT_DATA = [
  { name: 'Protocol Reserve Vault', value: 50, color: '#FFBE0B' },
  { name: 'NanoSwap $NANO Auto-LP', value: 25, color: '#00F5D4' },
  { name: 'External DEX Auto-LP (Pancake + Biswap)', value: 25, color: '#9D4EDD' },
];

export const TreasuryPage: React.FC = () => {
  const {
    pendingTreasuryUsd,
    protocolSettings,
    treasuryPayouts,
    totalVolumeUsd,
    totalFeesCollectedUsd,
    tokensCreatedTotal,
    totalDistributedTreasuryUsd,
    triggerTreasurySplit,
  } = useNanoSwap();

  const progressPct = Math.min(
    100,
    (pendingTreasuryUsd / Math.max(1, protocolSettings.treasuryThresholdUsd)) * 100
  );

  const chartPayoutData = [...treasuryPayouts]
    .slice(0, 8)
    .reverse()
    .map((p) => ({
      name: p.id.toUpperCase(),
      Vault: Number(p.adminProfitUsd.toFixed(2)),
      NanoLP: Number(p.nanoswapLpUsd.toFixed(2)),
      ExtLP: Number(p.externalDexLpUsd.toFixed(2)),
    }));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <p className="text-xs font-mono-num text-[#39FF14] mb-1.5">
          Self-Sustaining On-Chain Auto-Splitter · ${protocolSettings.treasuryThresholdUsd} USDT Trigger
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
          Treasury Flywheel &amp; Protocol Analytics
        </h1>
      </div>

      {/* Live Burn Floor (1% → 500M) & Treasury Split Counter */}
      <BurnFloorTreasuryWidget />

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-400">Total Protocol Volume</p>
          <p className="font-mono-num font-bold text-2xl sm:text-3xl text-white mt-1">
            ${(totalVolumeUsd / 1_000_000).toFixed(2)}M
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-400">Total Fees Collected</p>
          <p className="font-mono-num font-bold text-2xl sm:text-3xl text-[#00F5D4] mt-1">
            ${totalFeesCollectedUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-400">Total Tokens Created</p>
          <p className="font-mono-num font-bold text-2xl sm:text-3xl text-[#39FF14] mt-1">
            {tokensCreatedTotal}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-400">Auto-Distributed</p>
          <p className="font-mono-num font-bold text-2xl sm:text-3xl text-[#FFBE0B] mt-1">
            ${totalDistributedTreasuryUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      {/* Auto-Splitter Meter + Ratio Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 glass-panel-cyan rounded-3xl p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center">
                <Vault className="w-5.5 h-5.5 text-[#00F5D4]" />
              </div>
              <div>
                <h2 className="font-display font-bold text-xl text-white">Accumulated Fee Meter</h2>
                <p className="text-xs text-slate-400">
                  Auto-executes 50 / 25 / 25 split at ${protocolSettings.treasuryThresholdUsd} USDT
                </p>
              </div>
            </div>
            <button
              onClick={() => triggerTreasurySplit(true)}
              disabled={pendingTreasuryUsd <= 0}
              className="led-btn-primary px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 disabled:opacity-45"
            >
              <RefreshCw className="w-4 h-4" /> Trigger Split Now
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="font-mono-num font-bold text-4xl text-white">
                ${pendingTreasuryUsd.toFixed(2)}
                <span className="text-base text-slate-400 font-normal">
                  {' '} / ${protocolSettings.treasuryThresholdUsd.toFixed(2)} USDT
                </span>
              </span>
              <span className="font-mono-num font-bold text-xl text-[#00F5D4]">
                {progressPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-5 rounded-full bg-[#04070D] border border-white/15 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full relative led-bar-sheen bg-gradient-to-r from-[#FFBE0B] via-[#00F5D4] to-[#39FF14] transition-all duration-500"
                style={{ width: `${Math.max(2, progressPct)}%` }}
              />
            </div>
            <p className="text-xs text-slate-300">
              Swap fees (0.10% standard / 0.00% stablecoins), post-promo curve fees (0.25%), graduation fees ($1.50 promo / $2.00 standard), 1% external $NANO DEX tax, and silent background settlement fees automatically fuel this flywheel.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-[#050912] border border-[#FFBE0B]/30">
              <p className="text-xs text-slate-400">50% Protocol Reserve</p>
              <p className="font-mono-num font-bold text-xl text-[#FFBE0B] mt-1">${(pendingTreasuryUsd * 0.5).toFixed(2)}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#050912] border border-[#00F5D4]/30">
              <p className="text-xs text-slate-400">25% NanoSwap LP</p>
              <p className="font-mono-num font-bold text-xl text-[#00F5D4] mt-1">${(pendingTreasuryUsd * 0.25).toFixed(2)}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#050912] border border-[#9D4EDD]/30">
              <p className="text-xs text-slate-400">25% External DEX LP</p>
              <p className="font-mono-num font-bold text-xl text-[#C77DFF] mt-1">${(pendingTreasuryUsd * 0.25).toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 glass-panel-violet rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="font-display font-bold text-lg text-white">Auto-Split Ratio</h3>
              <p className="text-xs text-slate-400">Continuous on-chain buyback &amp; LP growth</p>
            </div>
            <Zap className="w-5 h-5 text-[#C77DFF]" />
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={SPLIT_DATA} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={90} paddingAngle={4} stroke="#050912" strokeWidth={2}>
                  {SPLIT_DATA.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#070C15', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px', color: '#FFFFFF', fontSize: '12px' }}
                  formatter={(value) => [`${value ?? 0}%`, 'Share']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 text-xs">
            {SPLIT_DATA.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-300">{item.name}</span>
                </div>
                <span className="font-mono-num font-bold text-white">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Breakdown Chart + Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 glass-panel rounded-3xl p-6">
          <h3 className="font-display font-bold text-lg text-white mb-4">Recent Split History (USDT)</h3>
          {chartPayoutData.length === 0 ? (
            <div className="h-[250px] w-full flex items-center justify-center rounded-2xl bg-[#050912] border border-white/10 text-xs text-slate-400 text-center px-4">
              No on-chain Treasury splits recorded yet. History plots automatically once fees hit the split threshold.
            </div>
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartPayoutData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#070C15', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px', fontSize: '12px' }} />
                  <Bar dataKey="Vault" stackId="a" fill="#FFBE0B" />
                  <Bar dataKey="NanoLP" stackId="a" fill="#00F5D4" />
                  <Bar dataKey="ExtLP" stackId="a" fill="#9D4EDD" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="xl:col-span-7 glass-panel rounded-3xl p-6">
          <h3 className="font-display font-bold text-lg text-white mb-4">Executed Treasury Splits</h3>
          {treasuryPayouts.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-[#050912] border border-white/10 text-xs text-slate-400 px-4">
              No executed splits yet — waiting for live on-chain fee accumulation.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Split ID</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Total</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Reserve (50%)</th>
                    <th className="py-2.5 pr-4 font-medium text-right">NanoSwap LP</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Ext DEX LP</th>
                    <th className="py-2.5 font-medium text-right">Tx</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-mono-num">
                  {treasuryPayouts.slice(0, 7).map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 text-white font-semibold">{p.id.toUpperCase()}</td>
                      <td className="py-3 pr-4 text-right text-white">${p.totalUsd.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-right text-[#FFBE0B]">${p.adminProfitUsd.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-right text-[#00F5D4]">${p.nanoswapLpUsd.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-right text-[#C77DFF]">${p.externalDexLpUsd.toFixed(2)}</td>
                      <td className="py-3 text-right">
                        <a href={`https://bscscan.com/tx/${p.txHash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#00F5D4] hover:underline">
                          {p.txHash.slice(0, 7)} <ExternalLink className="w-3 h-3" />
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
    </div>
  );
};
