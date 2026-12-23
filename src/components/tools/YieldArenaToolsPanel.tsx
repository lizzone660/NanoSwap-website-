import React, { useEffect, useMemo, useState } from 'react';
import { Award, Clock, Coins, Swords, Trophy } from 'lucide-react';
import { useNanoSwap } from '../../context/NanoSwapContext';
import { TokenAvatar } from '../TokenAvatar';

interface Props {
  toolId: string;
}

export const YieldArenaToolsPanel: React.FC<Props> = ({ toolId }) => {
  const {
    wallet,
    tokens,
    launchpadTokens,
    totalFeesCollectedUsd,
    totalDistributedTreasuryUsd,
    bnbPriceUsd,
    recordToolExecution,
    setWalletModalOpen,
  } = useNanoSwap();

  // #16 Staking
  const [stakeNano, setStakeNano] = useState('1000');

  // #17 Prediction Arena
  const [predSymbol, setPredSymbol] = useState('BNB');
  const [predStakeUsd, setPredStakeUsd] = useState('25');
  const [predSide, setPredSide] = useState<'UP' | 'DOWN'>('UP');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // #18 PvP Battle
  const activeCurves = useMemo(
    () => [...launchpadTokens].sort((a, b) => b.progress - a.progress),
    [launchpadTokens]
  );
  const [pvpAId, setPvpAId] = useState(activeCurves[0]?.id ?? '');
  const [pvpBId, setPvpBId] = useState(activeCurves[1]?.id ?? '');
  const [pvpUsd, setPvpUsd] = useState('20');
  const [pvpPick, setPvpPick] = useState<'A' | 'B'>('A');

  // #19 NanoPass
  const [passQty, setPassQty] = useState('1');

  // #20 Raid Bounty
  const [bountyUsd, setBountyUsd] = useState('100');
  const [bountyTasks, setBountyTasks] = useState('25');
  const [bountyTag, setBountyTag] = useState('#NanoSwapBSC');

  useEffect(() => {
    if (toolId !== 'prediction-arena') return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [toolId]);

  const inputClass =
    'w-full px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-[#00F5D4]/60';
  const selectClass =
    'w-full px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F5D4]/60';

  const renderActionBtn = (label: string, onClick: () => void) =>
    wallet.connected ? (
      <button onClick={onClick} className="w-full py-3 rounded-xl led-btn-primary text-sm font-bold transition-transform active:scale-[0.99]">
        {label}
      </button>
    ) : (
      <button onClick={() => setWalletModalOpen(true)} className="w-full py-3 rounded-xl led-btn-primary text-sm font-bold">
        Connect Wallet to Execute
      </button>
    );

  if (toolId === 'nano-staking') {
    const nanoTok = tokens.find((t) => t.symbol === 'NANO');
    const nanoPrice = nanoTok?.priceUsd ?? 0;
    const realNanoBal = wallet.connected ? wallet.balances.NANO ?? 0 : 0;
    const stakeQty = Math.max(0, parseFloat(stakeNano) || 0);
    const stakeUsd = stakeQty * nanoPrice;
    const earlyUnstakeFeeUsd = stakeUsd * 0.01;
    const treasuryPoolShareHint = totalDistributedTreasuryUsd * 0.25;

    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Stake Amount ($NANO)</label>
          <input type="number" min="0" step="any" value={stakeNano} onChange={(e) => setStakeNano(e.target.value)} className={inputClass} />
          <p className="text-[11px] font-mono-num text-slate-400">
            Real Wallet $NANO: <span className="text-white">{realNanoBal.toFixed(2)} NANO</span> (${(realNanoBal * nanoPrice).toFixed(2)})
          </p>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Coins className="w-3.5 h-3.5 text-[#39FF14]" /> Stake USD Value</span><span className="text-white font-bold">${stakeUsd.toFixed(2)}</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Protocol Fees Collected (All-Time)</span><span className="text-[#00F5D4]">${totalFeesCollectedUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Auto-LP / Buyback Treasury Flow</span><span className="text-[#39FF14]">${treasuryPoolShareHint.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Early Unstake Fee (1.00% → Treasury)</span><span className="text-amber-300">${earlyUnstakeFeeUsd.toFixed(2)}</span></div>
        </div>
        {renderActionBtn(`Queue $NANO Stake (${stakeQty.toLocaleString()} NANO)`, () => {
          recordToolExecution('Single-Sided $NANO Staking', 0, `Stake ${stakeQty} $NANO ($${stakeUsd.toFixed(2)})`, 'green');
        })}
      </div>
    );
  }

  if (toolId === 'prediction-arena') {
    const tok = tokens.find((t) => t.symbol === predSymbol) ?? tokens[0];
    const stakeUsd = Math.max(1, parseFloat(predStakeUsd) || 25);
    const feeUsd = stakeUsd * 0.015;
    const roundMs = 300_000;
    const remainingSec = Math.ceil((roundMs - (nowMs % roundMs)) / 1000);
    const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
    const ss = String(remainingSec % 60).padStart(2, '0');
    const roundNum = Math.floor(nowMs / roundMs);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-2xl bg-[#050912] border border-[#FFBE0B]/35">
          <div>
            <p className="text-[11px] text-slate-400 font-mono-num">UTC ROUND #{roundNum}</p>
            <p className="font-mono-num font-bold text-2xl text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#FFBE0B]" /> {mm}:{ss}
            </p>
          </div>
          <div className="text-right font-mono-num">
            <p className="text-xs text-slate-400">Live ${predSymbol}</p>
            <p className="text-lg font-bold text-[#00F5D4]">${(tok?.priceUsd ?? 0) < 0.01 ? (tok?.priceUsd ?? 0).toFixed(6) : (tok?.priceUsd ?? 0).toFixed(3)}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <select value={predSymbol} onChange={(e) => setPredSymbol(e.target.value)} className={selectClass}>
            {tokens.slice(0, 6).map((t) => <option key={t.symbol} value={t.symbol}>${t.symbol}</option>)}
          </select>
          <input type="number" min="1" value={predStakeUsd} onChange={(e) => setPredStakeUsd(e.target.value)} className={inputClass} />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={() => setPredSide('UP')} className={`py-2.5 rounded-xl font-bold text-sm border ${predSide === 'UP' ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]' : 'border-white/10 bg-white/[0.03] text-slate-400'}`}>
            ▲ UP
          </button>
          <button onClick={() => setPredSide('DOWN')} className={`py-2.5 rounded-xl font-bold text-sm border ${predSide === 'DOWN' ? 'border-rose-500 bg-rose-500/15 text-rose-300' : 'border-white/10 bg-white/[0.03] text-slate-400'}`}>
            ▼ DOWN
          </button>
        </div>
        <div className="rounded-xl bg-[#050912] border border-white/10 p-3 flex justify-between text-xs font-mono-num">
          <span className="text-slate-400 font-sans">Pool Fee (1.5% → Treasury)</span>
          <span className="text-[#39FF14] font-bold">${feeUsd.toFixed(3)}</span>
        </div>
        {renderActionBtn(`Enter ${predSide} on $${predSymbol} ($${stakeUsd})`, () => {
          recordToolExecution('5-Min Prediction Arena', feeUsd, `${predSide} $${stakeUsd} on $${predSymbol} (Round #${roundNum})`, 'amber');
        })}
      </div>
    );
  }

  if (toolId === 'pvp-battle') {
    const tokA = activeCurves.find((t) => t.id === pvpAId) ?? activeCurves[0];
    const tokB = activeCurves.find((t) => t.id === pvpBId) ?? activeCurves[1];
    const stake = Math.max(1, parseFloat(pvpUsd) || 20);
    const feeUsd = stake * 0.002;
    const picked = pvpPick === 'A' ? tokA : tokB;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <select value={pvpAId} onChange={(e) => setPvpAId(e.target.value)} className={selectClass}>
            {activeCurves.map((t) => <option key={t.id} value={t.id}>${t.symbol} ({t.progress.toFixed(1)}%)</option>)}
          </select>
          <select value={pvpBId} onChange={(e) => setPvpBId(e.target.value)} className={selectClass}>
            {activeCurves.map((t) => <option key={t.id} value={t.id}>${t.symbol} ({t.progress.toFixed(1)}%)</option>)}
          </select>
        </div>
        {tokA && tokB && (
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'A' as const, tok: tokA },
              { key: 'B' as const, tok: tokB },
            ].map(({ key, tok }) => (
              <button
                key={key}
                onClick={() => setPvpPick(key)}
                className={`p-3.5 rounded-2xl border text-left space-y-2 ${pvpPick === key ? 'border-[#9D4EDD] bg-[#9D4EDD]/15' : 'border-white/10 bg-[#050912]'}`}
              >
                <div className="flex items-center gap-2">
                  <TokenAvatar symbol={tok.symbol} imageUrl={tok.imageUrl} accentColor={tok.accentColor} size={26} />
                  <span className="font-bold text-sm text-white">${tok.symbol}</span>
                </div>
                <p className="text-xs font-mono-num text-[#39FF14]">{tok.progress.toFixed(1)}% Curve</p>
                <p className="text-[11px] font-mono-num text-slate-400">{tok.raisedBnb.toFixed(2)} / {tok.targetBnb} BNB</p>
              </button>
            ))}
          </div>
        )}
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Entry Stake (USD)</label>
          <input type="number" min="1" value={pvpUsd} onChange={(e) => setPvpUsd(e.target.value)} className={inputClass} />
        </div>
        <div className="rounded-xl bg-[#050912] border border-white/10 p-3 flex justify-between text-xs font-mono-num">
          <span className="text-slate-400 font-sans inline-flex items-center gap-1"><Swords className="w-3.5 h-3.5 text-[#C77DFF]" /> Battle Fee (0.20%)</span>
          <span className="text-[#39FF14] font-bold">${feeUsd.toFixed(3)}</span>
        </div>
        {renderActionBtn(`Back $${picked?.symbol ?? ''} to Graduate First`, () => {
          if (!picked) return;
          recordToolExecution('PvP Graduation Battle', feeUsd, `Backed $${picked.symbol} (${picked.progress.toFixed(1)}%) with $${stake}`, 'violet');
        })}
      </div>
    );
  }

  if (toolId === 'nanopass-nft') {
    const qty = Math.max(1, Math.min(10, Math.floor(parseFloat(passQty) || 1)));
    const totalUsd = qty * 5;
    const totalBnb = bnbPriceUsd > 0 ? totalUsd / bnbPriceUsd : 0;

    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs text-slate-400">NanoPass Quantity ($5.00 each)</label>
          <input type="number" min="1" max="10" value={passQty} onChange={(e) => setPassQty(e.target.value)} className={inputClass} />
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Award className="w-3.5 h-3.5 text-[#00F5D4]" /> Live BNB Rate</span><span className="text-white">${bnbPriceUsd.toFixed(2)} / BNB</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Mint Total</span><span className="text-[#00F5D4] font-bold">{totalBnb.toFixed(5)} BNB (${totalUsd.toFixed(2)})</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Connected Wallet BNB</span><span className="text-white">{wallet.connected ? (wallet.balances.BNB ?? 0).toFixed(4) : '0.0000'} BNB</span></div>
        </div>
        {renderActionBtn(`Mint ${qty} VIP NanoPass ($${totalUsd.toFixed(2)})`, () => {
          recordToolExecution('VIP NanoPass NFT Mint', totalUsd, `Mint ${qty} NanoPass (${totalBnb.toFixed(5)} BNB)`, 'cyan');
        })}
      </div>
    );
  }

  // #20 Raid-to-Earn Bounty Vaults
  const totalBounty = Math.max(10, parseFloat(bountyUsd) || 100);
  const slots = Math.max(1, Math.floor(parseFloat(bountyTasks) || 25));
  const protocolFee = totalBounty * 0.05;
  const rewardPool = totalBounty - protocolFee;
  const perRaider = rewardPool / slots;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <label className="text-xs text-slate-400">Campaign Tag / Hashtag</label>
        <input value={bountyTag} onChange={(e) => setBountyTag(e.target.value)} className={inputClass} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Total Bounty Escrow (USD)</label>
          <input type="number" min="10" value={bountyUsd} onChange={(e) => setBountyUsd(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Max Verified Raiders</label>
          <input type="number" min="1" value={bountyTasks} onChange={(e) => setBountyTasks(e.target.value)} className={inputClass} />
        </div>
      </div>
      <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
        <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Trophy className="w-3.5 h-3.5 text-[#FFBE0B]" /> Net Reward Pool</span><span className="text-white">${rewardPool.toFixed(2)}</span></div>
        <div className="flex justify-between"><span className="text-slate-400 font-sans">Payout per Raider ({slots} slots)</span><span className="text-[#00F5D4]">${perRaider.toFixed(2)}</span></div>
        <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Protocol Bounty Fee (5.00% → Treasury)</span><span className="text-[#39FF14] font-bold">${protocolFee.toFixed(2)}</span></div>
      </div>
      {renderActionBtn(`Create Bounty Vault (${bountyTag} · $${protocolFee.toFixed(2)} fee)`, () => {
        recordToolExecution('Raid-to-Earn Bounty Vault', protocolFee, `${bountyTag} escrow $${totalBounty} (${slots} raiders)`, 'amber');
      })}
    </div>
  );
};
