import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Clock,
  Copy,
  Layers,
  Radar,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useNanoSwap } from '../../context/NanoSwapContext';
import { TokenAvatar } from '../TokenAvatar';

interface Props {
  toolId: string;
}

export const ExecutionToolsPanel: React.FC<Props> = ({ toolId }) => {
  const {
    wallet,
    tokens,
    launchpadTokens,
    pools,
    triDexPrices,
    bnbPriceUsd,
    gasGwei,
    estimatedSwapGasBnb,
    estimatedSwapGasUsd,
    recordToolExecution,
    setWalletModalOpen,
    pushToast,
  } = useNanoSwap();

  // #1 Batch Multi-Swap
  const [batchFrom, setBatchFrom] = useState('BNB');
  const [batchAmount, setBatchAmount] = useState('0.5');
  const [batchTargets, setBatchTargets] = useState<string[]>(['NANO', 'USDT', 'USDC']);

  // #2 Webhook Stream
  const [webhookUrl, setWebhookUrl] = useState('https://your-bot.example/webhook/nanoswap');
  const [gradThreshold, setGradThreshold] = useState('75');

  // #3 TWAP
  const [twapFrom, setTwapFrom] = useState('USDT');
  const [twapTo, setTwapTo] = useState('NANO');
  const [twapAmount, setTwapAmount] = useState('250');
  const [twapSlices, setTwapSlices] = useState('5');
  const [twapIntervalMin, setTwapIntervalMin] = useState('15');

  // #4 Tri-DEX Arb
  const [arbUsd, setArbUsd] = useState('1000');

  // #5 Copy-Trade
  const [leaderAddr, setLeaderAddr] = useState('');
  const [copySizeUsd, setCopySizeUsd] = useState('100');
  const [copyMaxSlip, setCopyMaxSlip] = useState('1.5');

  // #6 Trailing SL/TP
  const [trailToken, setTrailToken] = useState('NANO');
  const [trailStopPct, setTrailStopPct] = useState('5');
  const [takeProfitPct, setTakeProfitPct] = useState('20');
  const [trailAmount, setTrailAmount] = useState('100');

  // #7 Atomic Bundle
  const [atomicEnabled, setAtomicEnabled] = useState(true);
  const [bundleTxCount, setBundleTxCount] = useState('3');
  const [bundleMaxFeeBnb, setBundleMaxFeeBnb] = useState('0.01');

  // #15 Range-Order LP
  const [rangePoolId, setRangePoolId] = useState(pools[0]?.id ?? '');
  const [rangeDepositUsd, setRangeDepositUsd] = useState('500');
  const [rangeMinPct, setRangeMinPct] = useState('-8');
  const [rangeMaxPct, setRangeMaxPct] = useState('12');

  const inputClass =
    'w-full px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-[#00F5D4]/60';
  const selectClass =
    'w-full px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F5D4]/60';

  const graduatingSoon = useMemo(
    () =>
      [...launchpadTokens]
        .filter((t) => !t.migrated)
        .sort((a, b) => b.progress - a.progress),
    [launchpadTokens]
  );

  const renderActionBtn = (label: string, onClick: () => void) =>
    wallet.connected ? (
      <button onClick={onClick} className="w-full py-3 rounded-xl led-btn-primary text-sm font-bold transition-transform active:scale-[0.99]">
        {label}
      </button>
    ) : (
      <button
        onClick={() => setWalletModalOpen(true)}
        className="w-full py-3 rounded-xl led-btn-primary text-sm font-bold"
      >
        Connect Wallet to Execute
      </button>
    );

  if (toolId === 'batch-swap') {
    const src = tokens.find((t) => t.symbol === batchFrom) ?? tokens[0];
    const amt = Math.max(0, parseFloat(batchAmount) || 0);
    const totalUsd = amt * (src?.priceUsd ?? 0);
    const feeUsd = totalUsd * 0.0008;
    const realBal = wallet.connected ? wallet.balances[batchFrom] ?? 0 : 0;
    const validTargets = batchTargets.filter((sym) => sym !== batchFrom);
    const perTargetUsd = validTargets.length > 0 ? (totalUsd - feeUsd) / validTargets.length : 0;
    const gasEstUsd = estimatedSwapGasUsd * Math.max(1, validTargets.length) * 0.72;

    const toggleTarget = (sym: string) => {
      if (sym === batchFrom) return;
      setBatchTargets((prev) =>
        prev.includes(sym)
          ? prev.filter((s) => s !== sym)
          : prev.length < 4
          ? [...prev, sym]
          : prev
      );
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">Input Asset</label>
            <select value={batchFrom} onChange={(e) => setBatchFrom(e.target.value)} className={selectClass}>
              {tokens.map((t) => (
                <option key={t.symbol} value={t.symbol}>
                  ${t.symbol} — {t.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] font-mono-num text-slate-400">
              Wallet Balance: <span className="text-white">{realBal.toFixed(4)} {batchFrom}</span>
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">Total Amount to Split</label>
            <input type="number" min="0" step="any" value={batchAmount} onChange={(e) => setBatchAmount(e.target.value)} className={inputClass} />
            <p className="text-[11px] font-mono-num text-[#00F5D4]">Live Value: ${totalUsd.toFixed(2)} USD</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-slate-400">Select 1–4 Target Tokens (equal split)</p>
          <div className="flex flex-wrap gap-2">
            {tokens.slice(0, 8).filter((t) => t.symbol !== batchFrom).map((t) => {
              const active = batchTargets.includes(t.symbol);
              return (
                <button
                  key={t.symbol}
                  onClick={() => toggleTarget(t.symbol)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'border-[#00F5D4] bg-[#00F5D4]/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                  }`}
                >
                  <TokenAvatar symbol={t.symbol} accentColor={t.accentColor} size={18} />
                  ${t.symbol}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-[#00F5D4]" /> Estimated Output Breakdown</span>
            <span className="font-mono-num">Gas Est: ${gasEstUsd.toFixed(3)}</span>
          </div>
          {validTargets.length === 0 ? (
            <p className="text-xs text-slate-500">Select at least one output token above.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {validTargets.map((sym) => {
                const tok = tokens.find((t) => t.symbol === sym);
                const outQty = tok && tok.priceUsd > 0 ? perTargetUsd / tok.priceUsd : 0;
                return (
                  <div key={sym} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between text-xs font-mono-num">
                    <span className="text-slate-300">${sym}</span>
                    <span className="text-white font-bold">
                      {outQty.toFixed(outQty > 100 ? 2 : 4)} <span className="text-slate-500">(${perTargetUsd.toFixed(2)})</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs font-mono-num">
            <span className="text-slate-400">Batch Router Fee (0.08% → Treasury)</span>
            <span className="text-[#39FF14] font-bold">${feeUsd.toFixed(4)}</span>
          </div>
        </div>

        {renderActionBtn(`Queue Batch Multi-Swap (${validTargets.length} legs · $${feeUsd.toFixed(3)} fee)`, () => {
          if (amt <= 0 || validTargets.length === 0) return;
          if (amt > realBal) {
            pushToast({ title: `Insufficient ${batchFrom}`, description: `Connected wallet holds ${realBal.toFixed(4)} ${batchFrom}.`, variant: 'error' });
            return;
          }
          recordToolExecution('Batch Multi-Swap Router', feeUsd, `${amt} ${batchFrom} split across ${validTargets.join(', ')}`, 'cyan');
        })}
      </div>
    );
  }

  if (toolId === 'graduation-webhook') {
    const threshold = Math.min(100, Math.max(0, parseFloat(gradThreshold) || 75));
    const matches = graduatingSoon.filter((t) => t.progress >= threshold);
    const feeUsd = (matches.length || 1) * bnbPriceUsd * 0.0015;

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs text-slate-400">Webhook Destination URL</label>
            <input value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">Trigger Progress (%)</label>
            <input type="number" min="1" max="100" value={gradThreshold} onChange={(e) => setGradThreshold(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-semibold flex items-center gap-1.5">
              <Radar className="w-4 h-4 text-[#39FF14]" /> Live Launchpad Tokens ≥ {threshold}% Curve ({matches.length})
            </span>
            <span className="font-mono-num text-slate-400">{graduatingSoon.length} active curves</span>
          </div>
          {matches.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">No active bonding-curve tokens above {threshold}% right now. Lower the trigger threshold to see live candidates.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {matches.map((tok) => (
                <div key={tok.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TokenAvatar symbol={tok.symbol} imageUrl={tok.imageUrl} accentColor={tok.accentColor} size={28} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">${tok.symbol} · {tok.name}</p>
                      <p className="text-[11px] font-mono-num text-slate-400">
                        {tok.raisedBnb.toFixed(2)} / {tok.targetBnb} BNB raised
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono-num shrink-0">
                    <p className="text-xs font-bold text-[#39FF14]">{tok.progress.toFixed(1)}%</p>
                    <p className="text-[10px] text-slate-400">Remaining: {(tok.targetBnb - tok.raisedBnb).toFixed(2)} BNB</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs font-mono-num">
            <span className="text-slate-400">Stream Execution Fee</span>
            <span className="text-[#39FF14]">0.15% on snipe execution</span>
          </div>
        </div>

        {renderActionBtn('Subscribe Graduation Webhook Stream', () => {
          recordToolExecution('Graduation Webhook Stream', feeUsd, `Subscribed ≥${threshold}% curve alerts for ${matches.length} live pools`, 'green');
        })}
      </div>
    );
  }

  if (toolId === 'twap-splitter') {
    const fromTok = tokens.find((t) => t.symbol === twapFrom) ?? tokens[0];
    const toTok = tokens.find((t) => t.symbol === twapTo) ?? tokens[1];
    const amt = Math.max(0, parseFloat(twapAmount) || 0);
    const slices = Math.max(2, Math.min(50, Math.floor(parseFloat(twapSlices) || 5)));
    const intervalMin = Math.max(1, Math.floor(parseFloat(twapIntervalMin) || 15));
    const totalUsd = amt * (fromTok?.priceUsd ?? 0);
    const feeUsd = totalUsd * 0.001;
    const sliceUsd = totalUsd / slices;
    const estOutPerSlice = toTok && toTok.priceUsd > 0 ? (sliceUsd * 0.999) / toTok.priceUsd : 0;
    const totalMinutes = slices * intervalMin;

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Sell Asset</label>
            <select value={twapFrom} onChange={(e) => setTwapFrom(e.target.value)} className={selectClass}>
              {tokens.map((t) => <option key={t.symbol} value={t.symbol}>${t.symbol}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Buy Asset</label>
            <select value={twapTo} onChange={(e) => setTwapTo(e.target.value)} className={selectClass}>
              {tokens.map((t) => <option key={t.symbol} value={t.symbol}>${t.symbol}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Total Amount ({twapFrom})</label>
            <input type="number" min="0" step="any" value={twapAmount} onChange={(e) => setTwapAmount(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Number of Slices (2–50)</label>
            <input type="number" min="2" max="50" value={twapSlices} onChange={(e) => setTwapSlices(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Interval Between Orders (Minutes)</label>
          <input type="number" min="1" value={twapIntervalMin} onChange={(e) => setTwapIntervalMin(e.target.value)} className={inputClass} />
        </div>

        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Order Value</span><span className="text-white font-bold">${totalUsd.toFixed(2)}</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Per Slice Size</span><span className="text-[#00F5D4]">{(amt / slices).toFixed(4)} {twapFrom} (~{estOutPerSlice.toFixed(3)} {twapTo})</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Total Duration</span><span className="text-white">{totalMinutes} min ({(totalMinutes / 60).toFixed(1)} hrs)</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Est. Gas ({slices} txs @ {gasGwei} Gwei)</span><span className="text-amber-300">${(estimatedSwapGasUsd * slices).toFixed(3)}</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">TWAP Fee (0.10% → Treasury)</span><span className="text-[#39FF14] font-bold">${feeUsd.toFixed(4)}</span></div>
        </div>

        {renderActionBtn(`Start TWAP (${slices} × ${(amt / slices).toFixed(2)} ${twapFrom})`, () => {
          recordToolExecution('Automated TWAP Splitter', feeUsd, `${amt} ${twapFrom} → ${twapTo} over ${slices} slices (${intervalMin}m each)`, 'cyan');
        })}
      </div>
    );
  }

  if (toolId === 'tri-arb-visualizer') {
    const usd = Math.max(0, parseFloat(arbUsd) || 0);
    const quotes = [
      { dex: 'NanoSwap', price: triDexPrices.nanoswap, feePct: 0.1 },
      { dex: 'PancakeSwap', price: triDexPrices.pancakeswap, feePct: 0.25 },
      { dex: 'Biswap', price: triDexPrices.biswap, feePct: 0.2 },
    ];
    const buyDex = quotes.reduce((a, b) => (a.price < b.price ? a : b));
    const sellDex = quotes.reduce((a, b) => (a.price > b.price ? a : b));
    const grossSpreadPct = ((sellDex.price - buyDex.price) / buyDex.price) * 100;
    const totalFeePct = buyDex.feePct + sellDex.feePct + 0.05;
    const netSpreadPct = grossSpreadPct - totalFeePct;
    const estNetUsd = usd * (netSpreadPct / 100) - estimatedSwapGasUsd * 2;
    const toolFeeUsd = usd * 0.0005;

    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-xs text-slate-400">Trade Size (USD) for Live $NANO Cycle Calculation</label>
          <input type="number" min="10" step="any" value={arbUsd} onChange={(e) => setArbUsd(e.target.value)} className={inputClass} />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {quotes.map((q) => {
            const isBuy = q.dex === buyDex.dex;
            const isSell = q.dex === sellDex.dex;
            return (
              <div
                key={q.dex}
                className={`p-3 rounded-2xl border text-center space-y-1 ${
                  isBuy
                    ? 'border-[#39FF14]/50 bg-[#39FF14]/10'
                    : isSell
                    ? 'border-[#FFBE0B]/50 bg-[#FFBE0B]/10'
                    : 'border-white/10 bg-[#050912]'
                }`}
              >
                <p className="text-xs font-semibold text-white">{q.dex}</p>
                <p className="font-mono-num font-bold text-base text-[#00F5D4]">${q.price.toFixed(4)}</p>
                <p className="text-[10px] font-mono-num uppercase text-slate-400">
                  {isBuy ? 'Best Buy' : isSell ? 'Best Sell' : `${q.feePct}% fee`}
                </p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><ArrowRightLeft className="w-3.5 h-3.5 text-[#00F5D4]" /> Optimal Cycle</span><span className="text-white">{buyDex.dex} → {sellDex.dex}</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Live Gross Spread</span><span className="text-[#00F5D4]">+{grossSpreadPct.toFixed(3)}%</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Swap + Helper Fees (0.05%)</span><span className="text-slate-300">-{totalFeePct.toFixed(2)}% (${toolFeeUsd.toFixed(2)} tool)</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">2-Leg Gas Estimate</span><span className="text-slate-300">-${(estimatedSwapGasUsd * 2).toFixed(3)}</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10">
            <span className="text-slate-400 font-sans">Net Result Estimate</span>
            <span className={`font-bold ${estNetUsd >= 0 ? 'text-[#39FF14]' : 'text-rose-400'}`}>
              {estNetUsd >= 0 ? '+' : ''}${estNetUsd.toFixed(2)} ({netSpreadPct.toFixed(3)}%)
            </span>
          </div>
        </div>

        {renderActionBtn(`Queue Arb Route Check ($${toolFeeUsd.toFixed(2)} fee)`, () => {
          recordToolExecution('Triangular Arb Helper', toolFeeUsd, `${buyDex.dex} ($${buyDex.price.toFixed(4)}) → ${sellDex.dex} ($${sellDex.price.toFixed(4)})`, 'amber');
        })}
      </div>
    );
  }

  if (toolId === 'copy-trading-vaults') {
    const size = Math.max(0, parseFloat(copySizeUsd) || 0);
    const slip = Math.max(0.1, parseFloat(copyMaxSlip) || 1.5);
    const feeUsd = size * 0.002;
    const validAddr = /^0x[a-fA-F0-9]{40}$/.test(leaderAddr.trim());

    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-xs text-slate-400">Target Leader Wallet Address (BSC 0x...)</label>
          <input
            value={leaderAddr}
            onChange={(e) => setLeaderAddr(e.target.value)}
            placeholder="0x..."
            className={inputClass}
          />
          {leaderAddr && !validAddr && <p className="text-[11px] text-rose-400">Enter a valid 42-character BSC wallet address.</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Max Copy Size / Trade (USD)</label>
            <input type="number" min="10" value={copySizeUsd} onChange={(e) => setCopySizeUsd(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Max Slippage Cap (%)</label>
            <input type="number" min="0.1" step="0.1" value={copyMaxSlip} onChange={(e) => setCopyMaxSlip(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Copy className="w-3.5 h-3.5 text-[#C77DFF]" /> Connected Wallet USDT</span><span className="text-white">{wallet.connected ? (wallet.balances.USDT ?? 0).toFixed(2) : '0.00'} USDT</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Equivalent BNB Size</span><span className="text-[#00F5D4]">{bnbPriceUsd > 0 ? (size / bnbPriceUsd).toFixed(4) : '0.0000'} BNB</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Mirror Slippage Guard</span><span className="text-white">{slip.toFixed(1)}% max</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Mirror Vault Fee (0.20% → Treasury)</span><span className="text-[#39FF14] font-bold">${feeUsd.toFixed(3)} / trade</span></div>
        </div>
        {renderActionBtn('Activate Copy-Trade Mirror Vault', () => {
          if (!validAddr) {
            pushToast({ title: 'Invalid Leader Address', description: 'Paste a valid 0x BSC address to mirror.', variant: 'error' });
            return;
          }
          recordToolExecution('Copy-Trading Mirror Vault', feeUsd, `Mirroring ${leaderAddr.slice(0, 6)}...${leaderAddr.slice(-4)} (cap $${size})`, 'violet');
        })}
      </div>
    );
  }

  if (toolId === 'trailing-sl-tp') {
    const tok = tokens.find((t) => t.symbol === trailToken) ?? tokens[0];
    const spot = tok?.priceUsd ?? 0;
    const stopPct = Math.max(0.5, Math.min(50, parseFloat(trailStopPct) || 5));
    const tpPct = Math.max(1, Math.min(500, parseFloat(takeProfitPct) || 20));
    const qty = Math.max(0, parseFloat(trailAmount) || 0);
    const positionUsd = qty * spot;
    const stopPrice = spot * (1 - stopPct / 100);
    const tpPrice = spot * (1 + tpPct / 100);
    const feeUsd = positionUsd * 0.0015;

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Token</label>
            <select value={trailToken} onChange={(e) => setTrailToken(e.target.value)} className={selectClass}>
              {tokens.map((t) => <option key={t.symbol} value={t.symbol}>${t.symbol} (${t.priceUsd < 0.01 ? t.priceUsd.toFixed(6) : t.priceUsd.toFixed(3)})</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Position Size ({trailToken})</label>
            <input type="number" min="0" step="any" value={trailAmount} onChange={(e) => setTrailAmount(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Trailing Stop-Loss (%)</label>
            <input type="number" min="0.5" step="0.5" value={trailStopPct} onChange={(e) => setTrailStopPct(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Take-Profit Target (%)</label>
            <input type="number" min="1" step="1" value={takeProfitPct} onChange={(e) => setTakeProfitPct(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2.5 text-center font-mono-num">
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35">
            <p className="text-[10px] text-rose-300 font-sans inline-flex items-center gap-1"><TrendingDown className="w-3 h-3" /> Stop Price</p>
            <p className="text-sm font-bold text-white mt-1">${stopPrice < 0.01 ? stopPrice.toFixed(6) : stopPrice.toFixed(4)}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#050912] border border-white/10">
            <p className="text-[10px] text-slate-400 font-sans">Live Spot</p>
            <p className="text-sm font-bold text-[#00F5D4] mt-1">${spot < 0.01 ? spot.toFixed(6) : spot.toFixed(4)}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#39FF14]/10 border border-[#39FF14]/35">
            <p className="text-[10px] text-[#39FF14] font-sans inline-flex items-center gap-1"><TrendingUp className="w-3 h-3" /> TP Price</p>
            <p className="text-sm font-bold text-white mt-1">${tpPrice < 0.01 ? tpPrice.toFixed(6) : tpPrice.toFixed(4)}</p>
          </div>
        </div>
        <div className="rounded-xl bg-[#050912] border border-white/10 p-3 flex justify-between text-xs font-mono-num">
          <span className="text-slate-400 font-sans">Protected Value: ${positionUsd.toFixed(2)} · Trigger Fee (0.15%)</span>
          <span className="text-[#39FF14] font-bold">${feeUsd.toFixed(4)}</span>
        </div>
        {renderActionBtn(`Arm Trailing SL / TP on $${trailToken}`, () => {
          recordToolExecution('Trailing SL / TP', feeUsd, `$${trailToken} SL -${stopPct}% / TP +${tpPct}%`, 'cyan');
        })}
      </div>
    );
  }

  if (toolId === 'atomic-bundle') {
    const count = Math.max(2, Math.min(10, Math.floor(parseFloat(bundleTxCount) || 3)));
    const maxFeeBnb = Math.max(0.0005, parseFloat(bundleMaxFeeBnb) || 0.01);
    const estGasBnb = estimatedSwapGasBnb * count;
    const feeUsd = estGasBnb * bnbPriceUsd * 0.05;

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between p-4 rounded-2xl bg-[#050912] border border-white/10">
          <div>
            <p className="text-sm font-bold text-white flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#39FF14]" /> Atomic Revert-Protection Guard</p>
            <p className="text-xs text-slate-400 mt-0.5">If any single call inside the bundle reverts, all calls revert together.</p>
          </div>
          <button
            onClick={() => setAtomicEnabled((v) => !v)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
              atomicEnabled ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]' : 'border-white/15 bg-white/[0.04] text-slate-400'
            }`}
          >
            {atomicEnabled ? 'ENABLED' : 'OFF'}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Bundled Transactions (2–10)</label>
            <input type="number" min="2" max="10" value={bundleTxCount} onChange={(e) => setBundleTxCount(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Max Bundle Gas Cap (BNB)</label>
            <input type="number" min="0.0005" step="0.001" value={bundleMaxFeeBnb} onChange={(e) => setBundleMaxFeeBnb(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Live BSC Gas Price</span><span className="text-[#00F5D4]">{gasGwei} Gwei</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Est. Gas ({count} calls)</span><span className={estGasBnb <= maxFeeBnb ? 'text-[#39FF14]' : 'text-rose-400'}>{estGasBnb.toFixed(6)} BNB (${(estGasBnb * bnbPriceUsd).toFixed(3)})</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Atomic Guard Fee (0.05%)</span><span className="text-[#39FF14] font-bold">${Math.max(0.01, feeUsd).toFixed(3)}</span></div>
        </div>
        {renderActionBtn('Save Atomic Bundle Execution Policy', () => {
          recordToolExecution('Atomic Bundle Toggle', Math.max(0.01, feeUsd), `${atomicEnabled ? 'ON' : 'OFF'} · ${count} txs · cap ${maxFeeBnb} BNB`, 'green');
        })}
      </div>
    );
  }

  // #15 Concentrated Range-Order Limit Liquidity
  const pool = pools.find((p) => p.id === rangePoolId) ?? pools[0];
  const tokA = tokens.find((t) => t.symbol === pool?.tokenA);
  const tokB = tokens.find((t) => t.symbol === pool?.tokenB);
  const spotRatio = tokA && tokB && tokB.priceUsd > 0 ? tokA.priceUsd / tokB.priceUsd : 1;
  const minPct = parseFloat(rangeMinPct) || -8;
  const maxPct = parseFloat(rangeMaxPct) || 12;
  const depUsd = Math.max(0, parseFloat(rangeDepositUsd) || 0);
  const feeUsd = depUsd * 0.001;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Live NanoSwap Pool</label>
          <select value={rangePoolId} onChange={(e) => setRangePoolId(e.target.value)} className={selectClass}>
            {pools.map((p) => (
              <option key={p.id} value={p.id}>
                {p.tokenA}/{p.tokenB} (TVL ${p.tvlUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })})
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Deposit Value (USD)</label>
          <input type="number" min="10" value={rangeDepositUsd} onChange={(e) => setRangeDepositUsd(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Lower Range Offset (%)</label>
          <input type="number" value={rangeMinPct} onChange={(e) => setRangeMinPct(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Upper Range Offset (%)</label>
          <input type="number" value={rangeMaxPct} onChange={(e) => setRangeMaxPct(e.target.value)} className={inputClass} />
        </div>
      </div>

      <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
        <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Target className="w-3.5 h-3.5 text-[#C77DFF]" /> Current Spot Price</span><span className="text-white">{spotRatio.toFixed(5)} {pool?.tokenB}/{pool?.tokenA}</span></div>
        <div className="flex justify-between"><span className="text-slate-400 font-sans">Active Tick Range</span><span className="text-[#00F5D4]">{(spotRatio * (1 + minPct / 100)).toFixed(5)} – {(spotRatio * (1 + maxPct / 100)).toFixed(5)}</span></div>
        <div className="flex justify-between"><span className="text-slate-400 font-sans">Real Pool 24h Volume</span><span className="text-white">${pool?.volume24hUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
        <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Range-Order Fee (0.10% → Treasury)</span><span className="text-[#39FF14] font-bold">${feeUsd.toFixed(3)}</span></div>
      </div>

      {renderActionBtn(`Queue Range-Order LP (${pool?.tokenA}/${pool?.tokenB})`, () => {
        recordToolExecution('Concentrated Range-Order LP', feeUsd, `$${depUsd} on ${pool?.tokenA}/${pool?.tokenB} (${minPct}% to +${maxPct}%)`, 'violet');
      })}
    </div>
  );
};
