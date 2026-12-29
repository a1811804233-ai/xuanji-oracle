import React, { useMemo, useState } from 'react';
import { Calendar, Compass, MapPin, Minus, Plus, Sparkles, Star, User } from 'lucide-react';
import { LunarMonth, LunarYear, SolarMonth } from 'tyme4ts';
import { CITIES } from '../data/cities';
import { ZODIAC_SIGNS } from '../data/zodiacSigns';
import type { OracleInput, OracleMode } from '../types/oracle';

interface Props {
  input: OracleInput;
  onChange: (next: OracleInput) => void;
  onSubmit: (overrideInput?: OracleInput) => void;
}

const PRESETS: Array<{ label: string; desc: string; patch: Partial<OracleInput> }> = [
  {
    label: '例盘一 · 1996 丙子男（东西合参）',
    desc: '北京 · 公历 1996-08-18 14:30',
    patch: {
      name: '青冥居士',
      mode: 'combined',
      calendarType: 'solar',
      year: 1996,
      month: 8,
      day: 18,
      hour: 14,
      minute: 30,
      isLeapMonth: false,
      gender: 'male',
      cityName: '北京',
      longitude: 116.4074,
      latitude: 39.9042,
      timezoneOffsetHours: 8,
      useTrueSolarTime: true,
      knowExactBirthTime: true,
      quickZodiacId: undefined,
    },
  },
  {
    label: '例盘二 · 1999 己卯女（八字 + 星盘）',
    desc: '上海 · 公历 1999-11-08 21:15',
    patch: {
      name: '清晏',
      mode: 'combined',
      calendarType: 'solar',
      year: 1999,
      month: 11,
      day: 8,
      hour: 21,
      minute: 15,
      isLeapMonth: false,
      gender: 'female',
      cityName: '上海',
      longitude: 121.4737,
      latitude: 31.2304,
      timezoneOffsetHours: 8,
      useTrueSolarTime: true,
      knowExactBirthTime: true,
      quickZodiacId: undefined,
    },
  },
  {
    label: '例盘三 · 天蝎座近期天象速测',
    desc: '免填生辰 · 直接看天象运势',
    patch: {
      name: '天蝎缘主',
      mode: 'astrology',
      quickZodiacId: 'scorpio',
    },
  },
];

const HOURS = Array.from({ length: 24 }, (_, i) => {
  const branches = ['子', '丑', '丑', '寅', '寅', '卯', '卯', '辰', '辰', '巳', '巳', '午', '午', '未', '未', '申', '申', '酉', '酉', '戌', '戌', '亥', '亥', '子'];
  const tag = i === 0 ? '早子时' : i === 23 ? '晚子时' : `${branches[i]}时`;
  return { value: i, label: `${String(i).padStart(2, '0')}:00（${tag}）` };
});

