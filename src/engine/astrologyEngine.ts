import { Body, Ecliptic, EclipticGeoMoon, GeoVector, SiderealTime } from 'astronomy-engine';
import { ZODIAC_BY_ID, getZodiacByLongitude, getZodiacBySolarMonthDay } from '../data/zodiacSigns';
import type {
  AspectInfo,
  AstrologyChartData,
  OracleInput,
  PlanetPlacement,
  ZodiacSignInfo,
} from '../types/oracle';
import { resolveSolarTime } from './baziEngine';

interface BodyMeta {
  body: Body;
  chineseName: string;
  symbol: string;
}

const PLANETS_META: BodyMeta[] = [
  { body: Body.Sun, chineseName: '太阳', symbol: '☉' },
  { body: Body.Moon, chineseName: '月亮', symbol: '☽' },
  { body: Body.Mercury, chineseName: '水星', symbol: '☿' },
  { body: Body.Venus, chineseName: '金星', symbol: '♀' },
  { body: Body.Mars, chineseName: '火星', symbol: '♂' },
  { body: Body.Jupiter, chineseName: '木星', symbol: '♃' },
  { body: Body.Saturn, chineseName: '土星', symbol: '♄' },
  { body: Body.Uranus, chineseName: '天王星', symbol: '♅' },
  { body: Body.Neptune, chineseName: '海王星', symbol: '♆' },
  { body: Body.Pluto, chineseName: '冥王星', symbol: '♇' },
];

const ASPECT_RULES: Array<{
  angle: number;
  maxOrb: number;
  type: AspectInfo['type'];
  harmony: AspectInfo['harmony'];
}> = [
  { angle: 0, maxOrb: 7, type: '合相', harmony: '聚焦' },
  { angle: 60, maxOrb: 5, type: '六合', harmony: '和谐' },
  { angle: 90, maxOrb: 6, type: '刑相', harmony: '张力' },
  { angle: 120, maxOrb: 6, type: '拱相', harmony: '和谐' },
  { angle: 180, maxOrb: 7, type: '冲相', harmony: '张力' },
];

function getGeocentricLongitude(body: Body, date: Date): number {
  if (body === Body.Moon) {
    return ((EclipticGeoMoon(date).lon % 360) + 360) % 360;
  }
  const vec = GeoVector(body, date, true);
  return ((Ecliptic(vec).elon % 360) + 360) % 360;
}

/** Calculate Ascendant & Midheaven ecliptic longitudes in degrees. */
function computeAngles(
  date: Date,
  latitudeDeg: number,
  longitudeDeg: number,
): { ascendant: number; midheaven: number } {
  const gstHours = SiderealTime(date);
  const ramcDeg = ((gstHours * 15 + longitudeDeg) % 360 + 360) % 360;
  const ramc = (ramcDeg * Math.PI) / 180;
  const lat = (latitudeDeg * Math.PI) / 180;
  // Mean obliquity of the ecliptic around J2000
  const eps = (23.4392911 * Math.PI) / 180;

  const ascY = Math.cos(ramc);
  const ascX = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat) * Math.sin(eps));
  let asc = (Math.atan2(ascY, ascX) * 180) / Math.PI;
  asc = ((asc % 360) + 360) % 360;

  const mcY = Math.sin(ramc);
  const mcX = Math.cos(ramc) * Math.cos(eps);
  let mc = (Math.atan2(mcY, mcX) * 180) / Math.PI;
  mc = ((mc % 360) + 360) % 360;

  return { ascendant: asc, midheaven: mc };
}

function formatDeg(degInSign: number): string {
  const d = Math.floor(degInSign);
  const m = Math.floor((degInSign - d) * 60);
  return `${d}°${String(m).padStart(2, '0')}′`;
}

function buildUtcDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timezoneOffsetHours: number,
): Date {
  const utcMs =
    Date.UTC(year, month - 1, day, hour, minute, 0) - timezoneOffsetHours * 3600 * 1000;
  return new Date(utcMs);
}

