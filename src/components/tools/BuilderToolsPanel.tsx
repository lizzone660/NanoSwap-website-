import React, { useMemo, useState } from 'react';
import { ExternalLink, KeyRound, Lock, Send, ShieldAlert } from 'lucide-react';
import { useNanoSwap } from '../../context/NanoSwapContext';

interface Props {
  toolId: string;
}

export const BuilderToolsPanel: React.FC<Props> = ({ toolId }) => {
  const {
    wallet,
    tokens,
    pools,
    burnedLps,
    bnbPriceUsd,
    gasGwei,
    estimatedSwapGasBnb,
    estimatedSwapGasUsd,
    explorerTxUrl,
    recordToolExecution,
    setWalletModalOpen,
    pushToast,
  } = useNanoSwap();

  // #8 Block-0 Bundler
  const [bundleWallets, setBundleWallets] = useState('4');
  const [bnbPerWallet, setBnbPerWallet] = useState('0.25');

  // #9 Multi-Sender
  const [airdropToken, setAirdropToken] = useState('USDT');
  const [recipientsText, setRecipientsText] = useState(
    '0x000000000000000000000000000000000000dEaD, 10\n0x1111111111111111111111111111111111111111, 25'
  );

  // #10 LP Locker
  const [lockPoolId, setLockPoolId] = useState(pools[0]?.id ?? '');
  const [lockDays, setLockDays] = useState('180');
  const [lockPct, setLockPct] = useState('100');

  // #11 Burn-to-Boost
  const [boostSymbol, setBoostSymbol] = useState('NANO');
  const [boostUsd, setBoostUsd] = useState('25');

  // #12 Market Maker Config
  const [mmSymbol, setMmSymbol] = useState('NANO');
  const [mmSpreadPct, setMmSpreadPct] = useState('0.8');
  const [mmOrderUsd, setMmOrderUsd] = useState('50');
  const [mmCyclesDay, setMmCyclesDay] = useState('24');

  // #13 Vanity Generator
  const [vanityPrefix, setVanityPrefix] = useState('888');
  const [vanitySuffix, setVanitySuffix] = useState('');

  // #14 Renounce / Revoke
  const [revokeContract, setRevokeContract] = useState('');
  const [revokeAction, setRevokeAction] = useState<'renounce' | 'revoke'>('revoke');

  const inputClass =
    'w-full px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-[#00F5D4]/60';
  const selectClass =
    'w-full px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F5D4]/60';

  const parsedRecipients = useMemo(() => {
    return recipientsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [addr, amtStr] = line.split(/[,\s]+/);
        const amt = parseFloat(amtStr || '0');
        const valid = /^0x[a-fA-F0-9]{40}$/.test(addr || '') && Number.isFinite(amt) && amt > 0;
        return { addr: addr || '', amt: Number.isFinite(amt) ? amt : 0, valid };
      });
  }, [recipientsText]);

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

  if (toolId === 'block0-bundler') {
    const count = Math.max(1, Math.min(20, Math.floor(parseFloat(bundleWallets) || 4)));
    const perBnb = Math.max(0.01, parseFloat(bnbPerWallet) || 0.25);
    const totalBnb = count * perBnb;
    const totalUsd = totalBnb * bnbPriceUsd;
    const gasEst = estimatedSwapGasBnb * count;

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Sub-Wallets (1–20)</label>
            <input type="number" min="1" max="20" value={bundleWallets} onChange={(e) => setBundleWallets(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">BNB Buy / Wallet</label>
            <input type="number" min="0.01" step="0.05" value={bnbPerWallet} onChange={(e) => setBnbPerWallet(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Total Block-0 Capital</span><span className="text-white font-bold">{totalBnb.toFixed(3)} BNB (${totalUsd.toFixed(2)})</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Connected Wallet BNB</span><span className="text-[#00F5D4]">{wallet.connected ? (wallet.balances.BNB ?? 0).toFixed(4) : '0.0000'} BNB</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Est. Gas ({count} buys @ {gasGwei} Gwei)</span><span className="text-slate-300">{gasEst.toFixed(5)} BNB (${(gasEst * bnbPriceUsd).toFixed(3)})</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Bundler Flat Fee</span><span className="text-[#39FF14] font-bold">$2.00 USDT</span></div>
        </div>
        {renderActionBtn('Queue Block-0 Launch Bundle ($2.00 fee)', () => {
          recordToolExecution('Block-0 Launch Bundler', 2, `${count} wallets × ${perBnb} BNB (${totalBnb.toFixed(2)} BNB total)`, 'violet');
        })}
      </div>
    );
  }

  if (toolId === 'multi-sender') {
    const validRows = parsedRecipients.filter((r) => r.valid);
    const totalAmt = validRows.reduce((s, r) => s + r.amt, 0);
    const bal = wallet.connected ? wallet.balances[airdropToken] ?? 0 : 0;
    const tok = tokens.find((t) => t.symbol === airdropToken);
    const totalUsd = totalAmt * (tok?.priceUsd ?? 0);

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Token to Airdrop</label>
            <select value={airdropToken} onChange={(e) => setAirdropToken(e.target.value)} className={selectClass}>
              {tokens.map((t) => <option key={t.symbol} value={t.symbol}>${t.symbol}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Real Wallet Balance</label>
            <div className="px-3 py-2.5 rounded-xl bg-[#050912] border border-white/10 text-sm font-mono-num text-[#00F5D4]">
              {bal.toFixed(4)} {airdropToken}
            </div>
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Recipients (one per line: address, amount)</label>
          <textarea rows={4} value={recipientsText} onChange={(e) => setRecipientsText(e.target.value)} className={inputClass} />
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Send className="w-3.5 h-3.5 text-[#00F5D4]" /> Valid Recipients</span><span className="text-white">{validRows.length} / {parsedRecipients.length}</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Total Send Amount</span><span className={totalAmt <= bal || !wallet.connected ? 'text-[#00F5D4]' : 'text-rose-400'}>{totalAmt.toFixed(4)} {airdropToken} (${totalUsd.toFixed(2)})</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Multi-Sender Flat Fee</span><span className="text-[#39FF14] font-bold">$1.50 USDT</span></div>
        </div>
        {renderActionBtn(`Queue Multi-Send (${validRows.length} wallets · $1.50 fee)`, () => {
          if (validRows.length === 0) {
            pushToast({ title: 'No Valid Recipients', description: 'Use format: 0xAddress, amount', variant: 'error' });
            return;
          }
          if (totalAmt > bal) {
            pushToast({ title: `Insufficient ${airdropToken}`, description: `Wallet has ${bal.toFixed(4)}, need ${totalAmt.toFixed(4)}.`, variant: 'error' });
            return;
          }
          recordToolExecution('1-Click Multi-Sender', 1.5, `${totalAmt} ${airdropToken} to ${validRows.length} wallets`, 'cyan');
        })}
      </div>
    );
  }

  if (toolId === 'liquidity-locker') {
    const pool = pools.find((p) => p.id === lockPoolId) ?? pools[0];
    const days = Math.max(7, parseInt(lockDays, 10) || 180);
    const pct = Math.min(100, Math.max(1, parseFloat(lockPct) || 100));
    const unlockDate = new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);

    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Select Pool LP</label>
          <select value={lockPoolId} onChange={(e) => setLockPoolId(e.target.value)} className={selectClass}>
            {pools.map((p) => <option key={p.id} value={p.id}>{p.tokenA}/{p.tokenB} — TVL ${p.tvlUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Lock Duration (Days)</label>
            <input type="number" min="7" value={lockDays} onChange={(e) => setLockDays(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Share to Lock (%)</label>
            <input type="number" min="1" max="100" value={lockPct} onChange={(e) => setLockPct(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><Lock className="w-3.5 h-3.5 text-[#39FF14]" /> Your Connected LP Balance</span><span className="text-white">{pool?.userLpTokens ?? 0} LP</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Unlock Date</span><span className="text-[#00F5D4]">{unlockDate}</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Locker &amp; Vesting Flat Fee</span><span className="text-[#39FF14] font-bold">$3.00 USDT</span></div>
        </div>
        {renderActionBtn(`Lock ${pct}% ${pool?.tokenA}/${pool?.tokenB} LP ($3.00 fee)`, () => {
          recordToolExecution('LP Locker & Vesting', 3, `${pct}% of ${pool?.tokenA}/${pool?.tokenB} locked until ${unlockDate}`, 'green');
        })}
      </div>
    );
  }

  if (toolId === 'burn-to-boost') {
    const sortedBurns = [...burnedLps].sort((a, b) => b.burnedValueUsd - a.burnedValueUsd);
    return (
      <div className="space-y-4">
        <div className="space-y-2 max-h-52 overflow-y-auto">
          {sortedBurns.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#050912] border border-white/10 text-xs text-slate-400 text-center">
              No on-chain LP burn proofs indexed yet.
            </div>
          ) : (
            sortedBurns.map((b, idx) => (
              <div key={b.id} className="p-3 rounded-xl bg-[#050912] border border-white/10 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-num font-bold text-[#FFBE0B]">#{idx + 1}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">${b.symbol} · {b.pair}</p>
                    <p className="text-[11px] font-mono-num text-slate-400">{b.burnedPercent}% burned · {b.dexSplit}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono-num font-bold text-[#39FF14]">${b.burnedValueUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                  <a href={explorerTxUrl(b.burnTxHash)} target="_blank" rel="noreferrer" className="text-[10px] text-[#00F5D4] inline-flex items-center gap-0.5 hover:underline">
                    Proof <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <select value={boostSymbol} onChange={(e) => setBoostSymbol(e.target.value)} className={selectClass}>
            {tokens.map((t) => <option key={t.symbol} value={t.symbol}>${t.symbol}</option>)}
          </select>
          <input type="number" min="1" value={boostUsd} onChange={(e) => setBoostUsd(e.target.value)} placeholder="Burn USD" className={inputClass} />
        </div>
        {renderActionBtn(`Queue Burn-to-Boost ($${boostUsd} $${boostSymbol} + $2 fee)`, () => {
          recordToolExecution('Burn-to-Boost', 2, `Burn $${boostUsd} of $${boostSymbol} for leaderboard rank`, 'amber');
        })}
      </div>
    );
  }

  if (toolId === 'market-maker-bot') {
    const spread = Math.max(0.1, parseFloat(mmSpreadPct) || 0.8);
    const orderUsd = Math.max(5, parseFloat(mmOrderUsd) || 50);
    const cycles = Math.max(1, Math.min(288, Math.floor(parseFloat(mmCyclesDay) || 24)));
    const dailyVolUsd = orderUsd * cycles * 2;
    const dailyFeeUsd = dailyVolUsd * 0.0025;
    const dailyGasUsd = estimatedSwapGasUsd * cycles * 2;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Pair Base Token</label>
            <select value={mmSymbol} onChange={(e) => setMmSymbol(e.target.value)} className={selectClass}>
              {tokens.map((t) => <option key={t.symbol} value={t.symbol}>${t.symbol} / USDT</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Target Spread (%)</label>
            <input type="number" min="0.1" step="0.1" value={mmSpreadPct} onChange={(e) => setMmSpreadPct(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Order Size (USD)</label>
            <input type="number" min="5" value={mmOrderUsd} onChange={(e) => setMmOrderUsd(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Rebalance Cycles / Day</label>
            <input type="number" min="1" max="288" value={mmCyclesDay} onChange={(e) => setMmCyclesDay(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Projected 24h Volume</span><span className="text-white">${dailyVolUsd.toLocaleString()}</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Est. Daily BSC Gas</span><span className="text-amber-300">${dailyGasUsd.toFixed(2)}</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Bot Fee (0.25% / vol → Treasury)</span><span className="text-[#39FF14] font-bold">${dailyFeeUsd.toFixed(2)} / day</span></div>
        </div>
        {renderActionBtn(`Save ${mmSymbol} MM Config (Spread ${spread}%)`, () => {
          recordToolExecution('Market-Maker Config', dailyFeeUsd, `${mmSymbol}/USDT spread ${spread}%, ${cycles} cycles/day`, 'violet');
        })}
      </div>
    );
  }

  if (toolId === 'vanity-generator') {
    const cleanPre = vanityPrefix.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
    const cleanSuf = vanitySuffix.replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
    const hexLen = cleanPre.length + cleanSuf.length;
    const expectedAttempts = Math.pow(16, hexLen);
    const previewAddr = `0x${cleanPre.padEnd(4, 'a')}...${(cleanSuf || '0000').slice(-4)}`;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Desired Hex Prefix (0–9, a–f)</label>
            <input value={vanityPrefix} onChange={(e) => setVanityPrefix(e.target.value)} placeholder="888" className={inputClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Desired Hex Suffix (optional)</label>
            <input value={vanitySuffix} onChange={(e) => setVanitySuffix(e.target.value)} placeholder="cafe" className={inputClass} />
          </div>
        </div>
        <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
          <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><KeyRound className="w-3.5 h-3.5 text-[#00F5D4]" /> Format Preview</span><span className="text-[#00F5D4] font-bold">{previewAddr}</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Matched Hex Characters</span><span className="text-white">{hexLen} chars</span></div>
          <div className="flex justify-between"><span className="text-slate-400 font-sans">Avg. CREATE2 Attempts (16^{hexLen})</span><span className="text-amber-300">{expectedAttempts.toLocaleString()}</span></div>
          <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Vanity Deploy Fee</span><span className="text-[#39FF14] font-bold">$2.50 USDT</span></div>
        </div>
        {renderActionBtn('Reserve Vanity CREATE2 Salt Job ($2.50 fee)', () => {
          recordToolExecution('Vanity Address Generator', 2.5, `Pattern ${previewAddr} (~${expectedAttempts.toLocaleString()} salts)`, 'cyan');
        })}
      </div>
    );
  }

  // #14 Ownership Renounce & Revoke
  const isValidAddr = /^0x[a-fA-F0-9]{40}$/.test(revokeContract.trim());
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setRevokeAction('revoke')}
          className={`py-2.5 rounded-xl text-xs font-bold border ${revokeAction === 'revoke' ? 'border-[#00F5D4] bg-[#00F5D4]/15 text-white' : 'border-white/10 bg-white/[0.03] text-slate-400'}`}
        >
          Revoke Spender Approval
        </button>
        <button
          onClick={() => setRevokeAction('renounce')}
          className={`py-2.5 rounded-xl text-xs font-bold border ${revokeAction === 'renounce' ? 'border-[#39FF14] bg-[#39FF14]/15 text-white' : 'border-white/10 bg-white/[0.03] text-slate-400'}`}
        >
          Renounce Ownership
        </button>
      </div>
      <div className="space-y-1">
        <label className="text-xs text-slate-400">
          {revokeAction === 'revoke' ? 'Token Contract Address (0x...)' : 'Owned Token Contract Address (0x...)'}
        </label>
        <input value={revokeContract} onChange={(e) => setRevokeContract(e.target.value)} placeholder="0x..." className={inputClass} />
      </div>
      <div className="rounded-2xl bg-[#050912] border border-white/10 p-4 space-y-2 text-xs font-mono-num">
        <div className="flex justify-between"><span className="text-slate-400 font-sans inline-flex items-center gap-1"><ShieldAlert className="w-3.5 h-3.5 text-[#39FF14]" /> Action</span><span className="text-white">{revokeAction === 'revoke' ? 'approve(spender, 0)' : 'renounceOwnership()'}</span></div>
        <div className="flex justify-between"><span className="text-slate-400 font-sans">Est. BSC Gas</span><span className="text-slate-300">${(estimatedSwapGasUsd * 0.45).toFixed(3)}</span></div>
        <div className="flex justify-between pt-2 border-t border-white/10"><span className="text-slate-400 font-sans">Tool Flat Fee</span><span className="text-[#39FF14] font-bold">$0.50 USDT</span></div>
      </div>
      {renderActionBtn(revokeAction === 'revoke' ? 'Queue Allowance Revoke ($0.50 fee)' : 'Queue Ownership Renounce ($0.50 fee)', () => {
        if (!isValidAddr) {
          pushToast({ title: 'Invalid Contract Address', description: 'Paste a valid 42-character 0x contract address.', variant: 'error' });
          return;
        }
        recordToolExecution('Renounce & Revoke Tool', 0.5, `${revokeAction} on ${revokeContract.slice(0, 6)}...${revokeContract.slice(-4)}`, 'green');
      })}
    </div>
  );
};