export const InputAltar: React.FC<Props> = ({ input, onChange, onSubmit }) => {
  const [editingYear, setEditingYear] = useState<string | null>(null);
  const isQuickZodiac = input.mode === 'astrology' && Boolean(input.quickZodiacId);

  const getMaxDays = (
    year: number,
    month: number,
    calendarType: OracleInput['calendarType'],
    isLeapMonth?: boolean,
  ): number => {
    const safeYear = Math.max(1900, Math.min(2050, year));
    const safeMonth = Math.max(1, Math.min(12, month));
    try {
      if (calendarType === 'lunar') {
        let targetMonth = safeMonth;
        if (isLeapMonth && LunarYear.fromYear(safeYear).getLeapMonth() === safeMonth) {
          targetMonth = -safeMonth;
        }
        return LunarMonth.fromYm(safeYear, targetMonth).getDayCount();
      }
      return SolarMonth.fromYm(safeYear, safeMonth).getDayCount();
    } catch {
      return 30;
    }
  };

  const maxDays = useMemo(
    () => getMaxDays(input.year, input.month, input.calendarType, input.isLeapMonth),
    [input.year, input.month, input.calendarType, input.isLeapMonth],
  );

  const commitYearValue = (rawStr: string): OracleInput => {
    const parsed = Number(rawStr);
    const nextYear =
      rawStr.trim() !== '' && Number.isFinite(parsed)
        ? Math.max(1900, Math.min(2050, Math.round(parsed)))
        : input.year;
    const nextMaxDay = getMaxDays(nextYear, input.month, input.calendarType, input.isLeapMonth);
    const nextInput: OracleInput = {
      ...input,
      year: nextYear,
      day: Math.min(input.day, nextMaxDay),
    };
    onChange(nextInput);
    return nextInput;
  };

  const stepYear = (delta: number) => {
    setEditingYear(null);
    const baseYear = editingYear !== null && Number(editingYear) > 0 ? Number(editingYear) : input.year;
    const nextYear = Math.max(1900, Math.min(2050, baseYear + delta));
    const nextMaxDay = getMaxDays(nextYear, input.month, input.calendarType, input.isLeapMonth);
    onChange({
      ...input,
      year: nextYear,
      day: Math.min(input.day, nextMaxDay),
    });
  };

  const handleModeChange = (mode: OracleMode) => {
    if (mode === 'astrology') {
      onChange({
        ...input,
        mode,
        quickZodiacId: input.quickZodiacId ?? 'scorpio',
      });
    } else {
      onChange({
        ...input,
        mode,
        quickZodiacId: undefined,
      });
    }
  };

  const handleCitySelect = (cityName: string) => {
    const city = CITIES.find((c) => c.name === cityName);
    if (!city) return;
    onChange({
      ...input,
      cityName: city.name,
      longitude: city.longitude,
      latitude: city.latitude,
      timezoneOffsetHours: city.timezoneOffsetHours,
    });
  };

  return (
    <section className="relative max-w-4xl mx-auto px-3 sm:px-4 pt-3 sm:pt-6 pb-28 sm:pb-16">
      {/* Hero Title */}
      <div className="text-center space-y-2.5 sm:space-y-4 mb-5 sm:mb-9">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 text-[11px] sm:text-xs text-[#f2d98d]">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>真太阳时排盘 · 紫微参断 · 实时星历 · 人生 K 线</span>
        </div>
        <h1 className="text-2xl sm:text-5xl font-seal font-bold tracking-wide gold-text-gradient leading-tight">
          玄机阁 · 命理与星盘全书
        </h1>
        <p className="max-w-2xl mx-auto text-xs sm:text-base text-[#b8ae99] leading-relaxed px-1">
          输入生辰或选定星座，一键生成<span className="text-[#efe6d5]">近况运势</span>、
          <span className="text-[#efe6d5]">85 年人生 K 线</span>与<span className="text-[#efe6d5]">事业财富感情婚姻</span>全书。
        </p>
      </div>

      {/* Main Card */}
      <div className="gold-border-card-strong rounded-2xl p-4 sm:p-8 space-y-5 sm:space-y-6">
        {/* Mode Switcher: App segmented strip on mobile, cards on desktop */}
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 rounded-xl bg-black/45 p-1 sm:bg-transparent sm:p-0 border border-[#d4af37]/18 sm:border-0">
            {(
              [
                { id: 'combined', title: '东西合参', badge: '推荐', desc: '八字 + 紫微 + 本命星盘三盘同断' },
                { id: 'bazi', title: '八字命理', badge: '', desc: '四柱十神 · 真太阳时 · 大运 K 线' },
                { id: 'astrology', title: '星座星盘', badge: '', desc: '一键选星座快测 / 生辰三巨头深排' },
              ] as const
            ).map((item) => {
              const active = input.mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModeChange(item.id)}
                  className={`rounded-lg sm:rounded-xl py-2.5 px-2 sm:p-3.5 sm:border text-center sm:text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#d4af37]/20 sm:bg-[#d4af37]/14 text-[#f8e6b0] sm:border-[#d4af37] shadow-[0_0_20px_-8px_rgba(212,175,55,0.45)]'
                      : 'text-[#a59b88] sm:border-[#d4af37]/20 sm:bg-white/[0.02] hover:text-[#efe6d5] sm:hover:border-[#d4af37]/45'
                  }`}
                >
                  <div className="flex items-center justify-center sm:justify-between gap-1">
                    <span className={`font-seal font-semibold text-xs sm:text-sm ${active ? 'text-[#f8e6b0]' : 'text-[#ddd3c0]'}`}>
                      {item.title}
                    </span>
                    {item.badge && (
                      <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded bg-[#d4af37]/20 text-[#f2d98d]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="hidden sm:block text-xs text-[#9c927d] mt-1">{item.desc}</p>
                </button>
              );
            })}
          </div>
          <p className="sm:hidden text-[11px] text-[#9c927d] text-center">
            {input.mode === 'combined'
              ? '东西合参：八字 + 紫微 + 本命星盘三盘同断（推荐）'
              : input.mode === 'bazi'
                ? '东方八字：四柱十神 · 真太阳时 · 大运人生 K 线'
                : '西方占星：一键选星座快测，或填生辰算月亮/上升'}
          </p>
        </div>

        {/* Astrology Sub-toggle: Quick Zodiac vs Full Birth Ephemeris */}
        {input.mode === 'astrology' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d4af37]/20 bg-black/30 px-4 py-3">
            <div className="text-xs text-[#cfc5b2]">
              {isQuickZodiac
                ? '当前为【星座速测通道】：直接点击下方星座即可看近期天象与全维解析。'
                : '当前为【精密本命星盘】：将依据出生日期、时刻与经纬度实算太阳、月亮与上升星座。'}
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...input,
                  quickZodiacId: isQuickZodiac ? undefined : 'scorpio',
                })
              }
              className="text-xs px-3 py-1.5 rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/12 text-[#f2d98d] hover:bg-[#d4af37]/22 transition cursor-pointer"
            >
              {isQuickZodiac ? '改用生辰精准计算月亮/上升' : '切换为直接选星座速测'}
            </button>
          </div>
        )}

        {/* Quick Zodiac Selector */}
        {isQuickZodiac ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-2.5">
              {ZODIAC_SIGNS.map((sign) => {
                const selected = input.quickZodiacId === sign.id;
                return (
                  <button
                    key={sign.id}
                    type="button"
                    onClick={() => onChange({ ...input, quickZodiacId: sign.id })}
                    className={`rounded-xl p-2.5 sm:p-3 border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#d4af37] bg-[#d4af37]/16 shadow-[0_0_20px_-6px_rgba(212,175,55,0.45)]'
                        : 'border-[#d4af37]/18 bg-white/[0.02] hover:border-[#d4af37]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg sm:text-xl text-[#f2d98d]">{sign.symbol}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[#a99e8a]">
                        {sign.element}
                      </span>
                    </div>
                    <div className="font-seal font-semibold text-xs sm:text-sm text-[#efe6d5] mt-1">{sign.name}</div>
                    <div className="text-[10px] sm:text-[11px] text-[#8d8371]">{sign.dateRange}</div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Birth Data Form */
          <div className="space-y-4 sm:space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 sm:gap-4">
              {/* Name */}
              <div className="sm:col-span-5 space-y-1.5">
                <label className="text-xs text-[#b5aa95] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#d4af37]" /> 缘主称呼（选填）
                </label>
                <input
                  type="text"
                  value={input.name}
                  onChange={(e) => onChange({ ...input, name: e.target.value })}
                  placeholder="例如：玄机缘主 / 自己名字"
                  className="w-full min-h-[44px] rounded-xl bg-black/45 border border-[#d4af37]/25 px-3.5 py-2.5 text-base sm:text-sm text-[#efe6d5] placeholder:text-[#6e6657] focus:outline-none focus:border-[#d4af37]"
                />
              </div>

              {/* Gender + Calendar 2-up on mobile */}
              <div className="grid grid-cols-2 sm:contents gap-2.5">
                {/* Gender */}
                <div className="sm:col-span-4 space-y-1.5">
                  <label className="text-xs text-[#b5aa95] block">性别</label>
                  <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                    {(
                      [
                        { id: 'male', label: '男' },
                        { id: 'female', label: '女' },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onChange({ ...input, gender: g.id })}
                        className={`min-h-[44px] py-2 rounded-xl border text-sm transition cursor-pointer ${
                          input.gender === g.id
                            ? 'border-[#d4af37] bg-[#d4af37]/18 text-[#f8e6b0] font-medium'
                            : 'border-[#d4af37]/20 bg-black/35 text-[#9c927d] hover:text-[#efe6d5]'
                        }`}
                      >
                        <span className="hidden sm:inline">{g.id === 'male' ? '乾造 · 男' : '坤造 · 女'}</span>
                        <span className="sm:hidden">{g.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Calendar Type */}
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="text-xs text-[#b5aa95] flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#d4af37]" /> 历法
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                    {(
                      [
                        { id: 'solar', label: '公历' },
                        { id: 'lunar', label: '农历' },
                      ] as const
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          const nextMaxDay = getMaxDays(input.year, input.month, c.id, input.isLeapMonth);
                          onChange({
                            ...input,
                            calendarType: c.id,
                            day: Math.min(input.day, nextMaxDay),
                          });
                        }}
                        className={`min-h-[44px] py-2 rounded-xl border text-sm transition cursor-pointer ${
                          input.calendarType === c.id
                            ? 'border-[#d4af37] bg-[#d4af37]/18 text-[#f8e6b0] font-medium'
                            : 'border-[#d4af37]/20 bg-black/35 text-[#9c927d] hover:text-[#efe6d5]'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Date & Time Row */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
              <div className="space-y-1.5 col-span-2 sm:col-span-1">
                <label className="text-xs text-[#b5aa95] block">出生年份</label>
                <div className="flex items-center min-h-[44px] rounded-xl bg-black/45 border border-[#d4af37]/25 focus-within:border-[#d4af37] overflow-hidden">
                  <button
                    type="button"
                    aria-label="减少一年"
                    onClick={() => stepYear(-1)}
                    className="px-3.5 sm:px-2.5 py-2.5 text-[#a99e8a] hover:text-[#f2d98d] hover:bg-white/[0.04] transition cursor-pointer shrink-0"
                  >
                    <Minus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    aria-label="出生年份"
                    value={editingYear !== null ? editingYear : String(input.year)}
                    onFocus={(e) => {
                      setEditingYear(String(input.year));
                      e.currentTarget.select();
                    }}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setEditingYear(digits);
                      if (digits.length === 4) {
                        const val = Number(digits);
                        if (val >= 1900 && val <= 2050) {
                          const nextMaxDay = getMaxDays(val, input.month, input.calendarType, input.isLeapMonth);
                          onChange({
                            ...input,
                            year: val,
                            day: Math.min(input.day, nextMaxDay),
                          });
                        }
                      }
                    }}
                    onBlur={() => {
                      if (editingYear !== null) {
                        commitYearValue(editingYear);
                        setEditingYear(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        stepYear(1);
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        stepYear(-1);
                      }
                    }}
                    className="w-full min-w-0 bg-transparent px-1 py-2 text-center text-base sm:text-sm text-[#efe6d5] tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="增加一年"
                    onClick={() => stepYear(1)}
                    className="px-3.5 sm:px-2.5 py-2.5 text-[#a99e8a] hover:text-[#f2d98d] hover:bg-white/[0.04] transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#b5aa95] block">月份</label>
                <select
                  value={input.month}
                  onChange={(e) => {
                    const nextMonth = Number(e.target.value);
                    const nextMaxDay = getMaxDays(input.year, nextMonth, input.calendarType, input.isLeapMonth);
                    onChange({
                      ...input,
                      month: nextMonth,
                      day: Math.min(input.day, nextMaxDay),
                    });
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-black/60 border border-[#d4af37]/25 px-3 py-2 text-base sm:text-sm text-[#efe6d5] focus:outline-none focus:border-[#d4af37]"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m} className="bg-[#111118]">
                      {m} 月
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#b5aa95] block">日期</label>
                <select
                  value={Math.min(input.day, maxDays)}
                  onChange={(e) => onChange({ ...input, day: Number(e.target.value) })}
                  className="w-full min-h-[44px] rounded-xl bg-black/60 border border-[#d4af37]/25 px-3 py-2 text-base sm:text-sm text-[#efe6d5] focus:outline-none focus:border-[#d4af37]"
                >
                  {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d} className="bg-[#111118]">
                      {d} 日
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#b5aa95] block">出生时辰</label>
                <select
                  value={input.hour}
                  disabled={!input.knowExactBirthTime}
                  onChange={(e) => onChange({ ...input, hour: Number(e.target.value) })}
                  className="w-full min-h-[44px] rounded-xl bg-black/60 border border-[#d4af37]/25 px-3 py-2 text-base sm:text-sm text-[#efe6d5] disabled:opacity-45 focus:outline-none focus:border-[#d4af37]"
                >
                  {HOURS.map((h) => (
                    <option key={h.value} value={h.value} className="bg-[#111118]">
                      {h.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#b5aa95] block">分钟</label>
                <select
                  value={input.minute}
                  disabled={!input.knowExactBirthTime}
                  onChange={(e) => onChange({ ...input, minute: Number(e.target.value) })}
                  className="w-full min-h-[44px] rounded-xl bg-black/60 border border-[#d4af37]/25 px-3 py-2 text-base sm:text-sm text-[#efe6d5] disabled:opacity-45 focus:outline-none focus:border-[#d4af37]"
                >
                  {[0, 10, 15, 20, 30, 40, 45, 50].map((min) => (
                    <option key={min} value={min} className="bg-[#111118]">
                      {String(min).padStart(2, '0')} 分
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* City & True Solar Time Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 sm:gap-4 items-end">
              <div className="sm:col-span-5 space-y-1.5">
                <label className="text-xs text-[#b5aa95] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#d4af37]" /> 出生城市（真太阳时 & 上升星座）
                </label>
                <select
                  value={input.cityName}
                  onChange={(e) => handleCitySelect(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-black/60 border border-[#d4af37]/25 px-3.5 py-2 text-base sm:text-sm text-[#efe6d5] focus:outline-none focus:border-[#d4af37]"
                >
                  {CITIES.map((city) => (
                    <option key={city.name} value={city.name} className="bg-[#111118]">
                      {city.name}（{city.province} · {city.longitude.toFixed(1)}°E）
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-7 flex flex-wrap items-center gap-4 pb-1.5">
                <label className="inline-flex items-center gap-2 text-xs text-[#d6cbb7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.useTrueSolarTime}
                    onChange={(e) => onChange({ ...input, useTrueSolarTime: e.target.checked })}
                    className="accent-[#d4af37] rounded"
                  />
                  启用经度与均时差「真太阳时」校正
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-[#d6cbb7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!input.knowExactBirthTime}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        knowExactBirthTime: !e.target.checked,
                        hour: e.target.checked ? 12 : input.hour,
                        minute: e.target.checked ? 0 : input.minute,
                      })
                    }
                    className="accent-[#d4af37] rounded"
                  />
                  不知具体时辰（按午时参考排盘）
                </label>

                {input.calendarType === 'lunar' && (
                  <label className="inline-flex items-center gap-2 text-xs text-[#f2d98d] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(input.isLeapMonth)}
                      onChange={(e) => onChange({ ...input, isLeapMonth: e.target.checked })}
                      className="accent-[#d4af37] rounded"
                    />
                    闰月
                  </label>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Submit CTA (sticky bottom bar on mobile, inline on desktop) */}
        <div className="sm:pt-2 sm:border-t sm:border-[#d4af37]/15 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-[#9c927d] flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#d4af37] shrink-0" />
            <span>排盘核心完全在本地由开源历法与天文库实时算成，零幻觉且保护隐私</span>
          </div>
          <div className="fixed bottom-0 inset-x-0 z-20 bg-[#09090e]/95 backdrop-blur-md border-t border-[#d4af37]/25 px-4 py-3 pb-safe sm:static sm:bg-transparent sm:backdrop-blur-none sm:border-0 sm:p-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                if (editingYear !== null) {
                  const updated = commitYearValue(editingYear);
                  setEditingYear(null);
                  onSubmit(updated);
                } else {
                  onSubmit();
                }
              }}
              className="w-full sm:w-auto min-h-[46px] px-8 py-3 rounded-xl bg-gradient-to-r from-[#d4af37] via-[#e4c465] to-[#c4962c] text-[#110e08] font-seal font-bold text-base tracking-wider shadow-[0_10px_30px_-8px_rgba(212,175,55,0.55)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Star className="w-4 h-4 fill-current" />
              <span>立起命盘 · 推演全书</span>
            </button>
          </div>
        </div>
      </div>

      {/* Presets */}
      <div className="mt-6 space-y-2.5">
        <div className="text-xs text-[#8d8371] text-center">想先一秒看效果？点下方示例命造直接体验：</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setEditingYear(null);
                const next = { ...input, ...preset.patch };
                onChange(next);
                onSubmit(next);
              }}
              className="text-left rounded-xl border border-[#d4af37]/18 bg-white/[0.02] hover:border-[#d4af37]/45 hover:bg-[#d4af37]/8 p-3 transition cursor-pointer"
            >
              <div className="text-xs font-medium text-[#f2d98d]">{preset.label}</div>
              <div className="text-[11px] text-[#8d8371] mt-0.5">{preset.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
