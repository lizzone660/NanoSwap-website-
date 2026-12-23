import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Fuel,
  Search,
  Vault,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { PRO_TOOLS_CATALOG, ProToolMeta, TOOL_CATEGORIES, ToolCategory } from '../config/proTools';
import { ExecutionToolsPanel } from './tools/ExecutionToolsPanel';
import { BuilderToolsPanel } from './tools/BuilderToolsPanel';
import { YieldArenaToolsPanel } from './tools/YieldArenaToolsPanel';
import { UtilityBotToolsPanel } from './tools/UtilityBotToolsPanel';

export const ToolsPage: React.FC = () => {
  const {
    wallet,
    tokens,
    launchpadTokens,
    pools,
    burnedLps,
    triDexPrices,
    totalFeesCollectedUsd,
    pendingTreasuryUsd,
    bnbPriceUsd,
    gasGwei,
    estimatedSwapGasUsd,
    setWalletModalOpen,
  } = useNanoSwap();

  const [category, setCategory] = useState<'all' | ToolCategory>('all');
  const [query, setQuery] = useState('');
  const [activeTool, setActiveTool] = useState<ProToolMeta | null>(null);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRO_TOOLS_CATALOG.filter((tool) => {
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.feeLabel.toLowerCase().includes(q) ||
        String(tool.num).includes(q)
      );
    });
  }, [category, query]);

  const liveSpreadPct = useMemo(() => {
    const vals = [triDexPrices.nanoswap, triDexPrices.pancakeswap, triDexPrices.biswap];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return min > 0 ? ((max - min) / min) * 100 : 0;
  }, [triDexPrices]);

  const dustCount = useMemo(() => {
    if (!wallet.connected) return null;
    return Object.entries(wallet.balances).filter(([sym, qty]) => {
      if (sym === 'BNB' || sym === 'tBNB' || qty <= 0) return false;
      const tok = tokens.find((t) => t.symbol === sym);
      const val = qty * (tok?.priceUsd ?? 0);
      return val > 0 && val < 10;
    }).length;
  }, [tokens, wallet.balances, wallet.connected]);

  const totalBurnedUsd = useMemo(
    () => burnedLps.reduce((sum, b) => sum + b.burnedValueUsd, 0),
    [burnedLps]
  );

  const getLiveMetricLine = (id: string): string => {
    switch (id) {
      case 'batch-swap':
        return `${tokens.length} tradable BSC tokens`;
      case 'graduation-webhook':
        return `${launchpadTokens.filter((t) => !t.migrated).length} active bonding curves`;
      case 'twap-splitter':
        return `Swap gas ~$${estimatedSwapGasUsd.toFixed(3)}/tx`;
      case 'tri-arb-visualizer':
        return `Live spread: +${liveSpreadPct.toFixed(2)}%`;
      case 'copy-trading-vaults':
        return wallet.connected ? `Wallet: ${(wallet.balances.USDT ?? 0).toFixed(2)} USDT` : 'Connect wallet to mirror';
      case 'trailing-sl-tp':
        return `BNB spot: $${bnbPriceUsd.toFixed(2)}`;
      case 'atomic-bundle':
        return `Live gas: ${gasGwei} Gwei`;
      case 'block0-bundler':
        return `${launchpadTokens.length} live curve launches`;
      case 'multi-sender':
        return wallet.connected ? `${(wallet.balances.USDT ?? 0).toFixed(2)} USDT available` : 'Validates real balances';
      case 'liquidity-locker':
        return `${pools.length} live NanoSwap pools`;
      case 'burn-to-boost':
        return `$${totalBurnedUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })} LP burned`;
      case 'market-maker-bot':
        return `Gas: ${gasGwei} Gwei (~$${estimatedSwapGasUsd.toFixed(3)})`;
      case 'vanity-generator':
        return 'Real 16^n CREATE2 odds';
      case 'renounce-revoke':
        return `Est. gas: ~$${(estimatedSwapGasUsd * 0.45).toFixed(3)}`;
      case 'range-order-lp':
        return `Top pool TVL: $${(pools[0]?.tvlUsd ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
      case 'nano-staking':
        return wallet.connected ? `${(wallet.balances.NANO ?? 0).toFixed(2)} $NANO in wallet` : `Treasury: $${totalFeesCollectedUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
      case 'prediction-arena':
        return `Live BNB: $${bnbPriceUsd.toFixed(2)}`;
      case 'pvp-battle':
        return `${launchpadTokens.filter((t) => !t.migrated).length} curve contenders`;
      case 'nanopass-nft':
        return bnbPriceUsd > 0 ? `~$${(5).toFixed(2)} (${(5 / bnbPriceUsd).toFixed(4)} BNB)` : '~$5.00 USD';
      case 'raid-bounty':
        return '5% fee → Treasury';
      case 'ai-contract-decoder':
        return `${tokens.length + launchpadTokens.length} inspectable contracts`;
      case 'dust-sweeper':
        return dustCount === null ? 'Connect wallet to scan' : `${dustCount} dust tokens (<$10)`;
      case 'telegram-sniper':
        return `~$${(1).toFixed(2)}/mo in $NANO`;
      case 'gas-refuel':
        return `1 swap ≈ $${estimatedSwapGasUsd.toFixed(3)} gas`;
      case 'bot-sdk-relay':
        return `Chain ${wallet.chainId || 56} router ready`;
      default:
        return 'Live BSC state';
    }
  };

  const renderActivePanel = (tool: ProToolMeta) => {
    if (tool.category === 'execution') return <ExecutionToolsPanel toolId={tool.id} />;
    if (tool.category === 'builder') return <BuilderToolsPanel toolId={tool.id} />;
    if (tool.category === 'yield') return <YieldArenaToolsPanel toolId={tool.id} />;
    return <UtilityBotToolsPanel toolId={tool.id} />;
  };

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Clean Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono-num text-[#00F5D4] uppercase tracking-wider">
            <Wrench className="w-3.5 h-3.5" />
            <span>Ecosystem Hub &amp; Pro Tools · 25 Modules</span>
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
            Execution, Launch &amp; Bot Terminal
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Every calculator, sweeper, alert builder, and SDK snippet pulls live balances, BSC gas, pool TVLs, and Tri-DEX quotes directly from your session. Transparent micro-fees route straight to the NanoSwap Treasury.
          </p>
        </div>

        {/* Real Live KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <button
            onClick={() => !wallet.connected && setWalletModalOpen(true)}
            className="glass-panel rounded-2xl px-3.5 py-2.5 text-left hover:border-[#00F5D4]/40 transition-colors"
          >
            <p className="text-[10px] text-slate-400 flex items-center gap-1">
              <Wallet className="w-3 h-3 text-[#00F5D4]" /> Wallet BNB
            </p>
            <p className="font-mono-num font-bold text-sm text-white mt-0.5">
              {wallet.connected ? `${(wallet.balances.BNB ?? 0).toFixed(4)}` : '0.0000'}
            </p>
          </button>
          <div className="glass-panel rounded-2xl px-3.5 py-2.5">
            <p className="text-[10px] text-slate-400 flex items-center gap-1">
              <Fuel className="w-3 h-3 text-[#FFBE0B]" /> Live Gas
            </p>
            <p className="font-mono-num font-bold text-sm text-[#FFBE0B] mt-0.5">{gasGwei} Gwei</p>
          </div>
          <div className="glass-panel rounded-2xl px-3.5 py-2.5">
            <p className="text-[10px] text-slate-400 flex items-center gap-1">
              <Vault className="w-3 h-3 text-[#39FF14]" /> Pending Split
            </p>
            <p className="font-mono-num font-bold text-sm text-[#39FF14] mt-0.5">
              ${pendingTreasuryUsd.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {TOOL_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? 'border-[#00F5D4]/60 bg-[#00F5D4]/15 text-[#00F5D4]'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter 25 tools..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#050912] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]/60"
          />
        </div>
      </div>

      {/* 25-Module Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filteredTools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool)}
            className="group glass-panel rounded-2xl p-4 text-left flex flex-col justify-between gap-3 border border-white/10 hover:border-[#00F5D4]/50 hover:bg-[#08101E] transition-all"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-mono-num text-[11px] font-bold"
                  style={{ color: tool.accent }}
                >
                  #{String(tool.num).padStart(2, '0')}
                </span>
                <span className="font-mono-num text-[10px] font-semibold text-slate-300">
                  {tool.feeLabel}
                </span>
              </div>
              <h2 className="font-display font-bold text-sm text-white group-hover:text-[#00F5D4] transition-colors leading-snug">
                {tool.title}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                {tool.description}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.06] text-[11px] font-mono-num">
              <span className="text-slate-300 truncate">{getLiveMetricLine(tool.id)}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#00F5D4] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </button>
        ))}
      </div>

      {/* Interactive Tool Workspace Modal */}
      <AnimatePresence>
        {activeTool && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveTool(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto glass-panel-cyan rounded-3xl p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono-num">
                    <span style={{ color: activeTool.accent }} className="font-bold">
                      MODULE #{String(activeTool.num).padStart(2, '0')}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-[#39FF14] font-semibold">{activeTool.feeLabel}</span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-white leading-tight">
                    {activeTool.title}
                  </h3>
                  <p className="text-xs text-slate-400">{activeTool.description}</p>
                </div>
                <button
                  onClick={() => setActiveTool(null)}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-400 hover:text-white shrink-0"
                  aria-label="Close tool panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {renderActivePanel(activeTool)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
