import React, { useState } from 'react';
import type { DualTimelinePoint } from '../types/oracle';

interface Props {
  points: DualTimelinePoint[];
  nameA: string;
  nameB: string;
}

const CURRENT_YEAR = new Date().getFullYear();

export const SynastryLineChart: React.FC<Props> = ({ points, nameA, nameB }) => {
  const defaultPoint = points.find((p) => p.year === CURRENT_YEAR) ?? points[0];
  const [selectedYear, setSelectedYear] = useState<number>(defaultPoint?.year ?? CURRENT_YEAR);

  const activePoint = points.find((p) => p.year === selectedYear) ?? defaultPoint;

  const width = 820;
  const height = 270;
  const padL = 40;
  const padR = 24;
  const padT = 28;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const yMin = 30;
  const yMax = 100;
  const toY = (v: number) => padT + ((yMax - v) / (yMax - yMin)) * plotH;
  const stepX = plotW / Math.max(1, points.length - 1);
  const toX = (idx: number) => padL + idx * stepX;

  const buildPath = (getter: (p: DualTimelinePoint) => number) =>
    points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(idx).toFixed(1)} ${toY(getter(p)).toFixed(1)}`)
      .join(' ');

  const pathA = buildPath((p) => p.scoreA);
  const pathB = buildPath((p) => p.scoreB);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[#cfc5b2]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#f2d98d] inline-block" />
            <span>{nameA || '甲方'}流年曲线</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#df6c63] inline-block" />
            <span>{nameB || '乙方'}流年曲线</span>
          </span>
        </div>
        <span className="text-[11px] text-[#8d8371]">轻点年份节点查看双人流年共振详批</span>
      </div>

      <div className="rounded-xl border border-[#d4af37]/20 bg-[#0b0b11]/90 p-2 md:p-3 overflow-x-auto touch-pan-x">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[580px] h-auto select-none">
          {[40, 60, 80, 95].map((tick) => {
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
                <text x={padL - 8} y={y} textAnchor="end" dominantBaseline="central" fill="#7e7565" fontSize="10">
                  {tick}
                </text>
              </g>
            );
          })}

          <path d={pathA} fill="none" stroke="#f2d98d" strokeWidth="2.2" />
          <path d={pathB} fill="none" stroke="#df6c63" strokeWidth="2.2" strokeDasharray="5 3" />

          {points.map((pt, idx) => {
            const x = toX(idx);
            const yA = toY(pt.scoreA);
            const yB = toY(pt.scoreB);
            const isSelected = pt.year === activePoint?.year;
            const isCurrent = pt.year === CURRENT_YEAR;

            return (
              <g
                key={pt.year}
                className="cursor-pointer"
                onClick={() => setSelectedYear(pt.year)}
                onMouseEnter={() => setSelectedYear(pt.year)}
              >
                <rect
                  x={x - Math.max(12, stepX / 2)}
                  y={padT}
                  width={Math.max(24, stepX)}
                  height={plotH}
                  fill={isSelected ? 'rgba(212, 175, 55, 0.09)' : 'transparent'}
                />

                {isCurrent && (
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke="#f2d98d"
                    strokeOpacity="0.45"
                    strokeDasharray="3 3"
                  />
                )}

                {isCurrent && (
                  <text x={x} y={15} textAnchor="middle" fill="#f8e6b0" fontSize="10" fontWeight="600">
                    今年
                  </text>
                )}

                <circle
                  cx={x}
                  cy={yA}
                  r={isSelected ? 5 : 3.2}
                  fill="#f2d98d"
                  stroke="#08080c"
                  strokeWidth="1.2"
                />
                <circle
                  cx={x}
                  cy={yB}
                  r={isSelected ? 5 : 3.2}
                  fill="#df6c63"
                  stroke="#08080c"
                  strokeWidth="1.2"
                />

                <text
                  x={x}
                  y={height - 18}
                  textAnchor="middle"
                  fill={isSelected || isCurrent ? '#f2d98d' : '#8d8371'}
                  fontSize="10"
                >
                  {pt.year}
                </text>
                <text x={x} y={height - 6} textAnchor="middle" fill="#6e6657" fontSize="9">
                  {pt.ganZhi}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {activePoint && (
        <div className="rounded-xl border border-[#d4af37]/30 bg-gradient-to-r from-[#191722] to-[#111118] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-seal font-semibold text-base text-[#f2d98d]">
                {activePoint.year}年 · {activePoint.ganZhi}流年
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#f2d98d]">
                {activePoint.combinedTag}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#d6cbb7] leading-relaxed">{activePoint.note}</p>
          </div>

          <div className="flex items-center gap-4 shrink-0 border-t sm:border-t-0 sm:border-l border-[#d4af37]/20 pt-2.5 sm:pt-0 sm:pl-4">
            <div className="text-center">
              <div className="text-[11px] text-[#9c927d]">{nameA || '甲方'}</div>
              <div className="text-xl font-seal font-bold text-[#f2d98d] tabular-nums">{activePoint.scoreA}</div>
            </div>
            <div className="text-center">
              <div className="text-[11px] text-[#9c927d]">{nameB || '乙方'}</div>
              <div className="text-xl font-seal font-bold text-[#e68780] tabular-nums">{activePoint.scoreB}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
