import {
  ChildLimit,
  Gender,
  HideHeavenStemType,
  LunarHour,
  LunarMonth,
  LunarYear,
  SixtyCycle,
  SixtyCycleYear,
  SolarDay,
  SolarMonth,
  SolarTime,
  YinYang,
} from 'tyme4ts';
import { astro as iztroAstro } from 'iztro';
import type {
  BaziChartData,
  DaYunCycle,
  ElementStat,
  FiveElement,
  LifeKLinePoint,
  OracleInput,
  PillarDetail,
  ZiweiSummary,
} from '../types/oracle';

const ELEMENT_REINFORCE: Record<FiveElement, FiveElement> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
};

const ELEMENT_GENERATED_BY: Record<FiveElement, FiveElement> = {
  木: '水',
  火: '木',
  土: '火',
  金: '土',
  水: '金',
};

const ELEMENT_RESTRAINS: Record<FiveElement, FiveElement> = {
  木: '土',
  火: '金',
  土: '水',
  金: '木',
  水: '火',
};

const ELEMENT_RESTRAINED_BY: Record<FiveElement, FiveElement> = {
  木: '金',
  火: '水',
  土: '木',
  金: '火',
  水: '土',
};

const DAY_MASTER_ARCHETYPES: Record<string, string> = {
  甲: '参天巨木 · 栋梁开创型',
  乙: '蔓草春风 · 韧性灵动型',
  丙: '丽日烈阳 · 光明格局型',
  丁: '星灯炉火 · 洞察匠心型',
  戊: '巍峨厚土 · 沉稳托底型',
  己: '田园润土 · 包容滋养型',
  庚: '斧钺顽金 · 果断破局型',
  辛: '珠玉精金 · 精致通透型',
  壬: '江河奔流 · 智谋远行型',
  癸: '春雨甘露 · 敏锐灵秀型',
};

const STEM_COMBINES: Array<[string, string, string]> = [
  ['甲', '己', '甲己合化土（中正之合，重诺守信）'],
  ['乙', '庚', '乙庚合化金（仁义之合，刚柔并济）'],
  ['丙', '辛', '丙辛合化水（威制之合，智谋敏锐）'],
  ['丁', '壬', '丁壬合化木（淫匿/灵动之合，重情多才）'],
  ['戊', '癸', '戊癸合化火（无情/化火之合，外稳内热）'],
];

const BRANCH_SIX_COMBINES: Record<string, string> = {
  子丑: '子丑六合土（化育稳固，易得长辈或合作之助）',
  丑子: '子丑六合土（化育稳固，易得长辈或合作之助）',
  寅亥: '寅亥六合木（生发有力，贵人暗扶）',
  亥寅: '寅亥六合木（生发有力，贵人暗扶）',
  卯戌: '卯戌六合火（人缘和合，利名声与创作）',
  戌卯: '卯戌六合火（人缘和合，利名声与创作）',
  辰酉: '辰酉六合金（财印相随，利契约与精算）',
  酉辰: '辰酉六合金（财印相随，利契约与精算）',
  巳申: '巳申六合水（变动中生财，敏锐灵活）',
  申巳: '巳申六合水（变动中生财，敏锐灵活）',
  午未: '午未六合火土（温暖向阳，感情与事业凝聚力强）',
  未午: '午未六合火土（温暖向阳，感情与事业凝聚力强）',
};

const BRANCH_CLASHES: Record<string, string> = {
  子午: '子午相冲（水火激荡，主奔波变动或南北移居）',
  午子: '子午相冲（水火激荡，主奔波变动或南北移居）',
  丑未: '丑未相冲（库库相冲，主事业/资产结构调整）',
  未丑: '丑未相冲（库库相冲，主事业/资产结构调整）',
  寅申: '寅申相冲（金木交战，主行动力强、出行/转岗多）',
  申寅: '寅申相冲（金木交战，主行动力强、出行/转岗多）',
  卯酉: '卯酉相冲（门户相冲，主审美敏感与环境更迭）',
  酉卯: '卯酉相冲（门户相冲，主审美敏感与环境更迭）',
  辰戌: '辰戌相冲（天罗地网冲开财官库，主突破成事）',
  戌辰: '辰戌相冲（天罗地网冲开财官库，主突破成事）',
  巳亥: '巳亥相冲（驿马水火冲，主思维敏捷与异地机遇）',
  亥巳: '巳亥相冲（驿马水火冲，主思维敏捷与异地机遇）',
};

