import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { CandlePoint, ChartTradeMarker } from '../types/nanoswap';
import { ChartTimeframe, fetchGeckoOhlcv, fetchOnChainNanoCandles } from '../services/marketDataService';
import { OFFICIAL_WBNB_USDT_POOL } from '../config/web3Config';

interface TradingChartProps {
  symbol: string;
  chainId?: number;
  currentPrice: number;
  change24h: number;
  accentColor?: string;
  poolAddress?: string;
  entryPrice?: number;
  takeProfitPrice?: number;
  stopLossPrice?: number;
  markers?: ChartTradeMarker[];
  tall?: boolean;
}

const TIMEFRAMES: ChartTimeframe[] = ['1M', '5M', '15M', '1H', '4H', '1D', '1W'];

export const TradingChart: React.FC<TradingChartProps> = ({
  symbol,
  chainId = 56,
  currentPrice,
  change24h,
  accentColor = '#00F5D4',
  poolAddress,
  entryPrice,
  takeProfitPrice,
  stopLossPrice,
  markers = [],
  tall = false,
}) => {
  const [timeframe, setTimeframe] = useState<ChartTimeframe>('15M');
  const [mode, setMode] = useState<'candles' | 'area'>('candles');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [series, setSeries] = useState<CandlePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [dataSource, setDataSource] = useState<'on-chain' | 'external-prelaunch' | 'pre-launch'>('external-prelaunch');

  const activePool = poolAddress && /^0x[a-fA-F0-9]{40}$/.test(poolAddress)
    ? poolAddress
    : OFFICIAL_WBNB_USDT_POOL;

  useEffect(() => {
    let cancelled = false;

    const load = async (initial = false) => {
      if (initial) setLoading(true);
      let data = await fetchOnChainNanoCandles(chainId, timeframe, 48, symbol);
      let source: 'on-chain' | 'external-prelaunch' | 'pre-launch' = 'on-chain';
      if (data === null) {
        data = await fetchGeckoOhlcv(activePool, timeframe, 48);
        source = 'external-prelaunch';
      } else if (data.length === 0) {
        source = 'pre-launch';
      }
      if (!cancelled) {
        setSeries(data);
        setDataSource(source);
        setLastUpdated(Date.now());
        setLoading(false);
      }
    };

    load(true);
    const interval = setInterval(() => load(false), 15_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activePool, timeframe, chainId]);

  const width = 880;
  const height = tall ? 430 : 290;
  const padL = 12;
  const padR = 86;
  const padT = 22;
  const padB = 58;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const livePrice = useMemo(() => {
    if (currentPrice > 0) return currentPrice;
    return series.length > 0 ? series[series.length - 1].close : 0;
  }, [currentPrice, series]);

  const { minP, maxP, maxVol } = useMemo(() => {
    if (series.length === 0) return { minP: 0, maxP: 1, maxVol: 1 };
    const lows = series.map((d) => d.low);
    const highs = series.map((d) => d.high);
    const vols = series.map((d) => d.volume);
    if (entryPrice && entryPrice > 0) {
      lows.push(entryPrice);
      highs.push(entryPrice);
    }
    if (takeProfitPrice && takeProfitPrice > 0) {
      lows.push(takeProfitPrice);
      highs.push(takeProfitPrice);
    }
    if (stopLossPrice && stopLossPrice > 0) {
      lows.push(stopLossPrice);
      highs.push(stopLossPrice);
    }
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    const pad = (max - min) * 0.12 || max * 0.05 || 1;
    return { minP: min - pad, maxP: max + pad, maxVol: Math.max(...vols, 1) };
  }, [series, entryPrice, takeProfitPrice, stopLossPrice]);

  const toY = (price: number) => padT + ((maxP - price) / Math.max(1e-9, maxP - minP)) * chartH;
  const stepX = series.length > 0 ? chartW / series.length : chartW;
  const toX = (i: number) => padL + i * stepX + stepX / 2;

  const areaPath = useMemo(() => {
    if (series.length === 0) return { line: '', fill: '' };
    const linePts = series.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(d.close)}`).join(' ');
    const lastX = toX(series.length - 1);
    const firstX = toX(0);
    return {
      line: linePts,
      fill: `${linePts} L ${lastX} ${padT + chartH} L ${firstX} ${padT + chartH} Z`,
    };
  }, [series, minP, maxP]);

  const activeCandle = hoverIdx !== null && series[hoverIdx] ? series[hoverIdx] : series[series.length - 1];
  const refPrice = activeCandle?.close ?? livePrice;
  const priceDecimals = refPrice > 0 && refPrice < 0.001 ? 7 : refPrice > 0 && refPrice < 10 ? 4 : 2;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxP - t * (maxP - minP));

  const levelLines = [
    entryPrice && entryPrice > 0
      ? { key: 'entry', label: 'ENTRY', price: entryPrice, color: '#00F5D4', textColor: '#030508' }
      : null,
    takeProfitPrice && takeProfitPrice > 0
      ? { key: 'tp', label: 'TP', price: takeProfitPrice, color: '#39FF14', textColor: '#030508' }
      : null,
    stopLossPrice && stopLossPrice > 0
      ? { key: 'sl', label: 'SL', price: stopLossPrice, color: '#FF3B6B', textColor: '#FFFFFF' }
      : null,
  ].filter(Boolean) as Array<{ key: string; label: string; price: number; color: string; textColor: string }>;

  const plottedMarkers = useMemo(() => {
    if (series.length === 0) return [];
    return markers
      .filter((m) => m.symbol.toUpperCase() === symbol.toUpperCase())
      .slice(0, 12)
      .map((m, idx) => ({
        ...m,
        candleIndex: Math.max(2, Math.min(series.length - 1, series.length - 1 - idx * 3)),
      }));
  }, [markers, series.length, symbol]);

  return (
    <div className="w-full">
      {/* Toolbar */}
      <div className="mb-2 flex items-center justify-between gap-2 text-[10px] text-slate-500">
        <span>{dataSource === 'on-chain' ? 'ON-CHAIN SWAP EVENTS' : dataSource === 'pre-launch' ? 'PRE-LAUNCH · NO ON-CHAIN SWAPS' : 'EXTERNAL MARKET HISTORY · PRE-DEPLOYMENT'}</span>
        {lastUpdated ? <span>Updated {new Date(lastUpdated).toLocaleTimeString()}</span> : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-display font-bold text-2xl text-white font-mono-num">
            {refPrice > 0 ? `$${refPrice.toFixed(priceDecimals)}` : '—'}
          </span>
          <span
            className={`text-xs font-mono-num font-semibold ${
              change24h >= 0 ? 'text-[#39FF14]' : 'text-rose-400'
            }`}
          >
            {change24h >= 0 ? '+' : ''}
            {change24h.toFixed(2)}% (24h)
          </span>
          {activeCandle && (
            <div className="hidden sm:flex items-center gap-2.5 text-[11px] font-mono-num text-slate-400">
              <span>O: {activeCandle.open.toFixed(priceDecimals)}</span>
              <span>H: {activeCandle.high.toFixed(priceDecimals)}</span>
              <span>L: {activeCandle.low.toFixed(priceDecimals)}</span>
              <span>C: {activeCandle.close.toFixed(priceDecimals)}</span>
            </div>
          )}
          <span className="text-[10px] font-mono-num text-slate-500 inline-flex items-center gap-1">
            <RefreshCw className={`w-2.5 h-2.5 ${loading ? 'animate-spin text-[#00F5D4]' : ''}`} />
            GeckoTerminal Live {lastUpdated ? '· 15s' : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/10">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono-num font-semibold transition-colors ${
                  timeframe === tf ? 'bg-[#00F5D4]/18 text-[#00F5D4]' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/10">
            <button
              onClick={() => setMode('candles')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                mode === 'candles' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Candles
            </button>
            <button
              onClick={() => setMode('area')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                mode === 'area' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Area
            </button>
          </div>
        </div>
      </div>

      {/* Live Chart Canvas or Loading / Empty State */}
      <div className="relative w-full rounded-2xl bg-[#04070E]/90 border border-white/[0.07] p-2 overflow-hidden">
        {loading && series.length === 0 ? (
          <div className={`flex flex-col items-center justify-center gap-2 text-xs text-slate-400 ${tall ? 'h-[330px] sm:h-[430px]' : 'h-[250px] sm:h-[290px]'}`}>
            <Loader2 className="w-6 h-6 animate-spin text-[#00F5D4]" />
            <span>{dataSource === 'on-chain' ? 'Loading NanoSwap on-chain swap events…' : 'Loading external market candles…'}</span>
          </div>
        ) : series.length === 0 ? (
          <div className={`flex flex-col items-center justify-center gap-2 text-xs text-slate-400 text-center px-6 ${tall ? 'h-[330px] sm:h-[430px]' : 'h-[250px] sm:h-[290px]'}`}>
            <p className="text-white font-semibold">{dataSource === 'pre-launch' ? 'Pre-launch · no on-chain swaps yet' : 'Live candles temporarily unavailable'}</p>
            <p className="text-slate-500">{dataSource === 'pre-launch' ? `No NanoMigrationController or Nano pool swap events were found for ${timeframe}.` : `Pool ${activePool.slice(0, 10)}... returned no candles for ${timeframe}. Will retry automatically.`}</p>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className={`w-full select-none ${tall ? 'h-[330px] sm:h-[430px]' : 'h-[250px] sm:h-[290px]'}`}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id={`area-grad-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
              </linearGradient>
            </defs>

            {yTicks.map((val, idx) => {
              const y = toY(val);
              return (
                <g key={idx}>
                  <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="rgba(148,163,184,0.1)" strokeDasharray="3 4" />
                  <text x={width - padR + 8} y={y + 4} fill="#94A3B8" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
                    ${val.toFixed(priceDecimals)}
                  </text>
                </g>
              );
            })}

            {series.map((d, i) => {
              const vH = (d.volume / maxVol) * 32;
              const isUp = d.close >= d.open;
              return (
                <rect
                  key={`v-${i}`}
                  x={toX(i) - stepX * 0.28}
                  y={height - 22 - vH}
                  width={Math.max(1.5, stepX * 0.56)}
                  height={vH}
                  rx="1.5"
                  fill={isUp ? 'rgba(57,255,20,0.22)' : 'rgba(255,59,107,0.22)'}
                />
              );
            })}

            {mode === 'area' ? (
              <g>
                <path d={areaPath.fill} fill={`url(#area-grad-${symbol})`} />
                <path d={areaPath.line} fill="none" stroke={accentColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ) : (
              series.map((d, i) => {
                const cx = toX(i);
                const isUp = d.close >= d.open;
                const color = isUp ? '#39FF14' : '#FF3B6B';
                const bodyTop = toY(Math.max(d.open, d.close));
                const bodyBottom = toY(Math.min(d.open, d.close));
                const bodyH = Math.max(2, bodyBottom - bodyTop);
                return (
                  <g key={`c-${i}`}>
                    <line x1={cx} y1={toY(d.high)} x2={cx} y2={toY(d.low)} stroke={color} strokeWidth="1.4" opacity="0.88" />
                    <rect x={cx - Math.max(2.5, stepX * 0.3)} y={bodyTop} width={Math.max(5, stepX * 0.6)} height={bodyH} rx="1.2" fill={color} fillOpacity={isUp ? 0.92 : 0.88} />
                  </g>
                );
              })
            )}

            {livePrice > 0 && (
              <>
                <line x1={padL} y1={toY(livePrice)} x2={width - padR} y2={toY(livePrice)} stroke={accentColor} strokeWidth="1" strokeDasharray="4 4" opacity="0.65" />
                <rect x={width - padR + 2} y={toY(livePrice) - 10} width={76} height={20} rx="5" fill={accentColor} />
                <text x={width - padR + 40} y={toY(livePrice) + 3.5} textAnchor="middle" fill="#030508" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  ${livePrice.toFixed(priceDecimals)}
                </text>
              </>
            )}

            {levelLines.map((lvl) => {
              const y = toY(lvl.price);
              return (
                <g key={lvl.key} pointerEvents="none">
                  <line x1={padL} y1={y} x2={width - padR} y2={y} stroke={lvl.color} strokeWidth="1.4" strokeDasharray="6 4" opacity="0.9" />
                  <rect x={width - padR + 2} y={y - 9} width={78} height={18} rx="4" fill={lvl.color} />
                  <text x={width - padR + 41} y={y + 3} textAnchor="middle" fill={lvl.textColor} fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {lvl.label} ${lvl.price.toFixed(priceDecimals)}
                  </text>
                </g>
              );
            })}

            {plottedMarkers.map((mk) => {
              const cx = toX(mk.candleIndex);
              const candle = series[mk.candleIndex];
              if (!candle) return null;
              const isBuy = mk.side === 'BUY';
              const baseY = isBuy ? toY(candle.low) + 12 : toY(candle.high) - 12;
              const points = isBuy
                ? `${cx},${baseY - 7} ${cx - 5.5},${baseY + 4} ${cx + 5.5},${baseY + 4}`
                : `${cx},${baseY + 7} ${cx - 5.5},${baseY - 4} ${cx + 5.5},${baseY - 4}`;
              const color = isBuy ? '#39FF14' : '#FF3B6B';
              return (
                <g key={mk.id} pointerEvents="none">
                  <polygon points={points} fill={color} stroke="#030508" strokeWidth="1" />
                  <text x={cx} y={isBuy ? baseY + 14 : baseY - 8} textAnchor="middle" fill={color} fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {isBuy ? 'B' : 'S'}
                  </text>
                </g>
              );
            })}

            {series.map((d, i) => {
              if (i % 8 !== 0) return null;
              return (
                <text key={`t-${i}`} x={toX(i)} y={height - 6} textAnchor="middle" fill="#64748B" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  {d.time}
                </text>
              );
            })}

            {hoverIdx !== null && series[hoverIdx] && (
              <g pointerEvents="none">
                <line x1={toX(hoverIdx)} y1={padT} x2={toX(hoverIdx)} y2={height - 22} stroke="rgba(255,255,255,0.28)" strokeDasharray="3 3" />
                <circle cx={toX(hoverIdx)} cy={toY(series[hoverIdx].close)} r="4.5" fill={accentColor} stroke="#030508" strokeWidth="2" />
              </g>
            )}

            {series.map((_, i) => (
              <rect key={`h-${i}`} x={padL + i * stepX} y={0} width={stepX} height={height} fill="transparent" onMouseEnter={() => setHoverIdx(i)} />
            ))}
          </svg>
        )}
      </div>
    </div>
  );
};
