import React from 'react';
import { ZODIAC_SIGNS } from '../data/zodiacSigns';
import type { AstrologyChartData } from '../types/oracle';

interface Props {
  astrology: AstrologyChartData;
}

export const AstroNatalWheel: React.FC<Props> = ({ astrology }) => {
  const cx = 180;
  const cy = 180;
  const outerR = 160;
  const signInnerR = 126;
  const planetR = 96;
  const aspectR = 64;

  // Orient 0° Aries at left (180 deg SVG) or Ascendant at left if available
  const ascLon = astrology.risingSign ? astrology.risingSign.startLongitude : 0;
  const lonToAngleRad = (lon: number) => {
    const relDeg = 180 - (lon - ascLon);
    return (relDeg * Math.PI) / 180;
  };

  const posMap = new Map<string, { x: number; y: number }>();

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 360 360" className="w-full max-w-[330px] select-none">
        <defs>
          <radialGradient id="wheelBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1c1926" />
            <stop offset="100%" stopColor="#0b0b11" />
          </radialGradient>
        </defs>

        <circle cx={cx} cy={cy} r={outerR} fill="url(#wheelBg)" stroke="#d4af37" strokeOpacity="0.4" strokeWidth="1.2" />
        <circle cx={cx} cy={cy} r={signInnerR} fill="none" stroke="#d4af37" strokeOpacity="0.28" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={aspectR} fill="none" stroke="#d4af37" strokeOpacity="0.22" strokeWidth="0.9" />

        {/* 12 Zodiac Sign Sectors */}
        {ZODIAC_SIGNS.map((sign) => {
          const a1 = lonToAngleRad(sign.startLongitude);
          const aMid = lonToAngleRad(sign.startLongitude + 15);
          const x1 = cx + signInnerR * Math.cos(a1);
          const y1 = cy + signInnerR * Math.sin(a1);
          const x2 = cx + outerR * Math.cos(a1);
          const y2 = cy + outerR * Math.sin(a1);
          const tx = cx + ((signInnerR + outerR) / 2) * Math.cos(aMid);
          const ty = cy + ((signInnerR + outerR) / 2) * Math.sin(aMid);
          const isSun = sign.id === astrology.sunSign.id;

          return (
            <g key={sign.id}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#d4af37" strokeOpacity="0.25" strokeWidth="0.9" />
              <text
                x={tx}
                y={ty}
                textAnchor="middle"
                dominantBaseline="central"
                fill={isSun ? '#f8e6b0' : '#c2b391'}
                fontSize={isSun ? '16' : '14'}
                fontWeight={isSun ? '700' : '500'}
              >
                {sign.symbol}
              </text>
            </g>
          );
        })}

        {/* Plot Planets (radial anti-overlap jitter if close) */}
        {astrology.planets.map((p, idx) => {
          const rad = lonToAngleRad(p.longitude);
          // Slight alternating radius offset to prevent symbol collision
          const rOffset = (idx % 3) * 12 - 8;
          const r = planetR + rOffset;
          const px = cx + r * Math.cos(rad);
          const py = cy + r * Math.sin(rad);
          const ax = cx + aspectR * Math.cos(rad);
          const ay = cy + aspectR * Math.sin(rad);
          posMap.set(p.chineseName, { x: ax, y: ay });

          const isMain = p.chineseName === '太阳' || p.chineseName === '月亮';
          return (
            <g key={p.body}>
              <line
                x1={ax}
                y1={ay}
                x2={px}
                y2={py}
                stroke="#d4af37"
                strokeOpacity="0.18"
                strokeWidth="0.7"
              />
              <circle
                cx={px}
                cy={py}
                r={isMain ? 11 : 9}
                fill="#14131c"
                stroke={isMain ? '#f2d98d' : '#d4af37'}
                strokeOpacity={isMain ? '0.9' : '0.45'}
                strokeWidth={isMain ? '1.3' : '0.9'}
              />
              <text
                x={px}
                y={py}
                textAnchor="middle"
                dominantBaseline="central"
                fill={isMain ? '#f8e6b0' : '#d9cfb9'}
                fontSize={isMain ? '12' : '10.5'}
              >
                {p.symbol}
              </text>
            </g>
          );
        })}

        {/* Aspect Chords */}
        {astrology.aspects.map((asp, i) => {
          const a = posMap.get(asp.planetA);
          const b = posMap.get(asp.planetB);
          if (!a || !b) return null;
          const color =
            asp.harmony === '和谐'
              ? '#318d76'
              : asp.harmony === '张力'
                ? '#c94d42'
                : '#d4af37';
          return (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={color}
              strokeOpacity="0.55"
              strokeWidth="1"
              strokeDasharray={asp.harmony === '张力' ? '3 2' : undefined}
            />
          );
        })}

        <circle cx={cx} cy={cy} r="4" fill="#d4af37" fillOpacity="0.7" />
      </svg>
      <p className="text-[11px] text-[#8d8371] mt-1">
        {astrology.isQuickZodiacOnly
          ? '实时当前天象十二宫星盘（填入出生时间与地点可解锁本命宫位与上升）'
          : 'astronomy-engine 实算本命行星落座与相位图（绿线和谐 / 红线张力）'}
      </p>
    </div>
  );
};