function computeSkyHighlights(
  sunSign: ZodiacSignInfo,
  moonSign: ZodiacSignInfo,
  risingSign: ZodiacSignInfo | null,
): AstrologyChartData['currentSkyHighlights'] {
  const now = new Date();
  const tSun = getZodiacByLongitude(getGeocentricLongitude(Body.Sun, now)).sign;
  const tMoon = getZodiacByLongitude(getGeocentricLongitude(Body.Moon, now)).sign;
  const tJupiter = getZodiacByLongitude(getGeocentricLongitude(Body.Jupiter, now)).sign;
  const tSaturn = getZodiacByLongitude(getGeocentricLongitude(Body.Saturn, now)).sign;

  const triggers: string[] = [];
  if (tSun.element === sunSign.element) {
    triggers.push(`行运太阳位于${tSun.name}，与你的太阳${sunSign.name}构成同象共振，精力回升、行动力增强`);
  } else {
    triggers.push(`当前太阳行经${tSun.name}，带来${tSun.element}象议题，提醒你在「${tSun.keywords[0]}」中寻找平衡`);
  }

  triggers.push(
    `实时月相行经${tMoon.name}，牵动近期情绪与灵感敏锐度；木星落${tJupiter.name}放大扩张机遇，土星落${tSaturn.name}要求脚踏实地。`,
  );

  if (risingSign) {
    triggers.push(`上升${risingSign.name}近期宜顺应第一印象与社交磁场的变化，把握合作窗口。`);
  } else if (moonSign.id !== sunSign.id) {
    triggers.push(`月亮${moonSign.name}提示你在外在忙碌之余，也要照顾深层安全感。`);
  }

  return {
    dateStr: `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`,
    transitSunSign: tSun.name,
    transitMoonSign: tMoon.name,
    transitJupiterSign: tJupiter.name,
    transitSaturnSign: tSaturn.name,
    activeTriggers: triggers,
  };
}

