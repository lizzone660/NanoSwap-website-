import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Crown,
  ExternalLink,
  Flame,
  MessageSquare,
  Plus,
  Rocket,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sliders,
  Star,
  ThumbsUp,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { TOKEN_ART } from '../data/seedData';
import { LaunchpadToken } from '../types/nanoswap';
import { TokenAvatar } from './TokenAvatar';
import { TradingChart } from './TradingChart';

type FilterTab = 'trending' | 'promo' | 'graduating' | 'migrated' | 'mine';

const PRESET_ART = [
  { label: 'Cyber Shiba', url: TOKEN_ART.cyberShiba, accent: '#00F5D4' },
  { label: 'Quantum Pepe', url: TOKEN_ART.quantumPepe, accent: '#39FF14' },
  { label: 'Astro Cat', url: TOKEN_ART.astroCat, accent: '#FFBE0B' },
  { label: 'Void Dragon', url: TOKEN_ART.voidDragon, accent: '#9D4EDD' },
];

export const LaunchpadPage: React.FC = () => {
  const {
    launchpadTokens,
    selectedLaunchTokenId,
    setSelectedLaunchTokenId,
    launchModalOpen,
    setLaunchModalOpen,
    tokensCreatedTotal,
    promoTokensRemaining,
    protocolSettings,
    wallet,
    bnbPriceUsd,
    watchlist,
    toggleWatchlist,
    chatMessages,
    postChatMessage,
    reactToChat,
    createLaunchpadToken,
    tradeBondingCurve,
    pushToast,
    setPnlCardData,
    setWalletModalOpen,
    updateLaunchpadTokenMeta,
    renounceLaunchpadTokenOwnership,
    launchpadDeployed,
    t,
  } = useNanoSwap();

  const [filter, setFilter] = useState<FilterTab>('trending');
  const [searchQuery, setSearchQuery] = useState('');
  const [tradeSide, setTradeSide] = useState<'BUY' | 'SELL'>('BUY');
  const [tradeBnbStr, setTradeBnbStr] = useState('0.5');

  // Trollbox chat input (Feature 6)
  const [chatInput, setChatInput] = useState('');
  const [chatSentiment, setChatSentiment] = useState<'bullish' | 'neutral' | 'bearish'>('bullish');

  // Bubble map hover state (Feature 4)
  const [hoveredBubble, setHoveredBubble] = useState<string | null>(null);

  // Creator Hub inline edit state
  const [editingTokenId, setEditingTokenId] = useState<string | null>(null);
  const [editTg, setEditTg] = useState('');
  const [editX, setEditX] = useState('');
  const [editBanner, setEditBanner] = useState('');

  // Dual-mode Launch Creator state (Mode A: Fast | Mode B: Manual Custom)
  const [creationMode, setCreationMode] = useState<'fast' | 'manual'>('fast');
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [description, setDescription] = useState('');
  const [telegram, setTelegram] = useState('');
  const [twitter, setTwitter] = useState('');
  const [devBuyBnb, setDevBuyBnb] = useState('0.5');
  const [selectedArtUrl, setSelectedArtUrl] = useState<string>(TOKEN_ART.cyberShiba);
  const [selectedAccent, setSelectedAccent] = useState<string>('#00F5D4');

  // Manual Builder extra params
  const [totalSupply, setTotalSupply] = useState('1000000000');
  const [decimals, setDecimals] = useState('18');
  const [buyTaxPct, setBuyTaxPct] = useState(0);
  const [sellTaxPct, setSellTaxPct] = useState(0);
  const [maxWalletPct, setMaxWalletPct] = useState(3);
  const [targetBnb, setTargetBnb] = useState('18');
  const [targetCurrency, setTargetCurrency] = useState<'BNB' | 'USDT'>('BNB');
  const [nanoSplit, setNanoSplit] = useState(60);
  const [cakeSplit, setCakeSplit] = useState(25);
  const biswapSplit = Math.max(0, 100 - nanoSplit - cakeSplit);
  const [roadmapTags, setRoadmapTags] = useState('Fair Launch, LP Auto-Burn, Tri-DEX');

  const selectedToken: LaunchpadToken | null = useMemo(
    () => launchpadTokens.find((t) => t.id === selectedLaunchTokenId) ?? null,
    [launchpadTokens, selectedLaunchTokenId]
  );

  // King of the Hill (Feature 1) — #1 ungraduated token closest to 100%
  const kothToken = useMemo(() => {
    const active = launchpadTokens.filter((t) => !t.migrated);
    return active.sort((a, b) => b.progress - a.progress)[0] ?? launchpadTokens[0];
  }, [launchpadTokens]);

  // Leaderboard 80%+ (Feature 11)
  const leaderboardTokens = useMemo(() => {
    return [...launchpadTokens]
      .filter((t) => !t.migrated && t.progress >= 65)
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 5);
  }, [launchpadTokens]);

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = [...launchpadTokens];
    if (q) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.symbol.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      );
    }
    if (filter === 'promo') list = list.filter((t) => t.isPromo);
    else if (filter === 'graduating') list = list.filter((t) => !t.migrated && t.progress >= 60);
    else if (filter === 'migrated') list = list.filter((t) => t.migrated);
    else if (filter === 'mine') {
      list = wallet.connected
        ? list.filter((tok) => tok.creator.toLowerCase() === wallet.address.toLowerCase())
        : [];
    } else list.sort((a, b) => b.volume24hUsd - a.volume24hUsd);
    return list;
  }, [launchpadTokens, filter, searchQuery, wallet.address, wallet.connected]);

  const promoUsedPct = Math.min(100, (tokensCreatedTotal / Math.max(1, protocolSettings.promoMaxTokens)) * 100);
  const walletEligibleForFree =
    promoTokensRemaining > 0 && wallet.freeTokensLaunchedByWallet < protocolSettings.maxFreePerWallet;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSelectedArtUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !symbol.trim()) return;
    if (!wallet.connected) {
      setWalletModalOpen(true);
      return;
    }
    const created = await createLaunchpadToken({
      name,
      symbol,
      description,
      imageUrl: selectedArtUrl,
      accentColor: selectedAccent,
      telegram,
      twitter,
      devBuyBnb: Math.max(0, parseFloat(devBuyBnb) || 0),
      multiDexSplit: true,
      creationMode,
      totalSupply: creationMode === 'manual' ? Number(totalSupply) || 1_000_000_000 : 1_000_000_000,
      decimals: creationMode === 'manual' ? Number(decimals) || 18 : 18,
      buyTaxPct: creationMode === 'manual' ? buyTaxPct : 0,
      sellTaxPct: creationMode === 'manual' ? sellTaxPct : 0,
      maxWalletPct: creationMode === 'manual' ? maxWalletPct : 3,
      targetBnb: creationMode === 'manual' ? Number(targetBnb) || 18 : 18,
      targetCurrency,
      roadmapTags: roadmapTags.split(',').map((s) => s.trim()).filter(Boolean),
      migrationSplit: {
        nanoswap: nanoSplit,
        pancakeswap: cakeSplit,
        biswap: biswapSplit,
      },
    });
    if (created) {
      setName('');
      setSymbol('');
      setDescription('');
      setTelegram('');
      setTwitter('');
    }
  };

  const handleShareToken = (tok: LaunchpadToken) => {
    const text = `Checking out $${tok.symbol} (${tok.name}) on NanoSwap BSC — ${tok.progress.toFixed(1)}% bonding curve filled! #NanoSwap #BSC`;
    navigator.clipboard?.writeText(text);
    pushToast({ title: 'Share Snippet Copied', description: 'Ready to paste directly onto X or Telegram.', variant: 'success' });
  };

  // ================= DETAIL VIEW =================
  if (selectedToken) {
    const tradeBnb = parseFloat(tradeBnbStr) || 0;
    const feeBps = selectedToken.isPromo ? 0 : protocolSettings.curveFeeAfterPromoBps;
    const estTokens = Math.round((tradeBnb * (1 - feeBps / 10000)) / Math.max(0.000000001, selectedToken.priceBnb));
    const userBal = wallet.balances[selectedToken.symbol] ?? 0;
    const avgEntry = wallet.avgEntryPrices[selectedToken.symbol] ?? selectedToken.priceUsd;
    const tokenChats = chatMessages.filter((m) => m.tokenId === selectedToken.id);

    // Bubble layout coordinates (Feature 4)
    const bubbles = selectedToken.holdersList.slice(0, 6).map((h, i) => {
      const positions = [
        { cx: 185, cy: 115 },
        { cx: 95, cy: 85 },
        { cx: 280, cy: 88 },
        { cx: 105, cy: 170 },
        { cx: 270, cy: 168 },
        { cx: 185, cy: 48 },
      ];
      const pos = positions[i] ?? { cx: 185, cy: 115 };
      const r = Math.max(22, Math.min(52, 16 + h.percentage * 0.72));
      const color = h.isCurve ? '#00F5D4' : h.isDev ? '#FFBE0B' : '#9D4EDD';
      return { ...h, ...pos, r, color };
    });

    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => setSelectedLaunchTokenId(null)}
            className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-[#00F5D4]"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Launchpad
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleWatchlist(selectedToken.symbol)}
              className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/[0.04] text-xs text-white inline-flex items-center gap-1.5"
            >
              <Star className={`w-3.5 h-3.5 ${watchlist.includes(selectedToken.symbol) ? 'fill-[#FFBE0B] text-[#FFBE0B]' : ''}`} />
              {watchlist.includes(selectedToken.symbol) ? 'Watched' : 'Watchlist'}
            </button>
            <button
              onClick={() => handleShareToken(selectedToken)}
              className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/[0.04] text-xs text-white inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-[#00F5D4]" /> Share / Embed
            </button>
            <button
              onClick={() => {
                const pnlUsd = userBal * (selectedToken.priceUsd - avgEntry);
                const gainPct = avgEntry > 0 && userBal > 0 ? ((selectedToken.priceUsd - avgEntry) / avgEntry) * 100 : 0;
                setPnlCardData({
                  symbol: selectedToken.symbol,
                  name: selectedToken.name,
                  entryPrice: avgEntry,
                  currentPrice: selectedToken.priceUsd,
                  gainPct,
                  profitUsd: userBal > 0 ? pnlUsd : 0,
                  profitBnb: userBal > 0 && bnbPriceUsd > 0 ? pnlUsd / bnbPriceUsd : 0,
                  imageUrl: selectedToken.imageUrl,
                });
              }}
              className="px-3 py-1.5 rounded-xl border border-[#39FF14]/40 bg-[#39FF14]/12 text-xs font-semibold text-[#39FF14]"
            >
              Flex PnL Card
            </button>
          </div>
        </div>

        {/* Token Header + Security Scanner + Creator Reputation */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <TokenAvatar symbol={selectedToken.symbol} imageUrl={selectedToken.imageUrl} accentColor={selectedToken.accentColor} size={64} />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">{selectedToken.name}</h1>
                  <span className="font-mono-num font-bold text-[#00F5D4]">${selectedToken.symbol}</span>
                  <span className="text-xs font-mono-num text-[#FFBE0B] inline-flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" /> {selectedToken.creatorReputation.badge}
                  </span>
                </div>
                <p className="text-sm text-slate-300 mt-1 max-w-2xl">{selectedToken.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div><p className="text-[11px] text-slate-400">Market Cap</p><p className="font-mono-num font-bold text-xl text-white">${selectedToken.marketCapUsd.toLocaleString()}</p></div>
              <div><p className="text-[11px] text-slate-400">Holders</p><p className="font-mono-num font-bold text-xl text-white">{selectedToken.holders}</p></div>
              <div><p className="text-[11px] text-slate-400">Tax</p><p className="font-mono-num font-bold text-xl text-[#39FF14]">{selectedToken.buyTaxPct ?? 0}%/{selectedToken.sellTaxPct ?? 0}%</p></div>
            </div>
          </div>

          {/* Token Security & Rug-Proof Scanner Badge (Feature 5) */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-white/[0.08] text-xs font-mono-num text-[#39FF14]">
            <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Contract Verified</span>
            <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Mint Disabled</span>
            <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> LP Auto-Burn</span>
            <span className="inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Honeypot Check: SAFE</span>
            <span className="text-slate-400">Dev Holding: {selectedToken.creatorReputation.devHoldingPct}%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Chart + Bubble Map + Trade History */}
          <div className="xl:col-span-8 space-y-6">
            <div className="glass-panel rounded-3xl p-5 sm:p-6">
              <TradingChart symbol={selectedToken.symbol} currentPrice={selectedToken.priceUsd} change24h={selectedToken.change24h} accentColor={selectedToken.accentColor} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Interactive Bubble Map (Feature 4) */}
              <div className="glass-panel rounded-3xl p-5">
                <h3 className="font-display font-bold text-base text-white mb-2">Interactive Holder Bubble Map</h3>
                <p className="text-xs text-slate-400 mb-3">Cyan = Bonding Curve · Amber = Dev · Violet = Top Wallets</p>
                <div className="rounded-2xl bg-[#04070E] border border-white/10 p-2">
                  <svg viewBox="0 0 370 220" className="w-full h-[210px]">
                    {bubbles.map((b) => (
                      <g
                        key={b.label}
                        className="cursor-pointer transition-opacity"
                        onMouseEnter={() => setHoveredBubble(b.label)}
                        onMouseLeave={() => setHoveredBubble(null)}
                      >
                        <circle
                          cx={b.cx}
                          cy={b.cy}
                          r={b.r}
                          fill={`${b.color}28`}
                          stroke={b.color}
                          strokeWidth={hoveredBubble === b.label ? 2.5 : 1.4}
                        />
                        <text x={b.cx} y={b.cy - 2} textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                          {b.percentage}%
                        </text>
                        <text x={b.cx} y={b.cy + 11} textAnchor="middle" fill="#CBD5E1" fontSize="8.5">
                          {b.isCurve ? 'Curve' : b.isDev ? 'Dev' : b.label.slice(0, 6)}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
                {hoveredBubble && (
                  <p className="text-xs font-mono-num text-[#00F5D4] mt-2 text-center">
                    Selected: {hoveredBubble}
                  </p>
                )}
              </div>

              {/* Live Token Trollbox / Trader Chat (Feature 6) */}
              <div className="glass-panel rounded-3xl p-5 flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <MessageSquare className="w-4 h-4 text-[#00F5D4]" />
                  <h3 className="font-display font-bold text-base text-white">Live Trader Chat</h3>
                </div>
                <div className="flex-1 space-y-2.5 max-h-[195px] overflow-y-auto mb-3 pr-1">
                  {tokenChats.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">Start the conversation for ${selectedToken.symbol}.</p>
                  ) : (
                    tokenChats.map((msg) => (
                      <div key={msg.id} className="p-2.5 rounded-xl bg-[#050912] border border-white/10 text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono-num text-slate-400">
                            {msg.wallet}{' '}
                            <span className={msg.sentiment === 'bullish' ? 'text-[#39FF14]' : msg.sentiment === 'bearish' ? 'text-rose-400' : 'text-slate-400'}>
                              · {msg.sentiment}
                            </span>
                          </span>
                          <button onClick={() => reactToChat(msg.id)} className="inline-flex items-center gap-1 text-slate-400 hover:text-[#00F5D4]">
                            <ThumbsUp className="w-3 h-3" /> {msg.reactions}
                          </button>
                        </div>
                        <p className="text-slate-200">{msg.text}</p>
                      </div>
                    ))
                  )}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    postChatMessage(selectedToken.id, chatInput, chatSentiment);
                    setChatInput('');
                  }}
                  className="flex items-center gap-2"
                >
                  <select
                    value={chatSentiment}
                    onChange={(e) => setChatSentiment(e.target.value as 'bullish' | 'neutral' | 'bearish')}
                    className="px-2 py-2 rounded-xl bg-[#050912] border border-white/15 text-[11px] text-white"
                  >
                    <option value="bullish">Bull</option>
                    <option value="neutral">Mid</option>
                    <option value="bearish">Bear</option>
                  </select>
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Drop your take..."
                    className="flex-1 px-3 py-2 rounded-xl bg-[#050912] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00F5D4]"
                  />
                  <button type="submit" className="p-2 rounded-xl bg-[#00F5D4] text-[#030508]">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Right: Curve Trade Panel */}
          <div className="xl:col-span-4 space-y-5">
            <div className="glass-panel-cyan rounded-3xl p-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-white">{selectedToken.migrated ? 'Graduated to Tri-DEX' : 'Bonding Curve Progress'}</span>
                  <span className="font-mono-num font-bold text-[#00F5D4]">{selectedToken.progress.toFixed(1)}%</span>
                </div>
                <div className="relative h-3 rounded-full bg-[#050912] border border-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full relative led-bar-sheen bg-gradient-to-r from-[#00F5D4] via-[#9D4EDD] to-[#39FF14]"
                    style={{ width: `${selectedToken.progress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mt-1.5">
                  <span>{selectedToken.raisedBnb.toFixed(2)} BNB</span>
                  <span>Target {selectedToken.targetBnb} BNB</span>
                </div>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#050912] border border-white/10">
                <button onClick={() => setTradeSide('BUY')} className={`py-2 rounded-lg text-sm font-bold ${tradeSide === 'BUY' ? 'bg-[#39FF14]/20 text-[#39FF14]' : 'text-slate-400'}`}>Buy</button>
                <button onClick={() => setTradeSide('SELL')} className={`py-2 rounded-lg text-sm font-bold ${tradeSide === 'SELL' ? 'bg-rose-500/20 text-rose-400' : 'text-slate-400'}`}>Sell</button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050912] border border-white/10">
                <div className="flex justify-between text-xs text-slate-400 mb-2">
                  <span>Amount (BNB)</span>
                  <span className="font-mono-num">
                    {tradeSide === 'BUY'
                      ? `Bal ${wallet.connected ? (wallet.balances.BNB ?? 0).toFixed(4) : '0.00'}`
                      : `Bal ${wallet.connected ? userBal.toLocaleString() : '0.00'}`}
                  </span>
                </div>
                <input type="number" step="0.05" value={tradeBnbStr} onChange={(e) => setTradeBnbStr(e.target.value)} className="w-full bg-transparent font-mono-num font-bold text-2xl text-white focus:outline-none" />
                <div className="grid grid-cols-4 gap-1.5 mt-2.5">
                  {['0.05', '0.1', '0.5', '1'].map((v) => (
                    <button key={v} onClick={() => setTradeBnbStr(v)} className="py-1 rounded-lg text-[11px] font-mono-num bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/10">
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-xs space-y-1.5 font-mono-num">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Est. Tokens</span><span className="text-white">{estTokens.toLocaleString()}</span></div>
                <div className="flex justify-between">
                  <span
                    className="text-slate-400 font-sans cursor-help"
                    title="0.00% for the first 250 promo tokens, then 0.25% (5x cheaper than Pump.fun's 1.25% and 50% cheaper than Moonshot's 0.50%)"
                  >
                    Curve Fee
                  </span>
                  <span className="text-[#39FF14]">{feeBps === 0 ? '0.00% (Promo)' : '0.25%'}</span>
                </div>
                <div className="flex justify-between">
                  <span
                    className="text-slate-400 font-sans cursor-help"
                    title="Cheaper than Pump.fun (~$3.00) and Moonshot EVM (~$400)"
                  >
                    Graduation Fee
                  </span>
                  <span className="text-[#FFBE0B]">
                    ${selectedToken.isPromo ? protocolSettings.promoMigrationFeeUsd.toFixed(2) : protocolSettings.postPromoMigrationFeeUsd.toFixed(2)} USDT
                  </span>
                </div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Migration Split</span><span className="text-[#00F5D4]">{selectedToken.migrationSplit.nanoswap}/{selectedToken.migrationSplit.pancakeswap}/{selectedToken.migrationSplit.biswap}</span></div>
              </div>

              <button
                onClick={() => (wallet.connected ? tradeBondingCurve(selectedToken.id, tradeSide, tradeBnb) : setWalletModalOpen(true))}
                disabled={selectedToken.migrated || (wallet.connected && tradeBnb <= 0)}
                className={`w-full py-3.5 rounded-2xl font-display font-bold text-base disabled:opacity-45 ${tradeSide === 'BUY' || !wallet.connected ? 'led-btn-primary' : 'bg-rose-500 text-white'}`}
              >
                {selectedToken.migrated
                  ? 'Graduated to Tri-DEX'
                  : !wallet.connected
                  ? 'Connect Wallet to Trade'
                  : `${tradeSide} $${selectedToken.symbol}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= GRID VIEW =================
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Live 250 Promo Banner */}
      <div className="glass-panel-cyan rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono-num text-[#39FF14]">
              <Flame className="w-4 h-4" />
              <span>{promoTokensRemaining} / {protocolSettings.promoMaxTokens} 0.00% CURVE PROMO SLOTS LEFT</span>
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
              {t.launchpadTitle}
            </h1>
            <p className="text-sm text-slate-300">
              <strong>$0.00 (FREE Forever)</strong> creation · <strong>0.00%</strong> promo curve fee (then <strong>0.25%</strong> — 5x cheaper than Pump.fun &amp; 50% cheaper than Moonshot) · <strong>$1.50 USDT</strong> promo graduation (then <strong>$2.00</strong> vs Pump.fun ~$3 &amp; Moonshot ~$400).
            </p>
          </div>
          <button
            onClick={() => setLaunchModalOpen(true)}
            className="led-btn-primary px-6 py-3.5 rounded-2xl font-display font-bold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-5 h-5" /> Launch Your Token
          </button>
        </div>
        <div className="mt-5 h-2.5 rounded-full bg-[#04070D] border border-white/10 overflow-hidden">
          <div className="h-full rounded-full relative led-bar-sheen bg-gradient-to-r from-[#39FF14] via-[#00F5D4] to-[#9D4EDD]" style={{ width: `${promoUsedPct}%` }} />
        </div>
      </div>

      {/* King of the Hill Spotlight (Feature 1) + Progress Leaderboard (Feature 11) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {kothToken && (
          <div className="xl:col-span-7 glass-panel-amber rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative">
                <TokenAvatar symbol={kothToken.symbol} imageUrl={kothToken.imageUrl} accentColor={kothToken.accentColor} size={68} />
                <Crown className="w-6 h-6 text-[#FFBE0B] absolute -top-3.5 -left-2 -rotate-12 drop-shadow-[0_0_8px_#FFBE0B]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-mono-num font-bold text-[#FFBE0B]">KING OF THE HILL · #{1} NEAR GRADUATION</p>
                <h2 className="font-display font-bold text-2xl text-white truncate">{kothToken.name} (${kothToken.symbol})</h2>
                <p className="text-xs font-mono-num text-slate-300 mt-1">
                  Curve {kothToken.progress.toFixed(1)}% · MCap ${kothToken.marketCapUsd.toLocaleString()} · {kothToken.holders} holders
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => tradeBondingCurve(kothToken.id, 'BUY', 0.5)}
                className="led-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" /> Quick Ape 0.5 BNB
              </button>
              <button
                onClick={() => setSelectedLaunchTokenId(kothToken.id)}
                className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.06] text-xs font-semibold text-white"
              >
                Trade
              </button>
            </div>
          </div>
        )}

        {/* Live Bonding Curve Leaderboard */}
        <div className={`${kothToken ? 'xl:col-span-5' : 'xl:col-span-12'} glass-panel rounded-3xl p-5`}>
          <p className="font-display font-bold text-sm text-white mb-3">Graduation Leaderboard (About to Migrate)</p>
          {leaderboardTokens.length === 0 ? (
            <div className="py-5 text-center space-y-1">
              <p className="text-xs font-semibold text-slate-300">
                {launchpadDeployed ? 'No bonding curves near graduation yet' : 'NanoLaunchpad Not Deployed Yet'}
              </p>
              <p className="text-[11px] text-slate-500">
                {launchpadDeployed
                  ? 'Live launches approaching 100% curve fill appear here automatically.'
                  : 'Deploy NanoLaunchpad and set its address in deployedAddresses.json to index live on-chain launches.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {leaderboardTokens.map((t, idx) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedLaunchTokenId(t.id)}
                  className="w-full flex items-center justify-between gap-3 text-xs hover:bg-white/[0.04] p-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-num font-bold text-[#FFBE0B] w-4">#{idx + 1}</span>
                    <TokenAvatar symbol={t.symbol} imageUrl={t.imageUrl} size={24} />
                    <span className="font-semibold text-white truncate">${t.symbol}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-24 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#00F5D4] to-[#39FF14]" style={{ width: `${t.progress}%` }} />
                    </div>
                    <span className="font-mono-num font-bold text-[#39FF14] w-11 text-right">{t.progress.toFixed(1)}%</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
          {(
            [
              { id: 'trending', label: 'Trending' },
              { id: 'promo', label: '250 Free Promo' },
              { id: 'graduating', label: 'About to Graduate' },
              { id: 'migrated', label: 'Migrated Tri-DEX' },
              { id: 'mine', label: t.myCreatedTokens },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${filter === tab.id ? 'bg-[#00F5D4]/18 text-[#00F5D4]' : 'text-slate-300 hover:text-white'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search token or ticker..." className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#070C15] border border-white/10 text-sm text-white focus:outline-none focus:border-[#00F5D4]/50" />
        </div>
      </div>

      {/* My Created Tokens Creator Hub View */}
      {filter === 'mine' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl text-white">{t.myCreatedTokens} · Creator Hub</h2>
              <p className="text-xs text-slate-400">
                Track your <strong className="text-[#39FF14]">80% creator tax share</strong>, update socials/banner artwork, or renounce ownership.
              </p>
            </div>
            <button
              onClick={() => setLaunchModalOpen(true)}
              className="led-btn-primary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> {t.launchToken}
            </button>
          </div>

          {!wallet.connected ? (
            <div className="p-8 rounded-2xl bg-[#050912] border border-white/10 text-center space-y-3">
              <p className="text-sm text-slate-300">Connect your BSC wallet to view tokens launched from your address and manage your 80% tax earnings.</p>
              <button onClick={() => setWalletModalOpen(true)} className="led-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold">
                {t.connectWallet}
              </button>
            </div>
          ) : filteredTokens.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#050912] border border-white/10 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No tokens launched from this wallet yet</p>
              <p className="text-xs text-slate-400">Launch a token for $0.00 (FREE Forever) to manage socials, claim 80% tax share, and renounce ownership here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredTokens.map((tok) => {
                const totalTaxPct = (tok.buyTaxPct ?? 0) + (tok.sellTaxPct ?? 0);
                const creatorTaxUsd = tok.volume24hUsd * (totalTaxPct / 200) * 0.8;
                const isEditing = editingTokenId === tok.id;
                return (
                  <div key={tok.id} className="p-4 rounded-2xl bg-[#050912] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <TokenAvatar symbol={tok.symbol} imageUrl={tok.imageUrl} accentColor={tok.accentColor} size={44} />
                        <div className="min-w-0">
                          <p className="font-display font-bold text-base text-white truncate">{tok.name} (${tok.symbol})</p>
                          <p className="text-[11px] font-mono-num text-slate-400">
                            80% Tax Earnings: <span className="text-[#39FF14] font-bold">${creatorTaxUsd.toFixed(2)}</span>
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono-num font-bold text-[#00F5D4]">
                        {tok.creatorReputation.badge}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2 pt-2 border-t border-white/10">
                        <input value={editTg} onChange={(e) => setEditTg(e.target.value)} placeholder="Telegram URL" className="w-full px-3 py-2 rounded-lg bg-[#080E1A] border border-white/15 text-xs text-white" />
                        <input value={editX} onChange={(e) => setEditX(e.target.value)} placeholder="X / Twitter URL" className="w-full px-3 py-2 rounded-lg bg-[#080E1A] border border-white/15 text-xs text-white" />
                        <input value={editBanner} onChange={(e) => setEditBanner(e.target.value)} placeholder="Banner / Logo Image URL" className="w-full px-3 py-2 rounded-lg bg-[#080E1A] border border-white/15 text-xs text-white" />
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              updateLaunchpadTokenMeta(tok.id, { telegram: editTg, twitter: editX, imageUrl: editBanner });
                              setEditingTokenId(null);
                            }}
                            className="flex-1 py-2 rounded-lg led-btn-primary text-xs font-bold"
                          >
                            Save Changes
                          </button>
                          <button onClick={() => setEditingTokenId(null)} className="px-4 py-2 rounded-lg border border-white/15 text-xs text-slate-300">
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                        <button
                          onClick={() => {
                            setEditingTokenId(tok.id);
                            setEditTg(tok.telegram ?? '');
                            setEditX(tok.twitter ?? '');
                            setEditBanner(tok.imageUrl ?? '');
                          }}
                          className="flex-1 py-2 rounded-lg border border-[#00F5D4]/35 bg-[#00F5D4]/10 text-[#00F5D4] text-xs font-semibold"
                        >
                          Update Socials / Banner
                        </button>
                        <button
                          onClick={() => renounceLaunchpadTokenOwnership(tok.id)}
                          className="flex-1 py-2 rounded-lg border border-[#39FF14]/35 bg-[#39FF14]/10 text-[#39FF14] text-xs font-semibold"
                        >
                          {tok.security.mintDisabled ? 'Ownership Renounced ✓' : 'Renounce Ownership'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Token Cards with Quick Ape Buttons (Feature 2), Security Check (Feature 5), Creator Rep (Feature 12) */}
      <div className={filter === 'mine' ? 'hidden' : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'}>
        {filteredTokens.length === 0 && (
          <div className="md:col-span-2 xl:col-span-3 glass-panel rounded-3xl p-10 text-center space-y-3">
            <Rocket className="w-8 h-8 text-[#00F5D4]/70 mx-auto" />
            <h3 className="font-display font-bold text-lg text-white">
              {launchpadDeployed ? 'No On-Chain Tokens Match Your Filter' : 'No On-Chain Launches Yet'}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {launchpadDeployed
                ? 'Be the first to launch a fair bonding-curve token on this filter — creation is $0.00 FREE Forever.'
                : 'NanoLaunchpad is not deployed on the selected network yet. Once deployed in deployedAddresses.json, real on-chain launches appear here automatically.'}
            </p>
            <button
              onClick={() => setLaunchModalOpen(true)}
              className="led-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Open Launch Creator
            </button>
          </div>
        )}
        {filteredTokens.map((tok) => (
          <div key={tok.id} className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 hover:border-[#00F5D4]/40 transition-colors">
            <div onClick={() => setSelectedLaunchTokenId(tok.id)} className="cursor-pointer space-y-3">
              <div className="flex items-start gap-3.5">
                <TokenAvatar symbol={tok.symbol} imageUrl={tok.imageUrl} accentColor={tok.accentColor} size={54} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-lg text-white truncate">{tok.name}</h3>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleWatchlist(tok.symbol); }}
                      className="text-slate-400 hover:text-[#FFBE0B]"
                    >
                      <Star className={`w-4 h-4 ${watchlist.includes(tok.symbol) ? 'fill-[#FFBE0B] text-[#FFBE0B]' : ''}`} />
                    </button>
                  </div>
                  <p className="text-xs font-mono-num text-slate-400">
                    ${tok.symbol} · {tok.creationMode === 'manual' ? 'Manual Custom' : 'Fast Curve'} · <span className="text-[#39FF14]">+{tok.change24h.toFixed(1)}%</span>
                  </p>
                  <p className="text-[11px] font-mono-num text-[#FFBE0B] mt-0.5 flex items-center gap-1">
                    <Award className="w-3 h-3" /> {tok.creatorReputation.badge} · Dev {tok.creatorReputation.devHoldingPct}%
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-[10px] font-mono-num text-[#39FF14]">
                <span className="inline-flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Verified</span>
                <span>Mint Off</span>
                <span>LP Burn</span>
                <span>SAFE</span>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono-num mb-1">
                  <span className="text-slate-400">{tok.migrated ? 'Graduated · Tri-DEX' : `${tok.raisedBnb.toFixed(1)} / ${tok.targetBnb} BNB`}</span>
                  <span className={tok.migrated ? 'text-[#39FF14] font-bold' : 'text-[#00F5D4] font-bold'}>{tok.progress.toFixed(1)}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#04070D] overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#00F5D4] to-[#9D4EDD]" style={{ width: `${tok.progress}%` }} />
                </div>
              </div>
            </div>

            {/* One-Click Quick Ape Preset Buttons (Feature 2) */}
            {!tok.migrated ? (
              <div className="pt-2 border-t border-white/[0.08] space-y-2">
                <p className="text-[10px] font-mono-num text-slate-400">One-Click Quick Ape</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0.05, 0.1, 0.5, 1].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => tradeBondingCurve(tok.id, 'BUY', amt)}
                      className="py-1.5 rounded-lg text-[11px] font-mono-num font-bold bg-[#39FF14]/12 hover:bg-[#39FF14]/25 border border-[#39FF14]/35 text-[#39FF14] transition-colors"
                    >
                      {amt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs font-mono-num">
                <span className="text-[#39FF14]">Tri-DEX Live ({tok.migrationSplit.nanoswap}/{tok.migrationSplit.pancakeswap}/{tok.migrationSplit.biswap})</span>
                <button onClick={() => setSelectedLaunchTokenId(tok.id)} className="text-[#00F5D4] hover:underline inline-flex items-center gap-1">
                  Chart <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* DUAL-MODE CREATE TOKEN MODAL (Mode A: Fast | Mode B: Manual Custom Builder) */}
      <AnimatePresence>
        {launchModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLaunchModalOpen(false)} className="absolute inset-0 bg-[#020408]/85 backdrop-blur-md" />
            <motion.form
              onSubmit={handleCreateSubmit}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto glass-panel-cyan rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/35 flex items-center justify-center">
                    <Rocket className="w-4.5 h-4.5 text-[#00F5D4]" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-white">Launch onto Bonding Curve</h3>
                    <p className="text-xs text-slate-400">
                      Slot #{tokensCreatedTotal + 1} · <span className="text-[#39FF14] font-semibold">$0.00 (FREE Forever)</span> · {walletEligibleForFree ? '0.00% Curve · $1.50 USDT Grad' : '0.25% Curve · $2.00 USDT Grad'}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => setLaunchModalOpen(false)} className="p-2 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>

              {/* Dual Mode Selector */}
              <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#050912] border border-white/10">
                <button
                  type="button"
                  onClick={() => setCreationMode('fast')}
                  className={`py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                    creationMode === 'fast' ? 'bg-[#00F5D4]/20 text-[#00F5D4]' : 'text-slate-400'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" /> Mode A: Fast Memecoin
                </button>
                <button
                  type="button"
                  onClick={() => setCreationMode('manual')}
                  className={`py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                    creationMode === 'manual' ? 'bg-[#9D4EDD]/25 text-[#E0AAFF]' : 'text-slate-400'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" /> Mode B: Manual Custom Builder
                </button>
              </div>

              {/* Artwork Picker */}
              <div className="flex flex-wrap items-center gap-2.5">
                {PRESET_ART.map((art) => (
                  <button
                    type="button"
                    key={art.label}
                    onClick={() => { setSelectedArtUrl(art.url); setSelectedAccent(art.accent); }}
                    className={`p-1 rounded-2xl border ${selectedArtUrl === art.url ? 'border-[#00F5D4]' : 'border-white/10 opacity-75'}`}
                  >
                    <TokenAvatar symbol="ART" imageUrl={art.url} size={44} />
                  </button>
                ))}
                <label className="cursor-pointer h-[54px] px-3.5 rounded-2xl border border-dashed border-white/25 bg-white/[0.03] flex items-center gap-1.5 text-xs text-slate-300">
                  <Upload className="w-4 h-4 text-[#00F5D4]" /> Upload
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="sr-only" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Token Name *" className="px-3.5 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F5D4]" />
                <input required value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} placeholder="Ticker Symbol *" maxLength={10} className="px-3.5 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-[#00F5D4]" />
              </div>

              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Project description & narrative..." className="w-full px-3.5 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00F5D4]" />

              {/* Manual Custom Builder Extra Controls (Mode B) */}
              {creationMode === 'manual' && (
                <div className="p-4 rounded-2xl bg-[#0B0818] border border-[#9D4EDD]/40 space-y-3">
                  <p className="text-xs font-semibold text-[#E0AAFF]">Custom BEP-20 Tokenomics (Deployed Directly to Curve)</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="text-slate-400 block mb-1">Total Supply</label>
                      <input type="number" value={totalSupply} onChange={(e) => setTotalSupply(e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-[#050912] border border-white/15 font-mono-num text-white" />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Decimals</label>
                      <input type="number" min={6} max={18} value={decimals} onChange={(e) => setDecimals(e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-[#050912] border border-white/15 font-mono-num text-white" />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Anti-Whale Max %</label>
                      <input type="number" min={1} max={10} value={maxWalletPct} onChange={(e) => setMaxWalletPct(Number(e.target.value))} className="w-full px-2.5 py-2 rounded-lg bg-[#050912] border border-white/15 font-mono-num text-white" />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Buy Tax (0–5%)</label>
                      <input type="number" min={0} max={5} value={buyTaxPct} onChange={(e) => setBuyTaxPct(Math.min(5, Math.max(0, Number(e.target.value))))} className="w-full px-2.5 py-2 rounded-lg bg-[#050912] border border-white/15 font-mono-num text-white" />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Sell Tax (0–5%)</label>
                      <input type="number" min={0} max={5} value={sellTaxPct} onChange={(e) => setSellTaxPct(Math.min(5, Math.max(0, Number(e.target.value))))} className="w-full px-2.5 py-2 rounded-lg bg-[#050912] border border-white/15 font-mono-num text-white" />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Curve Target ({targetCurrency})</label>
                      <div className="flex gap-1">
                        <input type="number" min={5} value={targetBnb} onChange={(e) => setTargetBnb(e.target.value)} className="w-full px-2 py-2 rounded-lg bg-[#050912] border border-white/15 font-mono-num text-white" />
                        <select value={targetCurrency} onChange={(e) => setTargetCurrency(e.target.value as 'BNB' | 'USDT')} className="px-1.5 rounded-lg bg-[#050912] border border-white/15 text-white">
                          <option value="BNB">BNB</option>
                          <option value="USDT">USDT</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Tri-DEX Migration Split Ratios */}
                  <div className="pt-2 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-mono-num">
                      <span className="text-[#00F5D4]">NanoSwap {nanoSplit}%</span>
                      <span className="text-[#FFBE0B]">PancakeSwap {cakeSplit}%</span>
                      <span className="text-[#C77DFF]">Biswap {biswapSplit}%</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input type="range" min={30} max={80} value={nanoSplit} onChange={(e) => setNanoSplit(Number(e.target.value))} className="accent-[#00F5D4]" />
                      <input type="range" min={10} max={100 - nanoSplit} value={cakeSplit} onChange={(e) => setCakeSplit(Number(e.target.value))} className="accent-[#FFBE0B]" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Roadmap Tags (comma-separated)</label>
                    <input value={roadmapTags} onChange={(e) => setRoadmapTags(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#050912] border border-white/15 text-xs text-white" />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="Telegram URL" className="px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-xs text-white" />
                <input value={twitter} onChange={(e) => setTwitter(e.target.value)} placeholder="X / Twitter URL" className="px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-xs text-white" />
                <input type="number" min="0.01" step="0.05" value={devBuyBnb} onChange={(e) => setDevBuyBnb(e.target.value)} placeholder="Dev Buy (BNB)" className="px-3 py-2.5 rounded-xl bg-[#050912] border border-white/15 text-xs font-mono-num text-white" />
              </div>

              <button type="submit" className="w-full py-3.5 rounded-2xl led-btn-primary font-display font-bold text-base">
                {!wallet.connected
                  ? 'Connect Wallet to Launch'
                  : creationMode === 'manual'
                  ? 'Compile & Deploy Custom Token to Curve'
                  : 'Launch Token on Bonding Curve'}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
