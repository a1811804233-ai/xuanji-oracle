import React, { useMemo, useState } from 'react';
import type { DaYunCycle, LifeKLinePoint } from '../types/oracle';

interface Props {
  points: LifeKLinePoint[];
  daYunList: DaYunCycle[];
}

type RangeFilter = 'prime' | 'near10' | 'all';

const CURRENT_YEAR = new Date().getFullYear();

export const LifeKLineChart: React.FC<Props> = ({ points, daYunList }) => {
  const currentYear = CURRENT_YEAR;
  const currentPoint = points.find((p) => p.year === currentYear) ?? points[Math.min(25, points.length - 1)];

  const [range, setRange] = useState<RangeFilter>('prime');
  const [selectedYear, setSelectedYear] = useState<number>(currentPoint?.year ?? points[0]?.year ?? currentYear);

  const visiblePoints = useMemo(() => {
    if (range === 'near10') {
      const idx = points.findIndex((p) => p.year === currentYear);
      const start = Math.max(0, (idx >= 0 ? idx : 25) - 3);
      return points.slice(start, start + 12);
    }
    if (range === 'prime') {
      const ageNow = currentPoint?.age ?? 28;
      const startAge = Math.max(1, Math.min(45, ageNow - 10));
      return points.filter((p) => p.age >= startAge && p.age <= startAge + 34);
    }
    return points;
  }, [points, range, currentYear, currentPoint?.age]);

  const activePoint =
    points.find((p) => p.year === selectedYear) ?? visiblePoints[0] ?? points[0];

  const width = 920;
  const height = 310;
  const padL = 44;
  const padR = 20;
  const padT = 34;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const yMin = 10;
  const yMax = 100;
  const toY = (val: number) => padT + ((yMax - val) / (yMax - yMin)) * plotH;

  const stepX = plotW / Math.max(1, visiblePoints.length);
  const candleW = Math.max(4, Math.min(18, stepX * 0.58));

  // Moving average polyline
  const maPath = visiblePoints
    .map((_, i) => {
      const x = padL + i * stepX + stepX / 2;
      const windowSlice = visiblePoints.slice(Math.max(0, i - 2), i + 1);
      const avg = windowSlice.reduce((a, b) => a + b.score, 0) / windowSlice.length;
      const y = toY(avg);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  // Group visible DaYun header spans
  const daYunSpans = useMemo(() => {
    const spans: Array<{ label: string; startIdx: number; endIdx: number }> = [];
    visiblePoints.forEach((p, idx) => {
      const last = spans[spans.length - 1];
      if (last && last.label === p.daYun) {
        last.endIdx = idx;
      } else {
        spans.push({ label: p.daYun, startIdx: idx, endIdx: idx });
      }
    });
    return spans;
  }, [visiblePoints]);

  return (
    <div className="space-y-4">
      {/* Header & Range Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#b5aa95]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#d9534f] inline-block" />
            阳线（运势走强）
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#318d76] inline-block" />
            阴线（蓄势整固）
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#f2d98d] inline-block" />
            三载均线
          </span>
        </div>

        <div className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex rounded-lg border border-[#d4af37]/25 bg-black/40 p-0.5 text-xs">
          {(
            [
              { id: 'near10', label: '近十二年流年', shortLabel: '近12年' },
              { id: 'prime', label: '壮岁三十五载', shortLabel: '壮岁35载' },
              { id: 'all', label: '全人生 1–85岁', shortLabel: '全人生' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRange(tab.id)}
              className={`px-2 sm:px-3 py-1.5 rounded-md transition-colors cursor-pointer text-center ${
                range === tab.id
                  ? 'bg-[#d4af37]/20 text-[#f2d98d] font-medium'
                  : 'text-[#9e9481] hover:text-[#ece3d2]'
              }`}
            >
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="sm:hidden text-[11px] text-[#8d8371] text-center">
        ← 左右滑动图表查看历年运势，轻点柱体看详批 →
      </div>

      {/* SVG Candlestick Chart */}
      <div className="rounded-xl border border-[#d4af37]/20 bg-[#0b0b11]/90 p-2 md:p-3 overflow-x-auto touch-pan-x">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[640px] h-auto select-none">
          {/* DaYun subtle alternating bands */}
          {daYunSpans.map((sp, i) => {
            const x = padL + sp.startIdx * stepX;
            const w = (sp.endIdx - sp.startIdx + 1) * stepX;
            return (
              <g key={`${sp.label}-${sp.startIdx}`}>
                <rect
                  x={x}
                  y={padT}
                  width={w}
                  height={plotH}
                  fill={i % 2 === 0 ? 'rgba(212,175,55,0.03)' : 'rgba(255,255,255,0.01)'}
                />
                {w > 34 && (
                  <text
                    x={x + w / 2}
                    y={18}
                    textAnchor="middle"
                    fill="#bfa365"
                    fontSize="11"
                    fontFamily="Noto Serif SC, serif"
                  >
                    {sp.label === '童限' ? '童限' : `${sp.label}运`}
                  </text>
                )}
              </g>
            );
          })}

          {/* Horizontal Score Grid */}
          {[20, 40, 60, 80, 95].map((tick) => {
            const y = toY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#d4af37"
                  strokeOpacity={tick === 60 ? '0.22' : '0.1'}
                  strokeDasharray={tick === 60 ? '4 4' : '2 4'}
                />
                <text
                  x={padL - 8}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="central"
                  fill="#7e7565"
                  fontSize="10"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Moving Average Line */}
          <path d={maPath} fill="none" stroke="#f2d98d" strokeOpacity="0.65" strokeWidth="1.6" />

          {/* Candlesticks */}
          {visiblePoints.map((pt, i) => {
            const cx = padL + i * stepX + stepX / 2;
            const yHigh = toY(pt.high);
            const yLow = toY(pt.low);
            const yOpen = toY(pt.open);
            const yClose = toY(pt.close);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyH = Math.max(4, Math.abs(yClose - yOpen));
            const isUp = pt.trend === 'up';
            const strokeColor = isUp ? '#df5c4d' : '#318d76';
            const fillColor = isUp ? 'rgba(223, 92, 77, 0.85)' : 'rgba(49, 141, 118, 0.82)';
            const isCurrent = pt.year === currentYear;
            const isSelected = pt.year === activePoint?.year;
            const step = visiblePoints.length > 50 ? 6 : 3;
            const nearCurrent = visiblePoints.length > 15 && Math.abs(pt.year - currentYear) === 1;
            const showLabel =
              visiblePoints.length <= 15 || (i % step === 0 && !nearCurrent) || isCurrent;

            return (
              <g
                key={pt.year}
                className="cursor-pointer group"
                onClick={() => setSelectedYear(pt.year)}
                onMouseEnter={() => setSelectedYear(pt.year)}
              >
                {/* Invisible hit column */}
                <rect
                  x={padL + i * stepX}
                  y={padT}
                  width={stepX}
                  height={plotH}
                  fill={isSelected ? 'rgba(212, 175, 55, 0.11)' : 'transparent'}
                />

                {isCurrent && (
                  <line
                    x1={cx}
                    y1={padT}
                    x2={cx}
                    y2={padT + plotH}
                    stroke="#f2d98d"
                    strokeOpacity="0.55"
                    strokeDasharray="3 3"
                  />
                )}

                <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={strokeColor} strokeWidth="1.3" />
                <rect
                  x={cx - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyH}
                  rx="1.5"
                  fill={fillColor}
                  stroke={isSelected ? '#f8e6b0' : strokeColor}
                  strokeWidth={isSelected ? '1.5' : '0.8'}
                />

                {isCurrent && (
                  <text
                    x={cx}
                    y={padT + 11}
                    textAnchor="middle"
                    fill="#f8e6b0"
                    fontSize="10"
                    fontWeight="600"
                  >
                    今年
                  </text>
                )}

                {showLabel && (
                  <text
                    x={cx}
                    y={height - 18}
                    textAnchor="middle"
                    fill={isSelected || isCurrent ? '#f2d98d' : '#8d8371'}
                    fontSize="10"
                  >
                    {pt.year}
                  </text>
                )}
                {showLabel && (
                  <text
                    x={cx}
                    y={height - 6}
                    textAnchor="middle"
                    fill="#6e6657"
                    fontSize="9"
                  >
                    {pt.age}岁
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Year Inspection Card */}
      {activePoint && (
        <div className="rounded-xl border border-[#d4af37]/30 bg-gradient-to-r from-[#191722] to-[#111118] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-seal font-semibold text-[#f2d98d]">
                {activePoint.year}年 · {activePoint.ganZhi}流年（虚岁 {activePoint.age} 岁）
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#f2d98d]">
                主星：{activePoint.tenStar}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#d3c9b6]">
                大运：{activePoint.daYun}
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full border ${
                  activePoint.trend === 'up'
                    ? 'bg-rose-500/15 border-rose-500/35 text-rose-200'
                    : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                }`}
              >
                {activePoint.tag}
              </span>
            </div>
            <p className="text-sm text-[#d6cbb7] leading-relaxed">{activePoint.reason}</p>
          </div>

          <div className="shrink-0 flex md:flex-col items-center md:items-end justify-between gap-1 border-t md:border-t-0 md:border-l border-[#d4af37]/20 pt-3 md:pt-0 md:pl-5">
            <span className="text-xs text-[#9c927d]">流年气象指数</span>
            <span className="text-3xl font-seal font-bold gold-text-gradient tabular-nums">
              {activePoint.score}
            </span>
            <span className="text-[11px] text-[#8d8371] tabular-nums">
              高 {activePoint.high} / 低 {activePoint.low}
            </span>
          </div>
        </div>
      )}

      {/* DaYun Ribbon: horizontal scroll strip on mobile, full grid on desktop */}
      <div className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-5 lg:grid-cols-9 gap-2 pb-1">
        {daYunList.map((dy) => (
          <button
            key={dy.index}
            type="button"
            onClick={() => {
              const target = points.find((p) => p.year === dy.startYear);
              if (target) setSelectedYear(target.year);
            }}
            className={`min-w-[106px] sm:min-w-0 shrink-0 text-left rounded-lg p-2.5 border transition-all cursor-pointer ${
              dy.isCurrent
                ? 'border-[#d4af37] bg-[#d4af37]/14 shadow-[0_0_20px_-6px_rgba(212,175,55,0.35)]'
                : 'border-[#d4af37]/18 bg-white/[0.02] hover:border-[#d4af37]/45'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-seal font-semibold text-sm text-[#f2d98d]">{dy.ganZhi}</span>
              {dy.isCurrent && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#b83b33] text-[#f9e7e4]">今运</span>
              )}
            </div>
            <div className="text-[11px] text-[#b4a993] mt-0.5">{dy.tenStar}</div>
            <div className="text-[10px] text-[#7f7565] mt-1 tabular-nums">
              {dy.startAge}–{dy.endAge}岁 · {dy.startYear}
            </div>
            <div className="text-[10px] text-[#c8b279] mt-0.5">{dy.summaryTag}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