const BRANCH_HARMS: Record<string, string> = {
  子未: '子未相害（多主情绪与家人沟通易有小摩擦）',
  未子: '子未相害（多主情绪与家人沟通易有小摩擦）',
  丑午: '丑午相害（防过劳急躁与人际误会）',
  午丑: '丑午相害（防过劳急躁与人际误会）',
  寅巳: '寅巳相害兼刑（防急功近利或细节疏漏）',
  巳寅: '寅巳相害兼刑（防急功近利或细节疏漏）',
  卯辰: '卯辰相害（宜防口舌是非与合作分歧）',
  辰卯: '卯辰相害（宜防口舌是非与合作分歧）',
  申亥: '申亥相害（思维过密易内耗，宜保持松弛）',
  亥申: '申亥相害（思维过密易内耗，宜保持松弛）',
  酉戌: '酉戌相害（细节较真，宜多听伴侣或搭档声音）',
  戌酉: '酉戌相害（细节较真，宜多听伴侣或搭档声音）',
};

// Key ShenSha lookup tables
const TIAN_YI_GUI_REN: Record<string, string[]> = {
  甲: ['丑', '未'],
  戊: ['丑', '未'],
  庚: ['丑', '未'],
  乙: ['子', '申'],
  己: ['子', '申'],
  丙: ['亥', '酉'],
  丁: ['亥', '酉'],
  壬: ['卯', '巳'],
  癸: ['卯', '巳'],
  辛: ['寅', '午'],
};

const WEN_CHANG: Record<string, string> = {
  甲: '巳',
  乙: '午',
  丙: '申',
  戊: '申',
  丁: '酉',
  己: '酉',
  庚: '亥',
  辛: '子',
  壬: '寅',
  癸: '卯',
};

const LU_SHEN: Record<string, string> = {
  甲: '寅',
  乙: '卯',
  丙: '巳',
  戊: '巳',
  丁: '午',
  己: '午',
  庚: '申',
  辛: '酉',
  壬: '亥',
  癸: '子',
};

const YANG_REN: Record<string, string> = {
  甲: '卯',
  丙: '午',
  戊: '午',
  庚: '酉',
  壬: '子',
};

const TAO_HUA_MAP: Record<string, string> = {
  申: '酉', 子: '酉', 辰: '酉',
  寅: '卯', 午: '卯', 戌: '卯',
  巳: '午', 酉: '午', 丑: '午',
  亥: '子', 卯: '子', 未: '子',
};

const YI_MA_MAP: Record<string, string> = {
  申: '寅', 子: '寅', 辰: '寅',
  寅: '申', 午: '申', 戌: '申',
  巳: '亥', 酉: '亥', 丑: '亥',
  亥: '巳', 卯: '巳', 未: '巳',
};

const HUA_GAI_MAP: Record<string, string> = {
  申: '辰', 子: '辰', 辰: '辰',
  寅: '戌', 午: '戌', 戌: '戌',
  巳: '丑', 酉: '丑', 丑: '丑',
  亥: '未', 卯: '未', 未: '未',
};

