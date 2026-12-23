import React, { useMemo, useState } from 'react';
import { Bell, Check, Code2, Copy, Fuel, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { useNanoSwap } from '../../context/NanoSwapContext';
import deployedAddresses from '../../config/deployedAddresses.json';

interface Props {
  toolId: string;
}

export const UtilityBotToolsPanel: React.FC<Props> = ({ toolId }) => {
  const {
    wallet,
    tokens,
    launchpadTokens,
    bnbPriceUsd,
    gasGwei,
    estimatedSwapGasBnb,
    estimatedSwapGasUsd,
    addAlert,
    recordToolExecution,
    setWalletModalOpen,
    pushToast,
  } = useNanoSwap();

  // #21 Contract Decoder
  const [inspectSym, setInspectSym] = useState(launchpadTokens[0]?.symbol ?? 'NANO');

  // #22 Dust Sweeper
  const [sweepTarget, setSweepTarget] = useState<'BNB' | 'USDT'>('BNB');

  // #23 Telegram Alert
  const [tgHandle, setTgHandle] = useState('@your_telegram');
  const [tgToken, setTgToken] = useState('NANO');
  const [tgCond, setTgCond] = useState<'above' | 'below'>('above');
  const [tgPrice, setTgPrice] = useState('0.50');

  // #24 Gas Refuel
  const [refuelStable, setRefuelStable] = useState<'USDT' | 'USDC'>('USDT');
  const [refuelUsd, setRefuelUsd] = useState('10');

  // #25 Bot SDK
  const [sdkChain, setSdkChain] = useState<'56' | '97'>('56');
  const [copiedSdk, setCopiedSdk] = useState(false);

  const inputClass =
    'w-full px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-[#00F5D4]/60';
  const selectClass =
    'w-full px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F5D4]/60';

  const dustItems = useMemo(() => {
    if (!wallet.connected) return [];
    return Object.entries(wallet.balances)
      .filter(([sym, qty]) => sym !== 'BNB' && sym !== 'tBNB' && sym !== sweepTarget && qty > 0)
      .map(([sym, qty]) => {
        const tok = tokens.find((t) => t.symbol === sym);
        const valueUsd = qty * (tok?.priceUsd ?? 0);
        return { sym, qty, valueUsd };
      })
      .filter((item) => item.valueUsd > 0 && item.valueUsd < 10);
  }, [sweepTarget, tokens, wallet.balances, wallet.connected]);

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

  if (toolId === 'ai-contract-decoder') {
    const lp = launchpadTokens.find((t) => t.symbol === inspectSym);
    const core = tokens.find((t) => t.symbol === inspectSym);
    const checks = lp
      ? [
          { label: 'Contract Verified', ok: lp.security.contractVerified },
          { label: 'Mint Disabled', ok: lp.security.mintDisabled },
          { label: 'LP Auto-Burn', ok: lp.security.lpAutoBurn },
          { label: 'Honeypot Safe', ok: lp.security.honeypotSafe },
        ]
      : [
          { label: 'Official BSC Contract', ok: !!core && core.contractAddress !== '0x0000000000000000000000000000000000000000' },
          { label: 'Active On-Chain Pool', ok: !!core && core.liquidityUsd > 0 },
          { label: '24h Trading Volume', ok: !!core && core.volume24hUsd > 0 },
        ];

    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Select Live Token to Inspect</label>
          <select value={inspectSym} onChange={(e) => setInspectSym(e.target.value)} className={selectClass}>
            {tokens.map((t) => <option key={`c-${t.symbol}`} value={t.symbol}>${t.symbol} — {t.name} (DEX)</option>)}
            {launchpadTokens.map((t) => <option key={`l-${t.id}`} value={t.symbol}>${t.symbol} — {t.name} (Curve)</option>)}
          </select>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2.5 text-xs">
          <div className="flex justify-between font-mono-num">
            <span className="text-slate-400 font-sans inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-[#00F5D4]" /> Contract / Tax</span>
            <span className="text-white">{lp ? `Buy ${lp.buyTaxPct ?? 0}% / Sell ${lp.sellTaxPct ?? 0}%` : core?.contractAddress.slice(0, 12) + '...'}</span>
          </div>
          {lp && (
            <>
              <div className="flex justify-between font-mono-num"><span className="text-slate-400 font-sans">Dev Holding</span><span className="text-[#00F5D4]">{lp.creatorReputation.devHoldingPct}%</span></div>
              <div className="flex justify-between font-mono-num"><span className="text-slate-400 font-sans">Max Wallet Limit</span><span className="text-white">{lp.maxWalletPct ?? 'No cap'}{lp.maxWalletPct ? '%' : ''}</span></div>
            </>
          )}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
            {checks.map((c) => (
              <div key={c.label} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold ${c.ok ? 'bg-[#39FF14]/12 text-[#39FF14]' : 'bg-amber-500/12 text-amber-300'}`}>
                {c.ok ? '✓' : '•'} {c.label}
              </div>
            ))}
          </div>
        </div>
        {renderActionBtn('Run Deep Scan Record ($0.20 fee)', () => {
          recordToolExecution('Contract Decoder Scan', 0.2, `Inspected $${inspectSym} metadata & flags`, 'cyan');
        })}
      </div>
    );
  }

  if (toolId === 'dust-sweeper') {
    const totalDustUsd = dustItems.reduce((s, d) => s + d.valueUsd, 0);
    const feeUsd = totalDustUsd * 0.005;
    const netUsd = Math.max(0, totalDustUsd - feeUsd);
    const estOut = sweepTarget === 'BNB' ? (bnbPriceUsd > 0 ? netUsd / bnbPriceUsd : 0) : netUsd;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">Sweep balances under $10 into:</span>
          <div className="flex gap-2">
            {(['BNB', 'USDT'] as const).map((t) => (
              <button key={t} onClick={() => setSweepTarget(t)} className={`px-3 py-1 rounded-lg text-xs font-bold border ${sweepTarget === t ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]' : 'border-white/10 text-slate-400'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs">
          {!wallet.connected ? (
            <p className="text-slate-400">Connect your real BSC wallet to scan on-chain dust balances under $10.</p>
          ) : dustItems.length === 0 ? (
            <p className="text-slate-400 flex items-center gap-1.5"><Trash2 className="w-3.5 h-3.5 text-[#39FF14]" /> No dust balances (&lt;$10) detected in your connected wallet.</p>
          ) : (
            dustItems.map((d) => (
              <div key={d.sym} className="flex justify-between font-mono-num">
                <span className="text-white">{d.qty.toFixed(4)} {d.sym}</span>
                <span className="text-[#00F5D4]">${d.valueUsd.toFixed(2)}</span>
              </div>
            ))
          )}
          <div className="flex justify-between pt-2 border-t border-white/10 font-mono-num">
            <span className="text-slate-400 font-sans">Est. Receive (after 0.50% fee)</span>
            <span className="text-[#39FF14] font-bold">{estOut.toFixed(sweepTarget === 'BNB' ? 5 : 2)} {sweepTarget}</span>
          </div>
        </div>
        {renderActionBtn(`Sweep ${dustItems.length} Dust Assets to ${sweepTarget}`, () => {
          if (dustItems.length === 0) {
            pushToast({ title: 'Nothing to Sweep', description: 'No dust tokens under $10 found in your wallet.', variant: 'info' });
            return;
          }
          recordToolExecution('Crypto Dust Sweeper', feeUsd, `Swept ${dustItems.length} tokens ($${totalDustUsd.toFixed(2)}) → ${sweepTarget}`, 'green');
        })}
      </div>
    );
  }

  if (toolId === 'telegram-sniper') {
    const nanoPrice = tokens.find((t) => t.symbol === 'NANO')?.priceUsd ?? 0;
    const monthlyNano = nanoPrice > 0 ? 1 / nanoPrice : 0;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Telegram Handle</label>
            <input value={tgHandle} onChange={(e) => setTgHandle(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Watch Token</label>
            <select value={tgToken} onChange={(e) => setTgToken(e.target.value)} className={selectClass}>
              {tokens.map((t) => <option key={t.symbol} value={t.symbol}>${t.symbol}</option>)}
            </select>
          </div>
          <select value={tgCond} onChange={(e) => setTgCond(e.target.value as 'above' | 'below')} className={selectClass}>
            <option value="above">Crosses Above</option>
            <option value="below">Drops Below</option>
          </select>
          <input type="number" step="any" value={tgPrice} onChange={(e) => setTgPrice(e.target.value)} className={inputClass} />
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-1.5 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Bell className="w-3.5 h-3.5 text-[#C77DFF]" /> Subscription Rate</span><span className="text-[#39FF14] font-bold">$1.00 / mo (~{monthlyNano.toFixed(2)} $NANO)</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Live $NANO Price</span><span className="text-white">${nanoPrice.toFixed(4)}</span></div>
        </div>
        {renderActionBtn(`Create Alert & Subscribe (${monthlyNano.toFixed(2)} $NANO/mo)`, () => {
          addAlert(tgToken, 'price', tgCond, parseFloat(tgPrice) || 0.5);
          recordToolExecution('Telegram Sniper Alert', 1, `${tgHandle}: $${tgToken} ${tgCond} $${tgPrice}`, 'violet');
        })}
      </div>
    );
  }

  if (toolId === 'gas-refuel') {
    const usd = Math.max(1, parseFloat(refuelUsd) || 10);
    const feeUsd = usd * 0.003;
    const bnbOut = bnbPriceUsd > 0 ? (usd - feeUsd) / bnbPriceUsd : 0;
    const swapsCovered = estimatedSwapGasBnb > 0 ? Math.floor(bnbOut / estimatedSwapGasBnb) : 0;
    const stableBal = wallet.connected ? wallet.balances[refuelStable] ?? 0 : 0;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Pay With Stablecoin</label>
            <select value={refuelStable} onChange={(e) => setRefuelStable(e.target.value as 'USDT' | 'USDC')} className={selectClass}>
              <option value="USDT">USDT</option>
              <option value="USDC">USDC</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Amount ({refuelStable})</label>
            <input type="number" min="1" value={refuelUsd} onChange={(e) => setRefuelUsd(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Fuel className="w-3.5 h-3.5 text-[#FFBE0B]" /> Live Gas / Swap</span><span className="text-white">{gasGwei} Gwei (~${estimatedSwapGasUsd.toFixed(3)})</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Est. BNB Received</span><span className="text-[#00F5D4] font-bold">{bnbOut.toFixed(5)} BNB</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Approx. BSC Swaps Covered</span><span className="text-[#39FF14]">~{swapsCovered.toLocaleString()} swaps</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Wallet {refuelStable} · Refuel Fee (0.30%)</span><span className="text-white">{stableBal.toFixed(2)} · ${feeUsd.toFixed(3)}</span></div>
        </div>
        {renderActionBtn(`Refuel ${bnbOut.toFixed(4)} BNB Gas ($${feeUsd.toFixed(2)} fee)`, () => {
          recordToolExecution('Instant Gas Refuel', feeUsd, `${usd} ${refuelStable} → ${bnbOut.toFixed(4)} BNB`, 'amber');
        })}
      </div>
    );
  }

  // #25 Bot Developer SDK & High-Speed Relay Panel
  const cfg = deployedAddresses[sdkChain];
  const snippet = `import { ethers } from "ethers";

const provider = new ethers.JsonRpcProvider("${cfg.rpcUrl}");
const CHAIN_ID = ${sdkChain}; // ${cfg.chainName}
const ROUTER = "${cfg.nanoRouter}";
const WBNB = "${cfg.wbnb}";
const USDT = "${cfg.usdt}";
const USDC = "${cfg.usdc}";
// Relay execution fee: 0.02% routed to NanoSwap Treasury

const router = new ethers.Contract(ROUTER, [
  "function getAmountsOut(uint amountIn, address[] calldata path) view returns (uint[] memory)"
], provider);
const out = await router.getAmountsOut(ethers.parseEther("1"), [WBNB, USDT]);
console.log("1 BNB → USDT:", ethers.formatUnits(out[1], 18));`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400 inline-flex items-center gap-1.5"><Code2 className="w-4 h-4 text-[#00F5D4]" /> Official BSC Network Config</span>
        <div className="flex gap-2">
          {(['56', '97'] as const).map((cid) => (
            <button key={cid} onClick={() => setSdkChain(cid)} className={`px-3 py-1 rounded-lg text-xs font-bold border ${sdkChain === cid ? 'border-[#00F5D4] bg-[#00F5D4]/15 text-white' : 'border-white/10 text-slate-400'}`}>
              {cid === '56' ? 'BSC Mainnet (56)' : 'BSC Testnet (97)'}
            </button>
          ))}
        </div>
      </div>
      <div className="relative rounded-2xl bg-[#050912] border border-white/10 p-4">
        <button
          onClick={() => {
            navigator.clipboard?.writeText(snippet);
            setCopiedSdk(true);
            pushToast({ title: 'SDK Snippet Copied', description: `Copied ${cfg.chainName} ethers v6 snippet.`, variant: 'success' });
            setTimeout(() => setCopiedSdk(false), 1600);
          }}
          className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white inline-flex items-center gap-1"
        >
          {copiedSdk ? <Check className="w-3 h-3 text-[#39FF14]" /> : <Copy className="w-3 h-3" />} Copy
        </button>
        <pre className="text-[11px] font-mono-num text-[#00F5D4] overflow-x-auto pr-16 leading-relaxed">{snippet}</pre>
      </div>
      <div className="rounded-xl bg-[#050912] border border-white/10 p-3 flex justify-between text-xs font-mono-num">
        <span className="text-slate-400 font-sans inline-flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-[#00F5D4]" /> Relay Fee (routed to Treasury)</span>
        <span className="text-[#39FF14] font-bold">0.02% per tx</span>
      </div>
      {renderActionBtn('Register Bot Relay Key (0.02% relay fee)', () => {
        recordToolExecution('Bot SDK & Relay', 0.02, `Registered ${cfg.chainName} relay profile`, 'cyan');
      })}
    </div>
  );
};
