import React from 'react';

const TRIGRAMS = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

export const BaguaCompassBg: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 600 600" className="w-full h-full opacity-25">
        <defs>
          <radialGradient id="compassGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#d4af37" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#d4af37" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#d4af37" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="300" cy="300" r="285" fill="url(#compassGlow)" />

        {/* Outer rotating ring */}
        <g className="origin-center animate-spin-slow" style={{ transformOrigin: '300px 300px' }}>
          <circle cx="300" cy="300" r="275" fill="none" stroke="#d4af37" strokeOpacity="0.28" strokeWidth="1" />
          <circle cx="300" cy="300" r="245" fill="none" stroke="#d4af37" strokeOpacity="0.18" strokeWidth="0.8" strokeDasharray="4 6" />
          {Array.from({ length: 24 }).map((_, i) => {
            const angle = (i * 15 * Math.PI) / 180;
            const x1 = 300 + 245 * Math.cos(angle);
            const y1 = 300 + 245 * Math.sin(angle);
            const x2 = 300 + 275 * Math.cos(angle);
            const y2 = 300 + 275 * Math.sin(angle);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#d4af37"
                strokeOpacity={i % 2 === 0 ? '0.35' : '0.16'}
                strokeWidth={i % 2 === 0 ? '1' : '0.7'}
              />
            );
          })}
          {BRANCHES.map((b, i) => {
            const deg = i * 30 - 90;
            const rad = (deg * Math.PI) / 180;
            const x = 300 + 260 * Math.cos(rad);
            const y = 300 + 260 * Math.sin(rad);
            return (
              <text
                key={b}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#d4af37"
                fillOpacity="0.45"
                fontSize="12"
                fontFamily="Noto Serif SC, serif"
              >
                {b}
              </text>
            );
          })}
        </g>

        {/* Middle Bagua ring */}
        <g className="origin-center animate-spin-slow-reverse" style={{ transformOrigin: '300px 300px' }}>
          <circle cx="300" cy="300" r="205" fill="none" stroke="#d4af37" strokeOpacity="0.25" strokeWidth="1" />
          <circle cx="300" cy="300" r="165" fill="none" stroke="#d4af37" strokeOpacity="0.18" strokeWidth="0.8" />
          {TRIGRAMS.map((t, i) => {
            const deg = i * 45 - 90;
            const rad = (deg * Math.PI) / 180;
            const x = 300 + 185 * Math.cos(rad);
            const y = 300 + 185 * Math.sin(rad);
            return (
              <text
                key={t}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#f2d98d"
                fillOpacity="0.52"
                fontSize="20"
                transform={`rotate(${deg + 90}, ${x}, ${y})`}
              >
                {t}
              </text>
            );
          })}
        </g>

        {/* Inner Taiji geometry */}
        <circle cx="300" cy="300" r="110" fill="none" stroke="#d4af37" strokeOpacity="0.24" strokeWidth="1" />
        <circle cx="300" cy="300" r="56" fill="none" stroke="#b83b33" strokeOpacity="0.28" strokeWidth="1" />
        <path
          d="M 300 244 A 28 28 0 0 1 300 300 A 28 28 0 0 0 300 356 A 56 56 0 0 1 300 244 Z"
          fill="#d4af37"
          fillOpacity="0.12"
        />
        <circle cx="300" cy="272" r="5" fill="#d4af37" fillOpacity="0.28" />
        <circle cx="300" cy="328" r="5" fill="#08080c" stroke="#d4af37" strokeOpacity="0.35" strokeWidth="1" />
      </svg>
    </div>
  );
};