export function calculateAstrologyChart(input: OracleInput): AstrologyChartData {
  // Quick zodiac mode: user selected a zodiac directly without birth chart details
  if (input.mode === 'astrology' && input.quickZodiacId) {
    const sign = ZODIAC_BY_ID[input.quickZodiacId] ?? ZODIAC_BY_ID.aries;
    const now = new Date();
    const planets: PlanetPlacement[] = PLANETS_META.map((meta) => {
      const lon = getGeocentricLongitude(meta.body, now);
      const { sign: pSign, degreeInSign } = getZodiacByLongitude(lon);
      return {
        body: meta.body,
        chineseName: meta.chineseName,
        symbol: meta.symbol,
        longitude: lon,
        signId: pSign.id,
        signName: pSign.name,
        signSymbol: pSign.symbol,
        degreeInSign,
        formattedDegree: formatDeg(degreeInSign),
        house: null,
        element: pSign.element,
      };
    });

    const elementBalance: Record<'火' | '土' | '风' | '水', number> = {
      火: sign.element === '火' ? 4 : 2,
      土: sign.element === '土' ? 4 : 2,
      风: sign.element === '风' ? 4 : 2,
      水: sign.element === '水' ? 4 : 2,
    };
    const modalityBalance: Record<'开创' | '固定' | '变动', number> = {
      开创: sign.modality === '开创' ? 5 : 2,
      固定: sign.modality === '固定' ? 5 : 2,
      变动: sign.modality === '变动' ? 5 : 2,
    };

    return {
      isQuickZodiacOnly: true,
      sunSign: sign,
      moonSign: sign,
      risingSign: null,
      midheavenSign: null,
      planets,
      aspects: [],
      elementBalance,
      modalityBalance,
      currentSkyHighlights: computeSkyHighlights(sign, sign, null),
    };
  }

  // Full birth ephemeris calculation (using clock solar time + city timezone)
  const { clockSolarTime } = resolveSolarTime(input);
  const birthUtcDate = buildUtcDate(
    clockSolarTime.getYear(),
    clockSolarTime.getMonth(),
    clockSolarTime.getDay(),
    clockSolarTime.getHour(),
    clockSolarTime.getMinute(),
    input.timezoneOffsetHours,
  );

  let risingSign: ZodiacSignInfo | null = null;
  let midheavenSign: ZodiacSignInfo | null = null;
  let ascSignIndex: number | null = null;

  if (input.knowExactBirthTime) {
    const { ascendant, midheaven } = computeAngles(birthUtcDate, input.latitude, input.longitude);
    const ascInfo = getZodiacByLongitude(ascendant);
    const mcInfo = getZodiacByLongitude(midheaven);
    risingSign = ascInfo.sign;
    midheavenSign = mcInfo.sign;
    ascSignIndex = Math.floor(((ascendant % 360) + 360) % 360 / 30);
  }

  const elementBalance: Record<'火' | '土' | '风' | '水', number> = { 火: 0, 土: 0, 风: 0, 水: 0 };
  const modalityBalance: Record<'开创' | '固定' | '变动', number> = { 开创: 0, 固定: 0, 变动: 0 };

  const planets: PlanetPlacement[] = PLANETS_META.map((meta) => {
    const lon = getGeocentricLongitude(meta.body, birthUtcDate);
    const { sign, degreeInSign } = getZodiacByLongitude(lon);
    const planetSignIndex = Math.floor(((lon % 360) + 360) % 360 / 30);
    // Whole sign houses relative to Ascendant sign
    const house =
      ascSignIndex !== null ? ((planetSignIndex - ascSignIndex + 12) % 12) + 1 : null;

    elementBalance[sign.element] += meta.body === Body.Sun || meta.body === Body.Moon ? 2 : 1;
    modalityBalance[sign.modality] += meta.body === Body.Sun || meta.body === Body.Moon ? 2 : 1;

    return {
      body: meta.body,
      chineseName: meta.chineseName,
      symbol: meta.symbol,
      longitude: lon,
      signId: sign.id,
      signName: sign.name,
      signSymbol: sign.symbol,
      degreeInSign,
      formattedDegree: formatDeg(degreeInSign),
      house,
      element: sign.element,
    };
  });

  const sunPlacement = planets[0];
  const moonPlacement = planets[1];
  const sunSign =
    ZODIAC_BY_ID[sunPlacement.signId] ??
    getZodiacBySolarMonthDay(clockSolarTime.getMonth(), clockSolarTime.getDay());
  const moonSign = ZODIAC_BY_ID[moonPlacement.signId] ?? sunSign;

  // Aspects among major natal planets (Sun..Saturn + Pluto)
  const aspects: AspectInfo[] = [];
  const majorIndices = [0, 1, 2, 3, 4, 5, 6, 9];
  for (let i = 0; i < majorIndices.length; i++) {
    for (let j = i + 1; j < majorIndices.length; j++) {
      const pA = planets[majorIndices[i]];
      const pB = planets[majorIndices[j]];
      let diff = Math.abs(pA.longitude - pB.longitude);
      if (diff > 180) diff = 360 - diff;

      for (const rule of ASPECT_RULES) {
        const orb = Math.abs(diff - rule.angle);
        if (orb <= rule.maxOrb) {
          aspects.push({
            planetA: pA.chineseName,
            planetB: pB.chineseName,
            type: rule.type,
            angle: rule.angle,
            orb: Math.round(orb * 10) / 10,
            harmony: rule.harmony,
            meaning: `${pA.chineseName}${rule.type}${pB.chineseName}（容许度 ${orb.toFixed(1)}°）：${
              rule.harmony === '和谐'
                ? '能量顺畅贯通，天赋易得发挥'
                : rule.harmony === '聚焦'
                  ? '两股能量高度融合放大，特征极鲜明'
                  : '内在存在拉扯与驱动力，磨砺后易成突破口'
            }`,
          });
          break;
        }
      }
    }
  }

  return {
    isQuickZodiacOnly: false,
    sunSign,
    moonSign,
    risingSign,
    midheavenSign,
    planets,
    aspects: aspects.slice(0, 8),
    elementBalance,
    modalityBalance,
    currentSkyHighlights: computeSkyHighlights(sunSign, moonSign, risingSign),
  };
}
