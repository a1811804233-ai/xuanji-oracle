import React from 'react';
import type { DualElementBalancePoint, FiveElement } from '../types/oracle';

interface Props {
  points: DualElementBalancePoint[];
  nameA: string;
  nameB: string;
}

const ELEMENT_COLOR_BADGE: Record<FiveElement, string> = {
  木: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
  火: 'text-rose-300 border-rose-500/35 bg-rose-500/10',
  土: 'text-amber-300 border-amber-500/35 bg-amber-500/10',
  金: 'text-stone-200 border-stone-400/35 bg-stone-400/10',
  水: 'text-sky-300 border-sky-500/35 bg-sky-500/10',
};

export const SynastryRadarChart: React.FC<Props> = ({ points, nameA, nameB }) => {
  const cx = 135;
  const cy = 128;
  const maxR = 82;
  const maxPct = Math.max(40, ...points.flatMap((p) => [p.pctA, p.pctB]));

  const getPoint = (index: number, radius: number) => {
    const angle = (-90 + index * 72) * (Math.PI / 180);
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  };

  const buildPolygon = (getter: (p: DualElementBalancePoint) => number) =>
    points
      .map((p, idx) => {
        const r = Math.max(10, (getter(p) / maxPct) * maxR);
        const pt = getPoint(idx, r);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
      {/* Dual Overlay Radar SVG */}
      <div className="md:col-span-5 flex flex-col items-center">
        <svg viewBox="0 0 270 256" className="w-full max-w-[255px]">
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const pts = points
              .map((_, idx) => {
                const p = getPoint(idx, maxR * ratio);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={ratio}
                points={pts}
                fill="none"
                stroke="#d4af37"
                strokeOpacity={ratio === 1 ? '0.32' : '0.14'}
                strokeWidth="1"
              />
            );
          })}

          {points.map((_, idx) => {
            const end = getPoint(idx, maxR);
            return (
              <line
                key={idx}
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                stroke="#d4af37"
                strokeOpacity="0.18"
                strokeWidth="1"
              />
            );
          })}

          {/* Person A Polygon (Gold) */}
          <polygon
            points={buildPolygon((p) => p.pctA)}
            fill="rgba(242, 217, 141, 0.18)"
            stroke="#f2d98d"
            strokeWidth="2"
          />

          {/* Person B Polygon (Cinnabar) */}
          <polygon
            points={buildPolygon((p) => p.pctB)}
            fill="rgba(223, 108, 99, 0.18)"
            stroke="#df6c63"
            strokeWidth="2"
            strokeDasharray="4 2"
          />

          {points.map((p, idx) => {
            const labelPt = getPoint(idx, maxR + 21);
            return (
              <text
                key={p.element}
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#efe6d5"
                fontSize="12.5"
                fontWeight="600"
                fontFamily="Noto Serif SC, serif"
              >
                {p.element} {p.combinedPct}%
              </text>
            );
          })}
        </svg>

        <div className="flex items-center gap-4 text-[11px] text-[#cfc5b2] -mt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#f2d98d] inline-block" />
            {nameA}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#df6c63] inline-block" />
            {nameB}
          </span>
        </div>
      </div>

      {/* Dual Stacked Balance Breakdown */}
      <div className="md:col-span-7 space-y-2.5">
        <div className="text-xs text-[#9c927d]">
          双方五行力量对照与合盘互补均值（理想均衡区间约为每项 15%–25%）
        </div>
        {points.map((p) => {
          const balanced = p.combinedPct >= 14 && p.combinedPct <= 28;
          return (
            <div key={p.element} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-1.5 py-0.5 rounded border text-[11px] font-medium ${ELEMENT_COLOR_BADGE[p.element]}`}>
                    {p.element}
                  </span>
                  <span className="text-[11px] text-[#b5aa95] tabular-nums">
                    {nameA} {p.pctA}% · {nameB} {p.pctB}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {balanced && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-300 border border-emerald-500/25">
                      互补均衡
                    </span>
                  )}
                  <span className="text-xs font-semibold text-[#f8e6b0] tabular-nums w-11 text-right">
                    {p.combinedPct}%
                  </span>
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden flex">
                <div
                  className="h-full bg-[#f2d98d]/80"
                  style={{ width: `${Math.min(50, p.pctA)}%` }}
                  title={`${nameA}: ${p.pctA}%`}
                />
                <div
                  className="h-full bg-[#df6c63]/80"
                  style={{ width: `${Math.min(50, p.pctB)}%` }}
                  title={`${nameB}: ${p.pctB}%`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