/** Approximate Equation of Time (in minutes) for True Solar Time correction. */
function equationOfTimeMinutes(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((current - start) / 86400000) + 1;
  const b = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

/** Resolve input Solar or Lunar datetime into SolarTime with optional True Solar Time correction. */
export function resolveSolarTime(input: OracleInput): {
  clockSolarTime: SolarTime;
  effectiveSolarTime: SolarTime;
  deltaMinutes: number;
} {
  const safeYear = Math.max(1900, Math.min(2050, Math.round(input.year || 1995)));
  const safeMonth = Math.max(1, Math.min(12, Math.round(input.month || 1)));

  let clockSolarTime: SolarTime;
  if (input.calendarType === 'lunar') {
    let targetMonth = safeMonth;
    if (input.isLeapMonth) {
      const leapMonth = LunarYear.fromYear(safeYear).getLeapMonth();
      if (leapMonth === safeMonth) {
        targetMonth = -safeMonth;
      }
    }
    const maxLunarDay = LunarMonth.fromYm(safeYear, targetMonth).getDayCount();
    const safeDay = Math.max(1, Math.min(maxLunarDay, Math.round(input.day || 1)));
    const lh = LunarHour.fromYmdHms(
      safeYear,
      targetMonth,
      safeDay,
      input.hour,
      input.minute,
      0,
    );
    clockSolarTime = lh.getSolarTime();
  } else {
    const maxSolarDay = SolarMonth.fromYm(safeYear, safeMonth).getDayCount();
    const safeDay = Math.max(1, Math.min(maxSolarDay, Math.round(input.day || 1)));
    clockSolarTime = SolarTime.fromYmdHms(
      safeYear,
      safeMonth,
      safeDay,
      input.hour,
      input.minute,
      0,
    );
  }

  let deltaMinutes = 0;
  let effectiveSolarTime = clockSolarTime;

  if (input.useTrueSolarTime) {
    const standardMeridian = input.timezoneOffsetHours * 15;
    const longitudeDelta = (input.longitude - standardMeridian) * 4;
    const eot = equationOfTimeMinutes(
      clockSolarTime.getYear(),
      clockSolarTime.getMonth(),
      clockSolarTime.getDay(),
    );
    deltaMinutes = Math.round(longitudeDelta + eot);
    effectiveSolarTime = clockSolarTime.next(deltaMinutes * 60);
  }

  return { clockSolarTime, effectiveSolarTime, deltaMinutes };
}

function toFiveElement(name: string): FiveElement {
  if (name === '木' || name === '火' || name === '土' || name === '金' || name === '水') {
    return name;
  }
  return '土';
}

function buildPillarDetail(
  label: PillarDetail['label'],
  cycle: SixtyCycle,
  dayStem: ReturnType<SixtyCycle['getHeavenStem']>,
  gender: OracleInput['gender'],
): PillarDetail {
  const stem = cycle.getHeavenStem();
  const branch = cycle.getEarthBranch();

  const tenStar =
    label === '日柱'
      ? gender === 'male'
        ? '元男（日主）'
        : '元女（日主）'
      : dayStem.getTenStar(stem).getName();

  const hiddenStems = branch.getHideHeavenStems().map((hs) => {
    const hStem = hs.getHeavenStem();
    const hType = hs.getType();
    const weightLabel: '本气' | '中气' | '余气' =
      hType === HideHeavenStemType.MAIN
        ? '本气'
        : hType === HideHeavenStemType.MIDDLE
          ? '中气'
          : '余气';
    return {
      stem: hStem.getName(),
      element: toFiveElement(hStem.getElement().getName()),
      tenStar: dayStem.getTenStar(hStem).getName(),
      weightLabel,
    };
  });

  return {
    label,
    ganZhi: cycle.getName(),
    heavenStem: stem.getName(),
    earthBranch: branch.getName(),
    stemElement: toFiveElement(stem.getElement().getName()),
    branchElement: toFiveElement(branch.getElement().getName()),
    stemYinYang: stem.getYinYang() === YinYang.YANG ? '阳' : '阴',
    branchYinYang: branch.getYinYang() === YinYang.YANG ? '阳' : '阴',
    tenStar,
    hiddenStems,
    nayin: cycle.getSound().getName(),
    terrain: dayStem.getTerrain(branch).getName(),
    xunKong: cycle.getExtraEarthBranches().map((b) => b.getName()).join(''),
  };
}

function getTenStarRole(dayElement: FiveElement, targetElement: FiveElement): string {
  if (dayElement === targetElement) return '比劫（同我）';
  if (ELEMENT_GENERATED_BY[dayElement] === targetElement) return '印枭（生我）';
  if (ELEMENT_REINFORCE[dayElement] === targetElement) return '食伤（我生）';
  if (ELEMENT_RESTRAINS[dayElement] === targetElement) return '财星（我克）';
  return '官杀（克我）';
}

function getTiaoHouReference(dayStemName: string, monthBranch: string): string {
  const winter = ['亥', '子', '丑'];
  const summer = ['巳', '午', '未'];
  const spring = ['寅', '卯', '辰'];
  const autumn = ['申', '酉', '戌'];

  if (winter.includes(monthBranch)) {
    return `${dayStemName}木/元气生于寒冬（${monthBranch}月），《穷通宝鉴》重在“寒局暖局”，最喜丙丁火调候破冰，辅以木土疏通气机。`;
  }
  if (summer.includes(monthBranch)) {
    return `${dayStemName}日生于炎夏（${monthBranch}月），气燥火旺，调候第一要义在“润泽降燥”，最喜壬癸水引泉济火，辅以湿土/金气蓄水。`;
  }
  if (spring.includes(monthBranch)) {
    return `${dayStemName}日生于春令（${monthBranch}月），木气渐旺、余寒犹存或木盛乘土，宜视火土调和与金气修剪以成栋梁。`;
  }
  if (autumn.includes(monthBranch)) {
    return `${dayStemName}日生于秋令（${monthBranch}月），肃杀金旺、气机收敛，若木弱宜水木滋养、金寒则喜火暖局锤炼成器。`;
  }
  return '四柱气候中和，取用兼顾扶抑与流通。';
}

/** Deterministic scoring helper for Life K-line & DaYun favorability. */
function evaluateCycleScore(
  stemElement: FiveElement,
  branchElement: FiveElement,
  cycleBranch: string,
  favorable: FiveElement[],
  unfavorable: FiveElement[],
  natalBranches: string[],
): { delta: number; notes: string[] } {
  let delta = 0;
  const notes: string[] = [];

  if (favorable.includes(stemElement)) {
    delta += 7;
    notes.push(`天干五行属${stemElement}，正中喜用神`);
  } else if (unfavorable.includes(stemElement)) {
    delta -= 5;
    notes.push(`天干五行属${stemElement}，逢忌神掣肘宜稳健`);
  }

  if (favorable.includes(branchElement)) {
    delta += 9;
    notes.push(`地支根气${branchElement}助旺命局`);
  } else if (unfavorable.includes(branchElement)) {
    delta -= 6;
    notes.push(`地支${branchElement}能量偏重，宜防内耗或波动`);
  }

  // Check interactions with Day Branch (index 2) & Month Branch (index 1)
  const dayBranch = natalBranches[2];
  const monthBranch = natalBranches[1];

  if (BRANCH_SIX_COMBINES[cycleBranch + dayBranch]) {
    delta += 5;
    notes.push(`流年地支${cycleBranch}与日支${dayBranch}六合，贵人/感情合作顺畅`);
  }
  if (BRANCH_SIX_COMBINES[cycleBranch + monthBranch]) {
    delta += 4;
    notes.push(`流年${cycleBranch}与月令${monthBranch}相合，事业平台得助`);
  }
  if (BRANCH_CLASHES[cycleBranch + dayBranch]) {
    delta -= 7;
    notes.push(`${cycleBranch}${dayBranch}冲动日支夫妻/内心宫位，防感情或居所变动`);
  }
  if (BRANCH_CLASHES[cycleBranch + monthBranch]) {
    delta -= 6;
    notes.push(`${cycleBranch}${monthBranch}冲提纲月令，主职场换道、搬迁或重要转折`);
  }

  return { delta, notes };
}

function buildZiweiSummary(
  effectiveSolarTime: SolarTime,
  gender: OracleInput['gender'],
): ZiweiSummary | null {
  try {
    const solarDateStr = `${effectiveSolarTime.getYear()}-${effectiveSolarTime.getMonth()}-${effectiveSolarTime.getDay()}`;
    const hour = effectiveSolarTime.getHour();
    // iztro timeIndex: 0=00-01(早子), 1=01-03(丑) ... 11=21-23(亥), 12=23-24(晚子)
    const timeIndex = hour === 23 ? 12 : hour === 0 ? 0 : Math.floor((hour + 1) / 2);
    const chart = iztroAstro.bySolar(
      solarDateStr,
      timeIndex,
      gender === 'male' ? '男' : '女',
      true,
      'zh-CN',
    );
    const soulPalace = chart.palaces.find((p) => p.name === '命宫');
    const wealthPalace = chart.palaces.find((p) => p.name === '财帛');
    const careerPalace = chart.palaces.find((p) => p.name === '官禄');
    const spousePalace = chart.palaces.find((p) => p.name === '夫妻');

    const fmtStars = (stars: Array<{ name: string; brightness?: string; mutagen?: string }> | undefined) =>
      (stars ?? []).map(
        (s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}${s.mutagen ? `[化${s.mutagen}]` : ''}`,
      );

    const siHua: string[] = [];
    for (const p of chart.palaces) {
      for (const s of [...p.majorStars, ...p.minorStars]) {
        if (s.mutagen) {
          siHua.push(`${p.name}·${s.name}化${s.mutagen}`);
        }
      }
    }

    return {
      soulStar: chart.soul,
      bodyStar: chart.body,
      fiveElementsClass: chart.fiveElementsClass,
      soulPalaceName: soulPalace?.name ?? '命宫',
      soulPalaceBranch: soulPalace?.earthlyBranch ?? '',
      majorStars: fmtStars(soulPalace?.majorStars),
      wealthStars: fmtStars(wealthPalace?.majorStars),
      careerStars: fmtStars(careerPalace?.majorStars),
      spouseStars: fmtStars(spousePalace?.majorStars),
      siHua: siHua.slice(0, 4),
    };
  } catch {
    return null;
  }
}

export function calculateBaziChart(input: OracleInput): BaziChartData {
  const { clockSolarTime, effectiveSolarTime, deltaMinutes } = resolveSolarTime(input);
  const sch = effectiveSolarTime.getSixtyCycleHour();
  const ec = sch.getEightChar();

  const dayCycle = ec.getDay();
  const dayStem = dayCycle.getHeavenStem();
  const dayElement = toFiveElement(dayStem.getElement().getName());
  const dayYinYang: '阳' | '阴' = dayStem.getYinYang() === YinYang.YANG ? '阳' : '阴';

  const pillars: PillarDetail[] = [
    buildPillarDetail('年柱', ec.getYear(), dayStem, input.gender),
    buildPillarDetail('月柱', ec.getMonth(), dayStem, input.gender),
    buildPillarDetail('日柱', ec.getDay(), dayStem, input.gender),
    buildPillarDetail('时柱', ec.getHour(), dayStem, input.gender),
  ];

  // Weighted Five Elements score (total ~ 100 scale)
  const rawWeights: Record<FiveElement, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  pillars.forEach((p, idx) => {
    // Stems carry clear exposed power; month branch carries seasonal command weight
    rawWeights[p.stemElement] += idx === 2 ? 10 : 12;
    const branchWeight = idx === 1 ? 32 : 14;
    const hidden = p.hiddenStems;
    if (hidden.length === 1) {
      rawWeights[hidden[0].element] += branchWeight;
    } else if (hidden.length === 2) {
      rawWeights[hidden[0].element] += branchWeight * 0.7;
      rawWeights[hidden[1].element] += branchWeight * 0.3;
    } else if (hidden.length >= 3) {
      rawWeights[hidden[0].element] += branchWeight * 0.6;
      rawWeights[hidden[1].element] += branchWeight * 0.25;
      rawWeights[hidden[2].element] += branchWeight * 0.15;
    }
  });

  const totalWeight = Object.values(rawWeights).reduce((acc, v) => acc + v, 0) || 1;
  const elementsOrder: FiveElement[] = ['木', '火', '土', '金', '水'];

  const elementStats: ElementStat[] = elementsOrder.map((el) => {
    const pct = Math.round((rawWeights[el] / totalWeight) * 1000) / 10;
    let status: ElementStat['status'] = '中和';
    if (pct >= 28) status = '偏旺';
    else if (pct <= 8) status = '极弱';
    else if (pct <= 15) status = '偏弱';

    return {
      element: el,
      score: Math.round(rawWeights[el]),
      percentage: pct,
      status,
      tenStarRole: getTenStarRole(dayElement, el),
    };
  });

  // Day Master strength: same element + generating element
  const selfPct =
    (elementStats.find((e) => e.element === dayElement)?.percentage ?? 0) +
    (elementStats.find((e) => e.element === ELEMENT_GENERATED_BY[dayElement])?.percentage ?? 0);

  let strengthLevel: BaziChartData['dayMaster']['strengthLevel'] = '中和平衡';
  if (selfPct >= 58) strengthLevel = '身旺';
  else if (selfPct >= 48) strengthLevel = '中和偏旺';
  else if (selfPct <= 30) strengthLevel = '身弱';
  else if (selfPct <= 40) strengthLevel = '中和偏弱';

  const isStrong = selfPct >= 48;
  const favorableElements: FiveElement[] = isStrong
    ? [ELEMENT_REINFORCE[dayElement], ELEMENT_RESTRAINS[dayElement], ELEMENT_RESTRAINED_BY[dayElement]]
    : [ELEMENT_GENERATED_BY[dayElement], dayElement];
  const unfavorableElements: FiveElement[] = isStrong
    ? [dayElement, ELEMENT_GENERATED_BY[dayElement]]
    : [ELEMENT_RESTRAINS[dayElement], ELEMENT_RESTRAINED_BY[dayElement]];

  // Stem & Branch Interactions
  const interactions: string[] = [];
  const stems = pillars.map((p) => p.heavenStem);
  const branches = pillars.map((p) => p.earthBranch);

  for (let i = 0; i < stems.length; i++) {
    for (let j = i + 1; j < stems.length; j++) {
      for (const [s1, s2, desc] of STEM_COMBINES) {
        if ((stems[i] === s1 && stems[j] === s2) || (stems[i] === s2 && stems[j] === s1)) {
          interactions.push(`${pillars[i].label}与${pillars[j].label}：${desc}`);
        }
      }
    }
  }

  for (let i = 0; i < branches.length; i++) {
    for (let j = i + 1; j < branches.length; j++) {
      const pair = branches[i] + branches[j];
      if (BRANCH_SIX_COMBINES[pair]) {
        interactions.push(`${pillars[i].label}与${pillars[j].label}：${BRANCH_SIX_COMBINES[pair]}`);
      }
      if (BRANCH_CLASHES[pair]) {
        interactions.push(`${pillars[i].label}与${pillars[j].label}：${BRANCH_CLASHES[pair]}`);
      }
      if (BRANCH_HARMS[pair]) {
        interactions.push(`${pillars[i].label}与${pillars[j].label}：${BRANCH_HARMS[pair]}`);
      }
    }
  }

  // ShenSha
  const shenSha: BaziChartData['shenSha'] = [];
  const dayStemStr = dayStem.getName();
  const yearBranch = branches[0];
  const dayBranch = branches[2];

  pillars.forEach((p) => {
    const b = p.earthBranch;
    if (TIAN_YI_GUI_REN[dayStemStr]?.includes(b)) {
      shenSha.push({ name: '天乙贵人', pillar: p.label, meaning: '逢凶化吉、关键节点易获高层或前辈提携' });
    }
    if (WEN_CHANG[dayStemStr] === b) {
      shenSha.push({ name: '文昌贵人', pillar: p.label, meaning: '思维清朗、利学业考试、文案创作与专业口碑' });
    }
    if (LU_SHEN[dayStemStr] === b) {
      shenSha.push({ name: '禄神', pillar: p.label, meaning: '自带俸禄根基，重视体面与实实在在的收入回馈' });
    }
    if (YANG_REN[dayStemStr] === b) {
      shenSha.push({ name: '羊刃', pillar: p.label, meaning: '魄力果决、抗压极强，顺用可建功立业，需戒急躁' });
    }
    if (TAO_HUA_MAP[yearBranch] === b || TAO_HUA_MAP[dayBranch] === b) {
      shenSha.push({ name: '咸池桃花', pillar: p.label, meaning: '人缘魅力与审美吸引力出众，异性缘或公众缘佳' });
    }
    if (YI_MA_MAP[yearBranch] === b || YI_MA_MAP[dayBranch] === b) {
      shenSha.push({ name: '驿马星', pillar: p.label, meaning: '越动越生财，利异地发展、出差、跨境或行业跨界' });
    }
    if (HUA_GAI_MAP[yearBranch] === b || HUA_GAI_MAP[dayBranch] === b) {
      shenSha.push({ name: '华盖星', pillar: p.label, meaning: '精神世界丰富，对艺术、哲学、玄学或深度研究有悟性' });
    }
  });

  // ChildLimit & DaYun
  const tymeGender = input.gender === 'male' ? Gender.MAN : Gender.WOMAN;
  const childLimit = ChildLimit.fromSolarTime(effectiveSolarTime, tymeGender);
  const firstDaYun = childLimit.getStartDecadeFortune();
  const currentYear = new Date().getFullYear();

  const daYunList: DaYunCycle[] = [];
  for (let i = 0; i < 9; i++) {
    const dy = firstDaYun.next(i);
    const cycle = dy.getSixtyCycle();
    const sEl = toFiveElement(cycle.getHeavenStem().getElement().getName());
    const bEl = toFiveElement(cycle.getEarthBranch().getElement().getName());
    const startYear = dy.getStartSixtyCycleYear().getYear();
    const endYear = dy.getEndSixtyCycleYear().getYear();
    const isCurrent = currentYear >= startYear && currentYear <= endYear;
    const scoreEval = evaluateCycleScore(
      sEl,
      bEl,
      cycle.getEarthBranch().getName(),
      favorableElements,
      unfavorableElements,
      branches,
    );
    const summaryTag =
      scoreEval.delta >= 8
        ? '乘风起势'
        : scoreEval.delta >= 2
          ? '稳步上扬'
          : scoreEval.delta <= -6
            ? '蓄力守成'
            : '磨砺转折';

    daYunList.push({
      index: i + 1,
      ganZhi: cycle.getName(),
      stemElement: sEl,
      branchElement: bEl,
      tenStar: dayStem.getTenStar(cycle.getHeavenStem()).getName(),
      startAge: dy.getStartAge(),
      endAge: dy.getEndAge(),
      startYear,
      endYear,
      isCurrent,
      summaryTag,
    });
  }

  // 85-year Life K-Line (borrowed & upgraded from miounet11/life-kline concept, computed deterministically!)
  const birthYear = effectiveSolarTime.getYear();
  const lifeKLine: LifeKLinePoint[] = [];
  let rollingScore = Math.round(52 + (selfPct > 35 && selfPct < 60 ? 6 : 2));

  for (let age = 1; age <= 85; age++) {
    const targetYear = birthYear + age - 1;
    const yearCycle = SixtyCycleYear.fromYear(targetYear).getSixtyCycle();
    const yStem = yearCycle.getHeavenStem();
    const yBranch = yearCycle.getEarthBranch();
    const yStemEl = toFiveElement(yStem.getElement().getName());
    const yBranchEl = toFiveElement(yBranch.getElement().getName());
    const yTenStar = dayStem.getTenStar(yStem).getName();

    const matchedDaYun = daYunList.find((d) => age >= d.startAge && age <= d.endAge);
    const daYunLabel = matchedDaYun ? matchedDaYun.ganZhi : '童限';

    let daYunBias = 0;
    if (matchedDaYun) {
      if (favorableElements.includes(matchedDaYun.stemElement)) daYunBias += 3;
      if (favorableElements.includes(matchedDaYun.branchElement)) daYunBias += 4;
      if (unfavorableElements.includes(matchedDaYun.stemElement)) daYunBias -= 2;
      if (unfavorableElements.includes(matchedDaYun.branchElement)) daYunBias -= 3;
    }

    const yearEval = evaluateCycleScore(
      yStemEl,
      yBranchEl,
      yBranch.getName(),
      favorableElements,
      unfavorableElements,
      branches,
    );

    // Deterministic slight harmonic variation so consecutive same-element years still show real candle rhythm
    const microWave = ((age * 7 + yBranch.getIndex() * 3) % 7) - 3;
    const rawDelta = Math.round((yearEval.delta * 0.72 + daYunBias * 0.45 + microWave) * 0.9);
    const open = Math.max(24, Math.min(92, rollingScore));
    const close = Math.max(22, Math.min(96, Math.round(open * 0.55 + (55 + yearEval.delta + daYunBias) * 0.45 + rawDelta * 0.35)));
    const high = Math.min(99, Math.max(open, close) + 3 + (Math.abs(microWave) % 5));
    const low = Math.max(15, Math.min(open, close) - 3 - ((age + yStem.getIndex()) % 5));
    const trend: 'up' | 'down' = close >= open ? 'up' : 'down';

    rollingScore = close;

    let tag = '平稳积累';
    if (close >= 78 && trend === 'up') tag = '大吉扬升';
    else if (trend === 'up' && close - open >= 5) tag = '破局突进';
    else if (close <= 42) tag = '蛰伏避锋';
    else if (trend === 'down' && open - close >= 6) tag = '震荡调整';
    else if (yearEval.notes.some((n) => n.includes('六合'))) tag = '贵人合局';
    else if (yearEval.notes.some((n) => n.includes('冲'))) tag = '动中求变';

    const reasonParts = [
      `${targetYear}（${yearCycle.getName()}年 · 流年主星「${yTenStar}」，大运「${daYunLabel}」）`,
      ...yearEval.notes.slice(0, 2),
      trend === 'up'
        ? `气机整体向上，适合顺势推进事业合作、放大个人优势。`
        : `气机偏向收敛整理，重在控风险、强根基、以静制动。`,
    ];

    lifeKLine.push({
      age,
      year: targetYear,
      daYun: daYunLabel,
      ganZhi: yearCycle.getName(),
      tenStar: yTenStar,
      open,
      close,
      high,
      low,
      score: close,
      trend,
      tag,
      reason: reasonParts.join('；'),
    });
  }

  // Almanac Today (real-time current day via tyme4ts)
  const now = new Date();
  const todaySolar = SolarDay.fromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const todayLunar = todaySolar.getLunarDay();
  const todaySixty = todaySolar.getSixtyCycleDay();
  const todayStem = todaySixty.getSixtyCycle().getHeavenStem();

  const effectiveSolarDay = effectiveSolarTime.getSolarDay();
  const effectiveLunarDay = effectiveSolarTime.getLunarHour().getLunarDay();

  const ziweiSummary = buildZiweiSummary(effectiveSolarTime, input.gender);

  return {
    inputSummary: {
      solarText: `${clockSolarTime.getYear()}年${clockSolarTime.getMonth()}月${clockSolarTime.getDay()}日 ${String(clockSolarTime.getHour()).padStart(2, '0')}:${String(clockSolarTime.getMinute()).padStart(2, '0')}`,
      trueSolarText: `${effectiveSolarTime.getYear()}年${effectiveSolarTime.getMonth()}月${effectiveSolarTime.getDay()}日 ${String(effectiveSolarTime.getHour()).padStart(2, '0')}:${String(effectiveSolarTime.getMinute()).padStart(2, '0')}`,
      lunarText: `${effectiveLunarDay.getLunarMonth().getLunarYear().getName()}${effectiveLunarDay.getLunarMonth().getName()}${effectiveLunarDay.getName()} ${effectiveSolarTime.getLunarHour().getSixtyCycle().getEarthBranch().getName()}时`,
      trueSolarDeltaMinutes: deltaMinutes,
      solarTermCurrent: effectiveSolarDay.getTerm().getName(),
      zodiacAnimal: ec.getYear().getEarthBranch().getZodiac().getName(),
    },
    pillars,
    dayMaster: {
      stem: dayStem.getName(),
      element: dayElement,
      yinYang: dayYinYang,
      archetypeTitle: DAY_MASTER_ARCHETYPES[dayStem.getName()] ?? '命主元神',
      strengthLevel,
      strengthScore: Math.round(selfPct),
      favorableElements,
      unfavorableElements,
      tiaoHouTip: getTiaoHouReference(dayStem.getName(), branches[1]),
    },
    elementStats,
    extraSigns: {
      fetalOrigin: ec.getFetalOrigin().getName(),
      ownSign: ec.getOwnSign().getName(),
      bodySign: ec.getBodySign().getName(),
    },
    interactions:
      interactions.length > 0
        ? interactions
        : ['四柱地支天干整体呈平和顺生之势，少剧烈刑冲，性格与人生步调较为稳重有序。'],
    shenSha,
    childLimitInfo: {
      startAge: firstDaYun.getStartAge(),
      startYear: firstDaYun.getStartSixtyCycleYear().getYear(),
      isForward: childLimit.isForward(),
      description: `${childLimit.isForward() ? '阳男阴女顺排' : '阴男阳女逆排'}，约 ${childLimit.getYearCount()} 年 ${childLimit.getMonthCount()} 个月起运（虚岁 ${firstDaYun.getStartAge()} 岁交首步大运「${firstDaYun.getName()}」）`,
    },
    daYunList,
    lifeKLine,
    ziweiSummary,
    almanacToday: {
      solarText: `${todaySolar.getYear()}年${todaySolar.getMonth()}月${todaySolar.getDay()}日（${todaySolar.getWeek().getName()}）`,
      lunarText: `${todayLunar.getLunarMonth().getName()}${todayLunar.getName()}`,
      ganZhiDay: `${todaySixty.getYear().getName()}年 ${todaySixty.getMonth().getName()}月 ${todaySixty.getSixtyCycle().getName()}日`,
      duty: todaySixty.getDuty().getName(),
      twentyEightStar: todaySixty.getTwentyEightStar().getName(),
      twelveStar: todaySixty.getTwelveStar().getName(),
      wealthDirection: todayStem.getWealthDirection().getName(),
      joyDirection: todayStem.getJoyDirection().getName(),
      mascotDirection: todayStem.getMascotDirection().getName(),
      recommends: todaySixty.getRecommends().slice(0, 6).map((t) => t.getName()),
      avoids: todaySixty.getAvoids().slice(0, 6).map((t) => t.getName()),
    },
  };
}
