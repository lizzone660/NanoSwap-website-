import React from 'react';
import { Flame, Vault } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';

export const BurnFloorTreasuryWidget: React.FC = () => {
  const {
    nanoBurnedTotal,
    pendingTreasuryUsd,
    protocolSettings,
    totalFeesCollectedUsd,
    nanoDeployed,
    launchpadDeployed,
  } = useNanoSwap();

  const burnTarget = 500_000_000;
  const burnPct = nanoDeployed ? Math.min(100, (nanoBurnedTotal / burnTarget) * 100) : 0;
  const splitThreshold = Math.max(25, Math.min(50, protocolSettings.treasuryThresholdUsd || 25));
  const treasuryPct = launchpadDeployed ? Math.min(100, (pendingTreasuryUsd / splitThreshold) * 100) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Live Burn Floor Counter */}
      <div className="glass-panel rounded-2xl p-4 space-y-2.5 border border-[#FFBE0B]/25">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[#FFBE0B]" /> $NANO Burn Floor (1% → 500M)
          </span>
          <span className="font-mono-num text-[11px] font-bold text-[#FFBE0B]">
            {nanoDeployed ? `${burnPct.toFixed(3)}%` : 'Not Deployed Yet'}
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-[#04070D] border border-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FFBE0B] to-[#39FF14]"
            style={{ width: `${burnPct > 0 ? Math.max(1.2, burnPct) : 0}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400">
          <span>
            Burned: <strong className="text-white">{nanoDeployed ? nanoBurnedTotal.toLocaleString() : '0'}</strong> $NANO
          </span>
          <span>Floor: 500,000,000</span>
        </div>
      </div>

      {/* Live Treasury Auto-Split Counter */}
      <div className="glass-panel rounded-2xl p-4 space-y-2.5 border border-[#00F5D4]/25">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
            <Vault className="w-4 h-4 text-[#00F5D4]" /> Treasury Split ($25–$50 Auto)
          </span>
          <span className="font-mono-num text-[11px] font-bold text-[#39FF14]">
            {launchpadDeployed ? `$${pendingTreasuryUsd.toFixed(2)} / $${splitThreshold.toFixed(0)}` : 'Not Deployed Yet'}
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-[#04070D] border border-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#00F5D4] to-[#9D4EDD]"
            style={{ width: `${treasuryPct > 0 ? Math.max(2, treasuryPct) : 0}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400">
          <span>
            Total Fees: <strong className="text-[#00F5D4]">${launchpadDeployed ? totalFeesCollectedUsd.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '0.00'}</strong>
          </span>
          <span>{launchpadDeployed ? `${treasuryPct.toFixed(0)}% to split` : 'Awaiting deploy'}</span>
        </div>
      </div>
    </div>
  );
};
