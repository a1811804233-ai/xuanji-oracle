import React from 'react';
import type { ElementStat, FiveElement } from '../types/oracle';

const ELEMENT_COLORS: Record<FiveElement, { stroke: string; fill: string; badge: string }> = {
  木: { stroke: '#3fb984', fill: 'rgba(63, 185, 132, 0.22)', badge: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10' },
  火: { stroke: '#df5c4d', fill: 'rgba(223, 92, 77, 0.22)', badge: 'text-rose-300 border-rose-500/35 bg-rose-500/10' },
  土: { stroke: '#d4af37', fill: 'rgba(212, 175, 55, 0.24)', badge: 'text-amber-300 border-amber-500/35 bg-amber-500/10' },
  金: { stroke: '#e8e2d2', fill: 'rgba(232, 226, 210, 0.2)', badge: 'text-stone-200 border-stone-400/35 bg-stone-400/10' },
  水: { stroke: '#4d9de0', fill: 'rgba(77, 157, 224, 0.22)', badge: 'text-sky-300 border-sky-500/35 bg-sky-500/10' },
};

interface Props {
  stats: ElementStat[];
  favorable: FiveElement[];
  unfavorable: FiveElement[];
}

export const FiveElementsRadar: React.FC<Props> = ({ stats, favorable, unfavorable }) => {
  const cx = 135;
  const cy = 128;
  const maxR = 82;
  const maxPct = Math.max(42, ...stats.map((s) => s.percentage));

  const getPoint = (index: number, radius: number) => {
    const angle = (-90 + index * 72) * (Math.PI / 180);
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  };

  const dataPolygon = stats
    .map((s, idx) => {
      const r = Math.max(12, (s.percentage / maxPct) * maxR);
      const pt = getPoint(idx, r);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
      {/* SVG Pentagon Radar */}
      <div className="md:col-span-5 flex justify-center">
        <svg viewBox="0 0 270 256" className="w-full max-w-[260px]">
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const pts = stats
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

          {stats.map((_, idx) => {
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

          <polygon
            points={dataPolygon}
            fill="rgba(212, 175, 55, 0.22)"
            stroke="#f2d98d"
            strokeWidth="2"
          />

          {stats.map((s, idx) => {
            const r = Math.max(12, (s.percentage / maxPct) * maxR);
            const pt = getPoint(idx, r);
            const labelPt = getPoint(idx, maxR + 22);
            const isFav = favorable.includes(s.element);
            return (
              <g key={s.element}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4"
                  fill={ELEMENT_COLORS[s.element].stroke}
                  stroke="#08080c"
                  strokeWidth="1.5"
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y - 4}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isFav ? '#f2d98d' : '#dcd3c0'}
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="Noto Serif SC, serif"
                >
                  {s.element} {s.percentage}%
                </text>
                {isFav && (
                  <text
                    x={labelPt.x}
                    y={labelPt.y + 11}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#d4af37"
                    fontSize="9.5"
                  >
                    ★ 喜用
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Horizontal bars & roles */}
      <div className="md:col-span-7 space-y-2.5">
        {stats.map((s) => {
          const isFav = favorable.includes(s.element);
          const isUnfav = unfavorable.includes(s.element);
          const color = ELEMENT_COLORS[s.element];
          return (
            <div key={s.element} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`px-1.5 py-0.5 rounded border text-[11px] font-medium ${color.badge}`}>
                    {s.element}
                  </span>
                  <span className="text-[#cfc5b2]">{s.tenStarRole}</span>
                  {isFav && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#d4af37]/15 text-[#f2d98d] border border-[#d4af37]/30">
                      喜用神
                    </span>
                  )}
                  {isUnfav && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-300/90 border border-rose-500/25">
                      忌神宜制
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="text-[11px] text-[#9c927d]">{s.status}</span>
                  <span className="font-semibold text-[#efe6d5] w-11 text-right">{s.percentage}%</span>
                </div>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, s.percentage * 2.1)}%`,
                    backgroundColor: color.stroke,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
