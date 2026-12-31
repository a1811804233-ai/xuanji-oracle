import { HeavenStem, SixtyCycleYear, SolarDay } from 'tyme4ts';
import { calculateAstrologyChart } from '../engine/astrologyEngine';
import { calculateBaziChart } from '../engine/baziEngine';
import { computeSynastryMetrics } from '../engine/synastryEngine';
import type {
  AiSettings,
  AstrologyChartData,
  BaziChartData,
  ChatMessage,
  FiveElement,
  LifeDimensionSection,
  OracleFullReport,
  OracleInput,
  RecentPeriodFortune,
  SynastryDimensionSection,
  SynastryRelationType,
  SynastryReport,
} from '../types/oracle';

const ELEMENT_COLOR_MAP: Record<FiveElement, string> = {
  木: '青碧 / 翠竹绿',
  火: '朱砂红 / 鎏金橘',
  土: '琥珀黄 / 沉香棕',
  金: '玄银白 / 哑光金',
  水: '墨渊黑 / 黛海蓝',
};

const ELEMENT_DIRECTION_MAP: Record<FiveElement, string> = {
  木: '正东 / 东南',
  火: '正南',
  土: '东北 / 西南 / 中宫',
  金: '正西 / 西北',
  水: '正北',
};

const ELEMENT_RESTRAINS: Record<FiveElement, FiveElement> = {
  木: '土',
  火: '金',
  土: '水',
  金: '木',
  水: '火',
};

const ELEMENT_FENGSHUI_MAP: Record<FiveElement, string> = {
  木: '宜在书桌左前方（青龙位）摆放常绿水培或木质镇纸，多近公园林木，工位朝东或东南尤佳。',
  火: '宜善用暖色调台灯与南向采光，桌面可置紫水晶或红玛瑙摆件，保持空气流通与情绪明亮。',
  土: '宜在居室或办公桌西南/东北角安置陶瓷、玉石、黄水晶等厚重质感器物，稳固气场根基。',
  金: '宜保持桌面金属件与收纳整洁利落，西/西北方宜置白水晶或黄铜罗盘文镇，利决断与聚财。',
  水: '宜在正北方保持洁净清透，可配黑曜石、海蓝宝或小型循环流水器物，助思维灵动与人脉流通。',
};

const TEN_GOD_THEME: Record<string, { keyword: string; focus: string; caution: string }> = {
  比肩: {
    keyword: '借势同行 · 自主破局',
    focus: '主动性、独立推进、同辈协作与资源切分更为活跃',
    caution: '避免固执己见或无谓竞争，利益分配宜先明后不争。',
  },
  劫财: {
    keyword: '社交破圈 · 开源防漏',
    focus: '人脉曝光度升高、局中互动频繁、胆识见长',
    caution: '谨防冲动消费、人情借贷或盲目跟投，合同账目务必白纸黑字。',
  },
  食神: {
    keyword: '才华吐秀 · 舒心生财',
    focus: '创意灵感、表达力、口碑变现与生活质感明显提升',
    caution: '切忌安于舒适圈而拖延落地，把好点子变成交付物最值钱。',
  },
  伤官: {
    keyword: '锐意革新 · 锋芒破立',
    focus: '突破旧规、跨界表达、个人专业影响力容易出圈',
    caution: '言辞宜留三分余地，尤其与上级或权威沟通时先共情再提方案。',
  },
  偏财: {
    keyword: '机敏聚财 · 副业流动',
    focus: '商业嗅觉敏锐，偏财机会、绩效奖金、异业合作或人脉变现走强',
    caution: '快进快出之财最忌贪高杠杆，见好落袋方为真财。',
  },
  正财: {
    keyword: '稳健积累 · 耕耘兑现',
    focus: '主业回报稳定、务实落地、资产整理与伴侣务实支持度高',
    caution: '勿因眼下蝇头小利而忽略长期复利与身体精力分配。',
  },
  七杀: {
    keyword: '压力淬炼 · 权责晋升',
    focus: '挑战升级、硬仗当头，也是打破天花板、立威建功的窗口',
    caution: '控制情绪火气与熬夜透支，把压力拆成每日清单逐一击破。',
  },
  正官: {
    keyword: '名正言顺 · 秩序贵人',
    focus: '规则红利、考核晋升、信用背书与正缘稳定度同步走高',
    caution: '避免过度在意他人评价而束手束脚，稳中带锐最佳。',
  },
  偏印: {
    keyword: '深研独悟 · 奇谋暗助',
    focus: '适合钻研冷门高壁垒技能、战略复盘、玄学/心理洞察与独立创作',
    caution: '防思虑过重导致自我设限，多到阳光下运动交流可解闷局。',
  },
  正印: {
    keyword: '贵人护佑 · 静修得福',
    focus: '长辈/导师提携、证书考取、品牌口碑沉淀与内在安全感回归',
    caution: '有依靠的同时莫失去自己动手的魄力，趁好风尽快做实事。',
  },
};

function clampScore(val: number): number {
  return Math.max(48, Math.min(96, Math.round(val)));
}

function getElementScoreDelta(
  el: FiveElement,
  favorable: FiveElement[],
  unfavorable: FiveElement[],
): number {
  if (favorable.includes(el)) return 10;
  if (unfavorable.includes(el)) return -7;
  return 2;
}

export function buildRecentFortunes(
  bazi: BaziChartData | null,
  astrology: AstrologyChartData | null,
): RecentPeriodFortune[] {
  const now = new Date();
  const todaySolar = SolarDay.fromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const todaySixty = todaySolar.getSixtyCycleDay();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const yearCycle = SixtyCycleYear.fromYear(currentYear).getSixtyCycle();
  const dayCycle = todaySixty.getSixtyCycle();
  const monthCycle = todaySixty.getMonth();

  const baziDayStem = bazi ? HeavenStem.fromName(bazi.dayMaster.stem) : null;
  const fav = bazi?.dayMaster.favorableElements ?? ['火', '木'];
  const unfav = bazi?.dayMaster.unfavorableElements ?? ['金'];

  const sunSign = astrology?.sunSign;
  const currentKLineYear = bazi?.lifeKLine.find((p) => p.year === currentYear);

  const calcTenGodMeta = (cycleStemName: string) => {
    if (!baziDayStem) {
      return {
        tenStar: '星辰顺行',
        theme: {
          keyword: '顺势凝神 · 稳进有光',
          focus: '把握眼前节奏与人际沟通质量，主次分明即可见成效',
          caution: '减少情绪化决断，重要事项提前核对细节。',
        },
        delta: 3,
      };
    }
    const targetStem = HeavenStem.fromName(cycleStemName);
    const tenStar = baziDayStem.getTenStar(targetStem).getName();
    const el = targetStem.getElement().getName() as FiveElement;
    return {
      tenStar,
      theme: TEN_GOD_THEME[tenStar] ?? TEN_GOD_THEME['正官'],
      delta: getElementScoreDelta(el, fav, unfav),
    };
  };

  const dayMeta = calcTenGodMeta(dayCycle.getHeavenStem().getName());
  const monthMeta = calcTenGodMeta(monthCycle.getHeavenStem().getName());
  const yearMeta = calcTenGodMeta(yearCycle.getHeavenStem().getName());

  const favColor = bazi
    ? ELEMENT_COLOR_MAP[fav[0]]
    : sunSign?.luckyColor ?? '鎏金 / 玄墨青';
  const favDir = bazi
    ? `${ELEMENT_DIRECTION_MAP[fav[0]]}（财神${bazi.almanacToday.wealthDirection}）`
    : '正东 / 正南';
  const luckyNum = sunSign?.luckyNumber ?? '3 · 8';

  const astroLine = astrology
    ? `行运太阳落${astrology.currentSkyHighlights.transitSunSign}、月亮行经${astrology.currentSkyHighlights.transitMoonSign}，与${astrology.sunSign.name}形成呼应。`
    : '';

  // 1. Today
  const todayBase = 74 + dayMeta.delta + (sunSign && astrology?.currentSkyHighlights.transitSunSign === sunSign.name ? 5 : 0);
  const todayFortune: RecentPeriodFortune = {
    key: 'today',
    label: '今日运势',
    periodTitle: `${todaySolar.getYear()}年${todaySolar.getMonth()}月${todaySolar.getDay()}日 · ${dayCycle.getName()}日`,
    ganZhiOrTransit: bazi
      ? `流日「${dayCycle.getName()}」· 引动「${dayMeta.tenStar}」`
      : `月亮过境${astrology?.currentSkyHighlights.transitMoonSign ?? ''}`,
    overallScore: clampScore(todayBase),
    scores: {
      career: clampScore(todayBase + (dayMeta.tenStar.includes('官') || dayMeta.tenStar.includes('杀') ? 6 : 1)),
      wealth: clampScore(todayBase + (dayMeta.tenStar.includes('财') ? 8 : -1)),
      love: clampScore(todayBase + (dayMeta.tenStar.includes('食') || dayMeta.tenStar.includes('财') ? 5 : 2)),
      health: clampScore(todayBase + (dayMeta.delta >= 0 ? 4 : -3)),
    },
    keyword: dayMeta.theme.keyword,
    luckyColor: favColor,
    luckyNumber: luckyNum,
    luckyDirection: bazi ? `财神${bazi.almanacToday.wealthDirection} · 喜神${bazi.almanacToday.joyDirection}` : favDir,
    recommends: bazi?.almanacToday.recommends ?? ['整理规划', '深度沟通', '复盘蓄力'],
    avoids: bazi?.almanacToday.avoids ?? ['情绪硬碰', '熬夜透支'],
    summary: `今日天干地支为「${dayCycle.getName()}」，${bazi ? `与日主「${bazi.dayMaster.stem}${bazi.dayMaster.element}」感应为「${dayMeta.tenStar}」，${dayMeta.theme.focus}。` : ''}${astroLine}`,
    advice: `${dayMeta.theme.caution}${bazi ? ` 今日宜朝「${bazi.almanacToday.wealthDirection}」处理关键沟通与财务决策。` : ''}`,
  };

  // 2. This Week
  const weekBase = 73 + Math.round((dayMeta.delta + monthMeta.delta) * 0.6);
  const weekFortune: RecentPeriodFortune = {
    key: 'week',
    label: '本周气运',
    periodTitle: `${currentYear}年${currentMonth}月 本周窗口`,
    ganZhiOrTransit: bazi
      ? `月令「${monthCycle.getName()}」× 旬日「${dayCycle.getName()}」`
      : `木星${astrology?.currentSkyHighlights.transitJupiterSign ?? ''}加持周`,
    overallScore: clampScore(weekBase),
    scores: {
      career: clampScore(weekBase + 4),
      wealth: clampScore(weekBase + (fav.includes('金') || fav.includes('水') ? 4 : 1)),
      love: clampScore(weekBase + 2),
      health: clampScore(weekBase - 1),
    },
    keyword: monthMeta.tenStar === dayMeta.tenStar ? monthMeta.theme.keyword : `以稳促变 · ${monthMeta.tenStar}主事`,
    luckyColor: favColor,
    luckyNumber: luckyNum,
    luckyDirection: favDir,
    recommends: ['推进核心项目里程碑', '主动联络关键贵人', '清点近期收支与日程'],
    avoids: ['多线分心', '未经验证的口头承诺'],
    summary: `本周整体处于「${monthCycle.getName()}」月气脉之中，${bazi ? `月干引动「${monthMeta.tenStar}」能量，` : ''}${astrology ? `木星${astrology.currentSkyHighlights.transitJupiterSign}与土星${astrology.currentSkyHighlights.transitSaturnSign}同台提醒你“边拓展、边立规”。` : '适合集中兵力解决一两件卡点要事。'}`,
    advice: `周中适合推进实质性谈判、投递或复盘方案；周末适合断舍离与家居整理，补充喜用神「${fav.join('、')}」元素能量。`,
  };

  // 3. This Month
  const monthBase = 75 + monthMeta.delta;
  const monthFortune: RecentPeriodFortune = {
    key: 'month',
    label: '本月运程',
    periodTitle: `${currentYear}年 ${currentMonth}月 · ${monthCycle.getName()}月`,
    ganZhiOrTransit: bazi
      ? `流月「${monthCycle.getName()}」· 主星「${monthMeta.tenStar}」`
      : `太阳过境${astrology?.currentSkyHighlights.transitSunSign ?? ''}`,
    overallScore: clampScore(monthBase),
    scores: {
      career: clampScore(monthBase + (monthMeta.delta > 0 ? 5 : 0)),
      wealth: clampScore(monthBase + (monthMeta.tenStar.includes('财') ? 7 : 1)),
      love: clampScore(monthBase + (sunSign?.element === '水' || sunSign?.element === '火' ? 4 : 2)),
      health: clampScore(monthBase + 1),
    },
    keyword: monthMeta.theme.keyword,
    luckyColor: favColor,
    luckyNumber: luckyNum,
    luckyDirection: favDir,
    recommends: ['梳理月度资金与合作清单', '打磨个人拿手绝活', '适度户外采气'],
    avoids: ['情绪内耗', '拖延关键节点'],
    summary: `本月为「${monthCycle.getName()}」月，${bazi ? `对于${bazi.dayMaster.stem}日主而言正是「${monthMeta.tenStar}」当令之时，${monthMeta.theme.focus}。` : ''}${astrology ? `星象上${astrology.currentSkyHighlights.activeTriggers[0]}` : ''}`,
    advice: `${monthMeta.theme.caution} 本月可重点借力「${favDir}」方向的人脉或业务机会。`,
  };

  // 4. This Year (LiuNian)
  const yearBase = currentKLineYear ? currentKLineYear.score : 76 + yearMeta.delta;
  const yearFortune: RecentPeriodFortune = {
    key: 'year',
    label: `${currentYear}流年`,
    periodTitle: `${currentYear}年 · ${yearCycle.getName()}流年`,
    ganZhiOrTransit: bazi
      ? `流年「${yearCycle.getName()}」· 主星「${yearMeta.tenStar}」${currentKLineYear ? ` · 大运「${currentKLineYear.daYun}」` : ''}`
      : `木星${astrology?.currentSkyHighlights.transitJupiterSign ?? ''} × 土星${astrology?.currentSkyHighlights.transitSaturnSign ?? ''}`,
    overallScore: clampScore(yearBase),
    scores: {
      career: clampScore(yearBase + (yearMeta.tenStar.includes('官') || yearMeta.tenStar.includes('杀') || yearMeta.tenStar.includes('印') ? 5 : 2)),
      wealth: clampScore(yearBase + (yearMeta.tenStar.includes('财') || yearMeta.tenStar.includes('食') ? 6 : 0)),
      love: clampScore(yearBase + 2),
      health: clampScore(yearBase - 1),
    },
    keyword: currentKLineYear ? `${currentKLineYear.tag} · ${yearMeta.theme.keyword.split('·')[0].trim()}` : yearMeta.theme.keyword,
    luckyColor: favColor,
    luckyNumber: luckyNum,
    luckyDirection: favDir,
    recommends: ['制定年度主攻主线', '建立可复利的资产与人脉池', '保持规律作息'],
    avoids: ['跟风追高', '在精力低谷期做不可逆大决定'],
    summary: currentKLineYear
      ? `${currentKLineYear.reason}。整体属于「${currentKLineYear.tag}」之年（流年指数 ${currentKLineYear.score}/100）。`
      : `${currentYear}年岁次「${yearCycle.getName()}」，${sunSign ? `${sunSign.name}在木星与土星的交替牵引下，适合一边拓展长板、一边巩固现实护城河。` : ''}`,
    advice: `全年节奏宜“春夏蓄势打磨，秋冬收网定局”；${yearMeta.theme.caution}`,
  };

  return [todayFortune, weekFortune, monthFortune, yearFortune];
}

/**
 * Assemble structured deterministic facts ("Evidence Layer") for both local synthesis
 * and LLM prompt injection (modeled after Brhiza/mingyu & miounet11/life-kline).
 */
export function buildEvidencePrompt(
  input: OracleInput,
  bazi: BaziChartData | null,
  astrology: AstrologyChartData | null,
  recentFortunes: RecentPeriodFortune[],
): string {
  const lines: string[] = [];
  lines.push(`【缘主档案】姓名/称呼：${input.name || '缘主'} | 模式：${input.mode} | 性别：${input.gender === 'male' ? '男' : '女'} | 出生地：${input.cityName}（经度 ${input.longitude.toFixed(2)}°，纬度 ${input.latitude.toFixed(2)}°）`);

  if (bazi) {
    lines.push(`\n【东方八字排盘硬证据（由 tyme4ts 精准排出，禁止篡改）】`);
    lines.push(`- 钟表生辰：${bazi.inputSummary.solarText} | 真太阳时：${bazi.inputSummary.trueSolarText}（偏差 ${bazi.inputSummary.trueSolarDeltaMinutes >= 0 ? '+' : ''}${bazi.inputSummary.trueSolarDeltaMinutes} 分钟）`);
    lines.push(`- 农历：${bazi.inputSummary.lunarText} | 生肖：${bazi.inputSummary.zodiacAnimal} | 节气：${bazi.inputSummary.solarTermCurrent}`);
    lines.push(
      `- 四柱八字：${bazi.pillars.map((p) => `${p.label}[${p.ganZhi} / 主星:${p.tenStar} / 纳音:${p.nayin} / 长生:${p.terrain} / 藏干:${p.hiddenStems.map((h) => `${h.stem}(${h.tenStar})`).join('、')}]`).join(' | ')}`,
    );
    lines.push(`- 日主格局：${bazi.dayMaster.stem}${bazi.dayMaster.element}（${bazi.dayMaster.yinYang}，${bazi.dayMaster.archetypeTitle}），旺衰「${bazi.dayMaster.strengthLevel}（${bazi.dayMaster.strengthScore}%）」`);
    lines.push(`- 喜用神：${bazi.dayMaster.favorableElements.join('、')} | 忌神：${bazi.dayMaster.unfavorableElements.join('、')}`);
    lines.push(`- 调候参考：${bazi.dayMaster.tiaoHouTip}`);
    lines.push(`- 五行比例：${bazi.elementStats.map((e) => `${e.element}${e.percentage}%[${e.status}/${e.tenStarRole}]`).join(' | ')}`);
    lines.push(`- 干支关系：${bazi.interactions.join('；')}`);
    lines.push(`- 神煞：${bazi.shenSha.map((s) => `${s.name}(${s.pillar})`).join('、') || '无明显偏星冲煞'}`);
    lines.push(`- 起运与大运：${bazi.childLimitInfo.description}；当前/近期大运：${bazi.daYunList.filter((d) => d.isCurrent).map((d) => `${d.ganZhi}(${d.startAge}-${d.endAge}岁,${d.startYear}-${d.endYear}年,${d.tenStar})`).join('、') || bazi.daYunList[0]?.ganZhi}`);

    const currentYear = new Date().getFullYear();
    const nearYears = bazi.lifeKLine.filter((k) => k.year >= currentYear - 1 && k.year <= currentYear + 4);
    lines.push(`- 近五年流年曲线：${nearYears.map((k) => `${k.year}(${k.ganZhi}/${k.tenStar}/评分${k.score}/${k.tag})`).join(' → ')}`);

    if (bazi.ziweiSummary) {
      lines.push(
        `- 紫微斗数参断（iztro）：${bazi.ziweiSummary.fiveElementsClass} | 命主${bazi.ziweiSummary.soulStar} 身主${bazi.ziweiSummary.bodyStar} | 命宫(${bazi.ziweiSummary.soulPalaceBranch})主星：${bazi.ziweiSummary.majorStars.join('、') || '空宫借对宫'} | 财帛：${bazi.ziweiSummary.wealthStars.join('、') || '空宫'} | 官禄：${bazi.ziweiSummary.careerStars.join('、') || '空宫'} | 夫妻：${bazi.ziweiSummary.spouseStars.join('、') || '空宫'} | 四化：${bazi.ziweiSummary.siHua.join('、')}`,
      );
    }
  }

  if (astrology) {
    lines.push(`\n【西方占星盘面硬证据（由 astronomy-engine 实时天文历表计算）】`);
    if (astrology.isQuickZodiacOnly) {
      lines.push(`- 快速星座模式：太阳${astrology.sunSign.name}（${astrology.sunSign.element}象·${astrology.sunSign.modality}宫·守护星${astrology.sunSign.ruler}）`);
    } else {
      lines.push(
        `- 核心三巨头：太阳${astrology.sunSign.name} | 月亮${astrology.moonSign.name}${astrology.risingSign ? ` | 上升${astrology.risingSign.name}` : ''}${astrology.midheavenSign ? ` | 天顶${astrology.midheavenSign.name}` : ''}`,
      );
      lines.push(
        `- 行星落座：${astrology.planets.slice(0, 7).map((p) => `${p.chineseName}${p.signName}${p.formattedDegree}${p.house ? `(第${p.house}宫)` : ''}`).join(' | ')}`,
      );
      if (astrology.aspects.length > 0) {
        lines.push(`- 关键相位：${astrology.aspects.slice(0, 5).map((a) => `${a.planetA}${a.type}${a.planetB}(${a.orb}°)`).join('、')}`);
      }
    }
    lines.push(`- 今日天象（${astrology.currentSkyHighlights.dateStr}）：行运太阳${astrology.currentSkyHighlights.transitSunSign} | 月亮${astrology.currentSkyHighlights.transitMoonSign} | 木星${astrology.currentSkyHighlights.transitJupiterSign} | 土星${astrology.currentSkyHighlights.transitSaturnSign}`);
  }

  const yearF = recentFortunes.find((f) => f.key === 'year');
  const todayF = recentFortunes.find((f) => f.key === 'today');
  lines.push(`\n【近期运势基线】今日(${todayF?.overallScore}分/${todayF?.keyword})；流年(${yearF?.overallScore}分/${yearF?.keyword})`);

  return lines.join('\n');
}

function getTenGodDistributionSummary(bazi: BaziChartData): {
  dominantRoles: string[];
  hasWealth: boolean;
  hasOfficial: boolean;
  hasOutput: boolean;
  hasResource: boolean;
} {
  const counts: Record<string, number> = {};
  bazi.pillars.forEach((p, idx) => {
    if (idx !== 2) counts[p.tenStar] = (counts[p.tenStar] ?? 0) + 2;
    p.hiddenStems.forEach((h) => {
      counts[h.tenStar] = (counts[h.tenStar] ?? 0) + 1;
    });
  });

  const sorted = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k]) => k);

  const hasAny = (keys: string[]) => keys.some((k) => (counts[k] ?? 0) > 0);
  return {
    dominantRoles: sorted,
    hasWealth: hasAny(['正财', '偏财']),
    hasOfficial: hasAny(['正官', '七杀']),
    hasOutput: hasAny(['食神', '伤官']),
    hasResource: hasAny(['正印', '偏印']),
  };
}

function buildLocalDimensions(
  input: OracleInput,
  bazi: BaziChartData | null,
  astrology: AstrologyChartData | null,
  recentFortunes: RecentPeriodFortune[],
): {
  sealTag: string;
  overallHeadline: string;
  dimensions: LifeDimensionSection[];
} {
  const name = input.name || '缘主';
  const currentYear = new Date().getFullYear();
  const sun = astrology?.sunSign;
  const moon = astrology?.moonSign;
  const rising = astrology?.risingSign;
  const yearFortune = recentFortunes.find((f) => f.key === 'year') ?? recentFortunes[0];

  if (bazi) {
    const dm = bazi.dayMaster;
    const fav = dm.favorableElements;
    const favText = fav.join('、');
    const unfavText = dm.unfavorableElements.join('、');
    const tg = getTenGodDistributionSummary(bazi);
    const currentDaYun = bazi.daYunList.find((d) => d.isCurrent) ?? bazi.daYunList[0];
    const peakYears = [...bazi.lifeKLine]
      .filter((k) => k.year >= currentYear && k.year <= currentYear + 25)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    const dayBranch = bazi.pillars[2].earthBranch;
    const spousePalaceHidden = bazi.pillars[2].hiddenStems.map((h) => `${h.stem}(${h.tenStar})`).join('、');
    const zw = bazi.ziweiSummary;

    const sealTag = `${dm.stem}${dm.element}坐${dayBranch} · ${dm.strengthLevel}${sun ? ` · ${sun.name}` : ''}`;
    const overallHeadline = `${name}命造以「${dm.stem}${dm.element}」为元神，属${dm.archetypeTitle}；格局喜「${favText}」相济${sun ? `，叠加西方星盘太阳${sun.name}${moon && moon.id !== sun.id ? `、月亮${moon.name}` : ''}` : ''}，属于“越理清核心节奏、后程爆发力越稳”的命局。`;

    const dimensions: LifeDimensionSection[] = [
      {
        id: 'summary',
        title: '命局总断与人生气象',
        subtitle: '四柱提纲 · 喜忌定调 · 大运轮廓',
        score: clampScore(74 + (dm.strengthScore > 32 && dm.strengthScore < 65 ? 8 : 3)),
        badge: dm.strengthLevel,
        evidenceTags: [
          `日主 ${dm.stem}${dm.element}`,
          `喜用 ${favText}`,
          `当前大运 ${currentDaYun.ganZhi}`,
          ...(zw ? [`紫微 ${zw.fiveElementsClass}`] : []),
        ],
        headline: `本命原局根基在「${bazi.pillars[1].ganZhi}」月令，当前正行「${currentDaYun.ganZhi}」大运（${currentDaYun.startAge}–${currentDaYun.endAge}岁）`,
        content: `从四柱排盘「${bazi.pillars.map((p) => p.ganZhi).join(' · ')}」观之，日干「${dm.stem}」生于「${bazi.pillars[1].earthBranch}」月，整体呈「${dm.strengthLevel}」之象（同印党比占比 ${dm.strengthScore}%）。${dm.tiaoHouTip} 盘面透出最显著的十神能量集中在「${tg.dominantRoles.join('、') || '中和平衡'}」，${zw ? `配合紫微斗数「${zw.fiveElementsClass}」命宫主星【${zw.majorStars.join('、') || '空宫借曜'}】，` : ''}说明你并非随波逐流之人，人生前段多在摸索定位与打磨工具，一旦步入喜用神「${favText}」旺盛的大运流年，格局便会豁然开朗。未来二十余年中，运势高峰主要落在 ${peakYears.map((y) => `${y.year}(${y.ganZhi})`).join('、')} 年前后，宜提前在这些窗口前半年蓄水造船。`,
        actionableTips: [
          `日常决策锚点：多亲近五行属「${favText}」的行业、城市方位（${ELEMENT_DIRECTION_MAP[dm.favorableElements[0]]}）与色系。`,
          `避坑提醒：行运遇「${unfavText}」过重年份，宜控杠杆、重现金流、以守代攻。`,
          `今年（${currentYear}）流年批注：${yearFortune.summary}`,
        ],
      },
      {
        id: 'personality',
        title: '性格底色与天赋潜能',
        subtitle: '日主心性 · 十神心智 · 紫微星性',
        score: clampScore(78 + bazi.shenSha.length * 2),
        badge: tg.dominantRoles[0] ?? '温润通达',
        evidenceTags: [
          dm.archetypeTitle,
          ...tg.dominantRoles.slice(0, 2),
          ...(sun ? [`太阳${sun.name}`] : []),
          ...(moon ? [`月亮${moon.name}`] : []),
        ],
        headline: `外显气质与内在驱动呈「${dm.stem}${dm.element} × ${tg.dominantRoles[0] ?? '中和'}」双层结构`,
        content: `日柱「${bazi.pillars[2].ganZhi}」决定了你骨子里的处世底色：${dm.archetypeTitle}。原局十神以「${tg.dominantRoles.join('、') || '比印平和'}」为主导——${
          tg.hasOutput
            ? '食伤灵动代表你极具表达欲、审美眼光与独立思考能力，讨厌僵化教条；'
            : '盘中气机偏于稳重内敛，重诺守信，习惯把情绪与盘算放在心底；'
        }${
          tg.hasOfficial
            ? '带有官杀气场的你对自我要求极高，关键时刻能扛事、讲原则；'
            : '天性向往自由节奏，比起被强行管束，更适合靠内驱力与热爱发光；'
        }${
          bazi.shenSha.length > 0
            ? `加之命带「${bazi.shenSha.slice(0, 3).map((s) => s.name).join('、')}」，直觉力与人际磁场的独特性常让他人过目不忘。`
            : ''
        }${
          sun
            ? ` 结合占星来看，太阳${sun.name}赋予你「${sun.keywords.join(' / ')}」的行事标签，而月亮${moon?.name ?? sun.name}则揭示你私下其实需要「${moon?.coreTrait.slice(0, 28) ?? sun.coreTrait.slice(0, 28)}…」。`
            : ''
        }`,
        actionableTips: [
          `放大天赋：把精力集中到能产生复利的长板技能上，避免同时开启过多战线。`,
          `情绪开关：${sun ? sun.shadowWarning : '感到思虑过重时，运动出汗或走进自然绿地是最好的转运阀门。'}`,
        ],
      },
      {
        id: 'career',
        title: '事业仕途与赛道选择',
        subtitle: '月令提纲 · 官禄宫象 · 贵人方位',
        score: clampScore(75 + (tg.hasOfficial || tg.hasOutput ? 7 : 3)),
        badge: tg.hasOfficial ? '掌舵晋升型' : tg.hasOutput ? '专业IP/创意型' : '深耕复利型',
        evidenceTags: [
          `月柱 ${bazi.pillars[1].ganZhi}(${bazi.pillars[1].tenStar})`,
          ...(zw?.careerStars.length ? [`官禄 ${zw.careerStars[0]}`] : []),
          ...(rising ? [`上升 ${rising.name}`] : []),
        ],
        headline: `事业宫看「${bazi.pillars[1].tenStar}」与喜用神「${favText}」，最契合“先专精壁垒、再平台放大”`,
        content: `事业根基首看月柱「${bazi.pillars[1].ganZhi}」与官杀印星配置。你命局主线呈「${
          tg.hasOfficial && tg.hasResource
            ? '官印相生或杀印相济之象，极其适合在有制度依托、品牌背书的体系内向上跃迁，或担任核心操盘手/管理层'
            : tg.hasOutput && tg.hasWealth
              ? '食伤生财之格，靠专业手艺、创意方案、咨询表达、产品力或个人IP直接变现，比单纯熬资历更有前途'
              : '比印与财星互校，适合做“专业顾问 / 技术骨干 / 合伙制创业”，忌孤注一掷盲目摊大饼'
        }」。${zw ? `紫微官禄宫见【${zw.careerStars.join('、') || '借对宫主星'}】，也印证你职场中后期极看重专业自主权与话语权。` : ''}${sun ? ` 西方占星中${sun.careerTalent}` : ''} 行业五行首选属「${fav[0]}」或「${fav[1] ?? fav[0]}」领域（如：${
          fav.includes('木')
            ? '教育文化、AI内容、医疗大健康、设计研发、绿能消费'
            : fav.includes('火')
              ? '互联网科技、新能源、影视传媒、品牌营销、美业餐饮'
              : fav.includes('土')
                ? '不动产空间、供应链基建、资产托管、农业文旅、平台中台'
                : fav.includes('金')
                  ? '金融投研、法律合规、精密制造、硬件芯片、珠宝高定'
                  : '跨境贸易、物流航运、算法数据、心理咨询、酒水旅游消费'
        }）。`,
        actionableTips: [
          `职场贵人：${bazi.shenSha.some((s) => s.name.includes('天乙')) ? '命带天乙贵人，遇到卡点不要独自硬扛，多向上级/行业前辈请教往往柳暗花明。' : '主动加入高认知圈层与跨界合作，借他人平台补齐短板。'}`,
          `发力节奏：在 ${peakYears[0]?.year ?? currentYear + 1} 年前后如有晋升、换岗或独立带队契机，可果断争取。`,
        ],
      },
      {
        id: 'wealth',
        title: '财富格局与聚财法门',
        subtitle: '正偏财星 · 财帛宫位 · 守财提醒',
        score: clampScore(74 + (tg.hasWealth ? 8 : 2)),
        badge: tg.hasWealth ? '财星明透' : '暗财蓄库',
        evidenceTags: [
          tg.hasWealth ? '原局见财星' : '重技艺/平台生财',
          `五行喜 ${favText}`,
          ...(zw?.wealthStars.length ? [`财帛 ${zw.wealthStars[0]}`] : []),
        ],
        headline: `财运属「${tg.hasWealth ? '先苦后甜、随认知与人脉同步扩容' : '财藏于技与人脉之中、贵在细水长流'}」`,
        content: `从五行生克论财，${dm.element}日主以「${ELEMENT_RESTRAINS[dm.element]}」为财星。你的盘面中，财星力量占比为 ${
          bazi.elementStats.find((e) => e.element === ELEMENT_RESTRAINS[dm.element])?.percentage ?? 15
        }%。${
          dm.strengthLevel.includes('旺')
            ? '由于你自身日主底气足、能担财，逢到食伤生财或财星流年时，往往能接住大额进账与项目分成，正财偏财皆有机会；'
            : '由于日主重在先培本固元（喜印比生扶），发财最忌“贪快求险、孤注一掷”，最稳的来钱路径是“主业稳现金流 + 专业口碑溢价 + 长期定投型资产”，自身功底越厚，中年后财库越丰。'
        }${zw ? ` 紫微财帛宫见【${zw.wealthStars.join('、') || '对宫引动'}】，` : ''}尤其要留意原局${bazi.interactions[0] ? `「${bazi.interactions[0].split('（')[0]}」` : '地支蓄库'}的流年周期，逢合财年宜谈大单，逢比劫夺财或冲财年宜转为黄金、不动产或稳健配置锁住利润。`,
        actionableTips: [
          `聚财方位与颜色：办公或财位多朝「${ELEMENT_DIRECTION_MAP[dm.favorableElements[0]]}」，常用钱包/配饰可选「${ELEMENT_COLOR_MAP[dm.favorableElements[0]]}」。`,
          `风险防线：亲友合伙或高波动投机前先设“止损红线”，不签看不清权责的担保。`,
        ],
      },
      {
        id: 'love',
        title: '感情桃花与缘分节奏',
        subtitle: '日支夫妻宫 · 桃花星象 · 金星/月相',
        score: clampScore(75 + (bazi.shenSha.some((s) => s.name.includes('桃花')) ? 6 : 2)),
        badge: bazi.shenSha.some((s) => s.name.includes('桃花')) ? '自带桃花磁力' : '宁缺毋滥型',
        evidenceTags: [
          `日支 ${dayBranch}`,
          `藏干 ${spousePalaceHidden}`,
          ...(sun ? [`${sun.name}情爱观`] : []),
        ],
        headline: `日坐「${dayBranch}」主宰亲密渴望，你真正容易心动的是“灵魂同频且情绪稳定”的伴侣`,
        content: `八字以日支为夫妻宫，你的日支为「${dayBranch}」，内藏「${spousePalaceHidden}」，决定你在亲密关系中既看重日常相处的舒适默契，也潜藏对伴侣能力或灵魂深度的期待。${
          bazi.shenSha.some((s) => s.name.includes('桃花'))
            ? '盘面带咸池桃花，你身上天然有种吸引目光的气质，不缺人示好，关键在于过滤掉“只图一时新鲜”的烂桃花。'
            : '你不是轻易动心的人，看似理智慢热，实则一旦动情极重承诺与长久陪伴。'
        }${sun ? ` 从星座情感观来看，${sun.loveStyle}` : ''} 凡流年地支与日支「${dayBranch}」形成六合或三合（或行至红鸾天喜/正财正官旺年），都是极易脱单、见家长或感情升温的红利窗；而逢地支相冲年份，则提醒双方多沟通少冷战，把矛盾摊在阳光下化解。`,
        actionableTips: [
          `正缘破局点：多参加与「${fav[0]}」或兴趣成长相关的线下高质量社交，更容易遇到三观一致之人。`,
          `相处心法：把“我以为你懂”换成直接温和的表达，避免用冷暴力测试对方诚意。`,
        ],
      },
      {
        id: 'marriage',
        title: '婚姻伴侣画像与经营之道',
        subtitle: '夫妻宫象 · 紫微夫妻宫 · 相处张力',
        score: clampScore(76 + (bazi.interactions.some((i) => i.includes('合')) ? 5 : 0)),
        badge: bazi.interactions.some((i) => i.includes('日柱') && i.includes('冲')) ? '互补磨合型' : '相扶共进型',
        evidenceTags: [
          `夫妻宫 ${bazi.pillars[2].ganZhi}`,
          ...(zw?.spouseStars.length ? [`紫微夫妻 ${zw.spouseStars[0]}`] : []),
          ...(bazi.interactions.filter((i) => i.includes('日柱')).slice(0, 1)),
        ],
        headline: `理想伴侣画像倾向「${favText}气场足、懂边界、能在现实中给你托底或情绪滋养」之人`,
        content: `看婚姻长久度，一看日支「${dayBranch}」是否为喜用神，二看日柱与其他三柱的合冲关系。${
          dm.favorableElements.includes(bazi.pillars[2].branchElement)
            ? `喜见你夫妻宫地支「${dayBranch}（属${bazi.pillars[2].branchElement}）」正好落在命局喜用神上，意味着未来的伴侣不仅性格契合，婚后往往还能在资源、决策或运势上为你带来实打实的助力！`
            : `你的夫妻宫「${dayBranch}」提醒你在婚姻中要格外注意“性格互补与分工边界”——对方或许个性鲜明、有自己的主见或事业心，婚后保持各自独立的财务空间与爱好圈，反而越处越恩爱。`
        }${zw ? ` 参看紫微夫妻宫【${zw.spouseStars.join('、') || '对宫借曜'}】，另一半大概率外形气质出众或具备一定专业能力，相处宜多赞美、少较真。` : ''}`,
        actionableTips: [
          `伴侣互补方向：优先留意生辰五行带「${favText}」或太阳/月亮在互补象限的伴侣。`,
          `婚恋红线：大事商量、小事包容，切忌把职场压力与原生家庭情绪带回卧室。`,
        ],
      },
      {
        id: 'family',
        title: '家庭六亲与人际福报',
        subtitle: '年月祖荫 · 时柱子女 · 亲缘边界',
        score: clampScore(77),
        badge: '独立成家立业',
        evidenceTags: [
          `年柱 ${bazi.pillars[0].ganZhi}(${bazi.pillars[0].tenStar})`,
          `时柱 ${bazi.pillars[3].ganZhi}(${bazi.pillars[3].tenStar})`,
        ],
        headline: `年月看长辈根基，时柱「${bazi.pillars[3].ganZhi}」照见晚景与晚辈福缘`,
        content: `年柱「${bazi.pillars[0].ganZhi}（${bazi.pillars[0].tenStar}）」与月柱「${bazi.pillars[1].ganZhi}（${bazi.pillars[1].tenStar}）」折射出你与原生家庭、长辈的互动模式。${
          bazi.pillars[0].tenStar.includes('印') || bazi.pillars[1].tenStar.includes('印')
            ? '年月见印，长辈对你的教育或观念影响较深，早年多有照拂，成年后则宜适度建立心理独立；'
            : '年月非纯印星主事，代表你更习惯靠自己打拼闯出天地，和家人“一碗汤的距离”最能维持长久亲情温度。'
        } 时柱「${bazi.pillars[3].ganZhi}」代表晚年气象与子女/下属缘分，主星为「${bazi.pillars[3].tenStar}」，预示中晚年生活重心会转向精神富足、健康传承与轻松自在的家庭氛围，子女或晚辈多有自己主见。`,
        actionableTips: [
          `亲缘调和：对父母长辈报喜也适度报真实规划，减少无谓辩论；重大置业或家庭事务宜听取中立专业人士意见。`,
          `福报积累：定期整理家中旧物、保持玄关明亮，有助于家人关系清朗顺遂。`,
        ],
      },
      {
        id: 'fengshui_health',
        title: '居家风水调理与健康养生',
        subtitle: '五行补偏 · 空间方位 · 身心养护',
        score: clampScore(75),
        badge: `补益「${fav[0]}」气场`,
        evidenceTags: [
          `喜用 ${favText}`,
          `吉位 ${ELEMENT_DIRECTION_MAP[dm.favorableElements[0]]}`,
          `开运物 ${sun?.luckyCrystal ?? '天然玉石/水晶'}`,
        ],
        headline: `风水调理重在“补弱泄旺”，优先强化「${favText}」五行空间与作息节律`,
        content: `命理与风水同源：人命局先天缺弱或受克之五行，最适合通过后天空间、方位、色彩与作息来补足平衡。你目前最宜补充「${fav[0]}」元素：${ELEMENT_FENGSHUI_MAP[fav[0]]} 健康层面，原局占比偏高的五行（${bazi.elementStats.filter((e) => e.status === '偏旺').map((e) => e.element).join('、') || dm.unfavorableElements[0]}）与极弱五行（${bazi.elementStats.filter((e) => e.status === '极弱' || e.status === '偏弱').map((e) => e.element).join('、') || fav[0]}）往往对应身体需要养护的信号（如木主肝胆筋骨、火主心血睡眠、土主脾胃消化、金主呼吸皮肤、水主肾气代谢）。保持子时前静心入眠、餐食规律，胜过一切玄学符箓。`,
        actionableTips: [
          `工位与卧室微调：床头或主书桌宜避开横梁直压与门冲，在「${ELEMENT_DIRECTION_MAP[dm.favorableElements[0]]}」位保持整洁有光。`,
          `随身开运建议：服饰配色多用「${ELEMENT_COLOR_MAP[dm.favorableElements[0]]}」，可佩「${sun?.luckyCrystal ?? '沉香/黄水晶/白玉'}」定神助气。`,
        ],
      },
    ];

    return { sealTag, overallHeadline, dimensions };
  }

  // Astrology-only mode (either full birth chart or quick zodiac pick)
  const astro = astrology!;
  const s = astro.sunSign;
  const m = astro.moonSign;
  const r = astro.risingSign;
  const sealTag = r
    ? `太阳${s.name} · 月亮${m.name} · 上升${r.name}`
    : `${s.name} · ${s.element}象${s.modality}宫`;
  const overallHeadline = `${name}的星盘以「${s.name}」为太阳核心（守护星${s.ruler}），${
    astro.isQuickZodiacOnly
      ? `结合今日真实天象（太阳${astro.currentSkyHighlights.transitSunSign}、木星${astro.currentSkyHighlights.transitJupiterSign}、土星${astro.currentSkyHighlights.transitSaturnSign}），呈现出一张兼具爆发力与成长张力的近期与全维人生图谱。`
      : `月亮落「${m.name}」${r ? `、上升落「${r.name}」` : ''}，构成独特的“外在行动面具 × 内在情感潮汐”双核驱动。`
  }`;

  const dimensions: LifeDimensionSection[] = [
    {
      id: 'summary',
      title: '星盘总断与当下天象',
      subtitle: '三巨头落座 · 行星天象 · 整体气运',
      score: yearFortune.overallScore,
      badge: `${s.element}象 · ${s.ruler}守护`,
      evidenceTags: [
        `☉ 太阳${s.name}`,
        ...(astro.isQuickZodiacOnly ? [] : [`☽ 月亮${m.name}`]),
        ...(r ? [`↑ 上升${r.name}`] : []),
        `♃ 行运木星${astro.currentSkyHighlights.transitJupiterSign}`,
      ],
      headline: `太阳${s.name}奠定生命主旋律，当前木星落${astro.currentSkyHighlights.transitJupiterSign}开启新一轮课题`,
      content: `${s.coreTrait} ${astro.currentSkyHighlights.activeTriggers.join(' ')}${
        astro.aspects.length > 0
          ? ` 你本命盘中的核心相位「${astro.aspects[0].planetA}${astro.aspects[0].type}${astro.aspects[0].planetB}」更是长期推着你不断进化、打破平庸的内在发动机。`
          : ''
      }`,
      actionableTips: [
        `开运色与矿石：日常可多选用「${s.luckyColor}」，随身或案头配置「${s.luckyCrystal}」。`,
        `关键成长课题：${s.shadowWarning}`,
      ],
    },
    {
      id: 'personality',
      title: '性格灵魂与潜意识需求',
      subtitle: '太阳意志 · 月亮情绪 · 上升面具',
      score: 82,
      badge: s.keywords[0],
      evidenceTags: s.keywords,
      headline: `「${s.keywords.join(' · ')}」是你最鲜明的人格标签`,
      content: `${s.coreTrait} ${
        !astro.isQuickZodiacOnly && m.id !== s.id
          ? `由于你的月亮落在「${m.name}」，在熟悉的人面前你会流露出更接近${m.name}的一面：${m.coreTrait}`
          : `你的情感表达与外在意志高度一致，喜欢直来直去、不愿戴着虚伪面具生活。`
      }${r ? ` 上升「${r.name}」则让初次见面的人对你产生「${r.keywords.join('、')}」的第一印象，这正是你天然的社交护城河。` : ''}`,
      actionableTips: [
        `情绪充电方式：每周给自己保留 2 小时不被消息打扰的独处或美学体验时间。`,
        `自我觉察：${s.shadowWarning}`,
      ],
    },
    {
      id: 'career',
      title: '事业赛道与舞台定位',
      subtitle: '守护星赋能 · 天顶方向 · 变现长板',
      score: 80,
      badge: s.modality + '宫动能',
      evidenceTags: [`守护星 ${s.ruler}`, ...(astro.midheavenSign ? [`MC 天顶${astro.midheavenSign.name}`] : [])],
      headline: `${s.name}的事业腾飞公式：把「${s.keywords[1]}」做成别人无法复制的个人品牌`,
      content: `${s.careerTalent} ${
        astro.midheavenSign
          ? `你的天顶（MC）落在「${astro.midheavenSign.name}」，意味着社会公众成就与长期声望领域高度契合「${astro.midheavenSign.careerTalent}」。`
          : `在当前行运木星${astro.currentSkyHighlights.transitJupiterSign}与土星${astro.currentSkyHighlights.transitSaturnSign}的双重校准下，既要敢于提出新方案，也要把交付流程标准化。`
      }`,
      actionableTips: [
        `职场破局：主动承担能展现「${s.keywords[0]}」的关键项目，让成绩替你说话。`,
        `近期避坑：避免在土星压力相位期间因一时情绪裸辞，先骑驴找马做足筹码。`,
      ],
    },
    {
      id: 'wealth',
      title: '财富流动与资源配置',
      subtitle: '金钱态度 · 偏财机会 · 守财盲区',
      score: 77,
      badge: `${s.element}象聚财法`,
      evidenceTags: [`幸运数字 ${s.luckyNumber}`, `行运木星 ${astro.currentSkyHighlights.transitJupiterSign}`],
      headline: `${s.element}象星座的财富密码：先靠热情/专业开局，再靠纪律与复利守城`,
      content: `${
        s.element === '火' || s.element === '风'
          ? '你的赚钱敏锐度往往来自信息差、行动力与人脉势能，起势快、机会多，但花钱也容易为情绪、体验和人情买单。'
          : '你对财富的安全感来自实打实的积累与可控回报，擅长稳健配置与长期价值投资，只是有时容易因过度保守错过早期的优质风口。'
      } 近期行运星象提示，适合在主业之外梳理一条“低边际成本的技能副业或长期配置账户”，把偶然的好运沉淀为确定资产。`,
      actionableTips: [
        `财富仪式：将收入固定切出 20% 进入只进不出的储蓄/稳健配置账户。`,
        `贵人信号：多留意比你更擅长数字风控或资源对接的合作伙伴。`,
      ],
    },
    {
      id: 'love',
      title: '感情桃花与心动频率',
      subtitle: '情感模式 · 金星美学 · 近期桃花',
      score: 79,
      badge: `${s.name}恋爱情调`,
      evidenceTags: [`太阳${s.name}`, `月亮${m.name}`],
      headline: `${s.name}的亲密波长：既重现实诚意，也求灵魂同频`,
      content: `${s.loveStyle} ${
        astro.planets.find((p) => p.chineseName === '金星')
          ? `参看本命盘金星落「${astro.planets.find((p) => p.chineseName === '金星')?.signName}」，你在恋爱中对审美、氛围感与对方回应速度有着极高敏锐度。`
          : ''
      } 近期随着月相与内行星换座，单身者容易在兴趣社群、出行途中或朋友聚会中擦出火花；有伴侣者宜多安排一次短途微旅行或深度夜谈，重燃热恋仪式感。`,
      actionableTips: [
        `桃花建议：展现你真实舒展的状态，比刻意讨好更有致命吸引力。`,
        `关系提醒：别因为傲娇或怕受伤而口是心非。`,
      ],
    },
    {
      id: 'marriage',
      title: '婚姻关系与长久默契',
      subtitle: '长期伴侣画像 · 沟通节律',
      score: 78,
      badge: '灵魂共振型',
      evidenceTags: [`${s.modality}宫模式`, `守护星 ${s.ruler}`],
      headline: `长久婚姻的核心在于“既有共同奔赴的目标，又尊重各自灵魂的呼吸感”`,
      content: `无论星盘配置如何，进入长期婚姻关系后，${s.name}最需要的是一个能接住你核心需求（${s.keywords.join('、')}）的同盟者。${
        s.modality === '固定'
          ? '你一旦认定便非常长情护短，但吵架时也容易陷入谁也不肯先低头的僵局；'
          : s.modality === '开创'
            ? '你喜欢在关系中主动推动事情进展，记得多给伴侣留出消化和表态的时间；'
            : '你很需要新鲜的对话与共同成长感，一成不变的流水账生活最容易让你感到疲惫。'
      }`,
      actionableTips: [
        `相处秘诀：建立每周一次的“无手机家庭复盘/约会日”，把小情绪及时清零。`,
      ],
    },
    {
      id: 'family',
      title: '家庭亲缘与社交磁场',
      subtitle: '安全感来源 · 朋友圈层',
      score: 78,
      badge: '温情与边界并行',
      evidenceTags: [`月亮${m.name}`, `${s.element}象同频圈`],
      headline: `家是你的能量补给站，而非消耗场`,
      content: `月亮星座掌管原生家庭记忆与内心港湾。你的月亮在「${m.name}」，对家庭氛围的真挚与否极为敏感。在人际与亲情往来中，与同为「${
        s.element === '火' || s.element === '风' ? '风/火象' : '土/水象'
      }」特质的亲友沟通通常毫不费力，而面对完全相反特质的家人时，保持温柔而坚定的个人边界，反而能让彼此关系越来越好。`,
      actionableTips: [
        `空间清理：定期整理玄关与客厅角落，保持居家光线温和通透。`,
      ],
    },
    {
      id: 'fengshui_health',
      title: '开运风水上调与身心养护',
      subtitle: '幸运星物 · 空间色调 · 身心平衡',
      score: 80,
      badge: s.luckyCrystal,
      evidenceTags: [`幸运色 ${s.luckyColor}`, `晶石 ${s.luckyCrystal}`, `幸运数 ${s.luckyNumber}`],
      headline: `以「${s.luckyColor}」与「${s.luckyCrystal}」调频日常空间磁场`,
      content: `${s.name}所属「${s.element}」象能量偏盛时，身体容易在精神紧绷、睡眠节律或局部疲劳上发出提醒。建议在书桌或床头柜点缀「${s.luckyColor}」元素（如香薰、台灯、摆件或天然晶石「${s.luckyCrystal}」），帮助自己快速从外界喧嚣中抽离归位。`,
      actionableTips: [
        `每日仪式：睡前远离强蓝光 30 分钟，用温水泡脚或深呼吸调息。`,
      ],
    },
  ];

  return { sealTag, overallHeadline, dimensions };
}

export function generateLocalMasterReport(input: OracleInput): OracleFullReport {
  const bazi = input.mode === 'astrology' ? null : calculateBaziChart(input);
  const astrology = input.mode === 'bazi' ? null : calculateAstrologyChart(input);
  const recentFortunes = buildRecentFortunes(bazi, astrology);
  const rawPromptEvidence = buildEvidencePrompt(input, bazi, astrology, recentFortunes);
  const { sealTag, overallHeadline, dimensions } = buildLocalDimensions(
    input,
    bazi,
    astrology,
    recentFortunes,
  );

  return {
    id: input.id || `oracle_${Date.now()}`,
    createdAt: new Date().toISOString(),
    source: 'local-engine',
    input,
    bazi,
    astrology,
    recentFortunes,
    oracleSealTag: sealTag,
    overallHeadline,
    dimensions,
    rawPromptEvidence,
  };
}

function normalizeEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/chat/completions')) return trimmed;
  return `${trimmed}/chat/completions`;
}

const TRANSIENT_STATUS_CODES = new Set([429, 500, 502, 503, 504]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonObject(rawContent: string): string {
  const withoutFence = rawContent
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const firstBrace = withoutFence.indexOf('{');
  const lastBrace = withoutFence.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return withoutFence.slice(firstBrace, lastBrace + 1);
  }
  return withoutFence;
}

async function sendCompletionOnce(
  endpoint: string,
  apiKey: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
  temperature: number,
): Promise<{ ok: boolean; status: number; errText: string; data?: Record<string, unknown> }> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      messages,
    }),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    return { ok: false, status: response.status, errText };
  }
  const data = (await response.json()) as Record<string, unknown>;
  return { ok: true, status: response.status, errText: '', data };
}

async function postChatCompletionWithResilience(
  settings: AiSettings,
  messages: Array<{ role: string; content: string }>,
  temperature: number,
): Promise<{ data: Record<string, unknown>; actualModel: string }> {
  const endpoint = normalizeEndpoint(settings.baseUrl);
  const apiKey = settings.apiKey.trim();
  const primaryModel = settings.model.trim() || 'deepseek-chat';
  const retryDelays = [1200, 2600];

  let lastStatus = 0;
  let lastErr = '';

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    const res = await sendCompletionOnce(endpoint, apiKey, primaryModel, messages, temperature);
    if (res.ok && res.data) {
      return { data: res.data, actualModel: primaryModel };
    }
    lastStatus = res.status;
    lastErr = res.errText;
    if (!TRANSIENT_STATUS_CODES.has(res.status) || attempt === retryDelays.length) {
      break;
    }
    await sleep(retryDelays[attempt]);
  }

  // If Gemini hits persistent 503/429 capacity spike, try one alternate active model from user's live /models list
  if (
    TRANSIENT_STATUS_CODES.has(lastStatus) &&
    settings.baseUrl.includes('generativelanguage.googleapis.com')
  ) {
    try {
      const available = await fetchAvailableModels(settings);
      const alternate = available.find(
        (m) =>
          m !== primaryModel &&
          !m.includes('2.5') &&
          !m.includes('2.0') &&
          (m.includes('flash') || m.includes('lite') || m.includes('gemini-3') || m.includes('gemini-4')),
      );
      if (alternate) {
        const altRes = await sendCompletionOnce(endpoint, apiKey, alternate, messages, temperature);
        if (altRes.ok && altRes.data) {
          return { data: altRes.data, actualModel: alternate };
        }
      }
    } catch {
      // Ignore fallback discovery errors and surface primary error below
    }
  }

  const friendlyHint =
    lastStatus === 503 || lastStatus === 429
      ? '（上游模型当前瞬时请求拥堵，已自动重试仍排队，请稍等片刻再点「重试」或切换同系其他模型）'
      : '';
  throw new Error(`模型接口返回 ${lastStatus}: ${lastErr.slice(0, 140)}${friendlyHint}`);
}

/** Call OpenAI-compatible LLM endpoint with strict evidence-chain instructions. */
export async function enhanceReportWithAI(
  baseReport: OracleFullReport,
  settings: AiSettings,
): Promise<OracleFullReport> {
  if (!settings.enabled || !settings.apiKey.trim() || !settings.baseUrl.trim()) {
    return baseReport;
  }

  const systemPrompt = `你是一位通晓《子平真诠》《穷通宝鉴》《紫微斗数全书》与西方现代占星学的东方新中式命理宗师「玄机先生」。
你必须严格遵守以下铁律：
1. 绝对不得自行重算、推翻或篡改输入中提供的四柱干支、十神、旺衰、喜用神、紫微主星、大运流年和行星落座，所有事实一律以【硬证据】为准。
2. 论断风格：先出清晰直截的核心结论，随后立即引用具体的柱位、十神、干支合冲、神煞或星座相位作依据；既有古雅书卷质感，又务必给出贴近现代职场、财富、感情与风水的可执行建议；严禁封建恐吓或制造焦虑。
3. 必须严格返回合法 JSON 对象（不要用 markdown 代码块包裹或多余解释），字段如下：
{
  "oracleSealTag": "6-12字的批命印章短语",
  "overallHeadline": "80-130字的总断金句",
  "dimensions": {
    "summary": { "headline": "...", "content": "200字左右深度解析", "actionableTips": ["建议1", "建议2"] },
    "personality": { "headline": "...", "content": "...", "actionableTips": ["...", "..."] },
    "career": { "headline": "...", "content": "...", "actionableTips": ["...", "..."] },
    "wealth": { "headline": "...", "content": "...", "actionableTips": ["...", "..."] },
    "love": { "headline": "...", "content": "...", "actionableTips": ["...", "..."] },
    "marriage": { "headline": "...", "content": "...", "actionableTips": ["...", "..."] },
    "family": { "headline": "...", "content": "...", "actionableTips": ["...", "..."] },
    "fengshui_health": { "headline": "...", "content": "...", "actionableTips": ["...", "..."] }
  }
}`;

  const { data, actualModel } = await postChatCompletionWithResilience(
    settings,
    [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `请基于以下真实排盘与天文星历硬证据，为缘主撰写全景命理与运势深解 JSON：\n\n${baseReport.rawPromptEvidence}`,
      },
    ],
    0.7,
  );

  const choices = data?.choices as Array<{ message?: { content?: string } }> | undefined;
  const rawContent: string = choices?.[0]?.message?.content ?? '';
  const cleaned = extractJsonObject(rawContent);

  const parsed = JSON.parse(cleaned) as {
    oracleSealTag?: string;
    overallHeadline?: string;
    dimensions?: Record<
      string,
      { headline?: string; content?: string; actionableTips?: string[] }
    >;
  };

  const mergedDimensions = baseReport.dimensions.map((sec) => {
    const aiSec = parsed.dimensions?.[sec.id];
    if (!aiSec) return sec;
    return {
      ...sec,
      headline: aiSec.headline?.trim() || sec.headline,
      content: aiSec.content?.trim() || sec.content,
      actionableTips:
        Array.isArray(aiSec.actionableTips) && aiSec.actionableTips.length > 0
          ? aiSec.actionableTips
          : sec.actionableTips,
    };
  });

  return {
    ...baseReport,
    source: 'ai-enhanced',
    modelName: actualModel,
    oracleSealTag: parsed.oracleSealTag?.trim() || baseReport.oracleSealTag,
    overallHeadline: parsed.overallHeadline?.trim() || baseReport.overallHeadline,
    dimensions: mergedDimensions,
  };
}

export async function askOracleMaster(
  question: string,
  report: OracleFullReport,
  history: ChatMessage[],
  settings: AiSettings,
): Promise<string> {
  if (settings.enabled && settings.apiKey.trim() && settings.baseUrl.trim()) {
    const { data } = await postChatCompletionWithResilience(
      settings,
      [
        {
          role: 'system',
          content: `你是东方新中式命理宗师「玄机先生」。请严格依据下方缘主的【真实排盘硬证据】回答追问，绝不篡改干支或星座数据；回答需“先出结论，再引用柱位/十神/流年/星位证据”，条理清晰、温暖笃定且给出具体行动建议。\n\n${report.rawPromptEvidence}`,
        },
        ...history.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        { role: 'user', content: question },
      ],
      0.72,
    );
    const choices = data?.choices as Array<{ message?: { content?: string } }> | undefined;
    const reply: string = choices?.[0]?.message?.content ?? '';
    if (reply.trim()) return reply.trim();
  }

  // Smart deterministic fallback anchored on user's real chart facts
  const q = question.trim();
  const bazi = report.bazi;
  const astro = report.astrology;
  const currentYear = new Date().getFullYear();
  const yearPoint = bazi?.lifeKLine.find((p) => p.year === currentYear);
  const nextYearPoint = bazi?.lifeKLine.find((p) => p.year === currentYear + 1);
  const fav = bazi?.dayMaster.favorableElements ?? ['火', '木'];

  if (q.includes('工作') || q.includes('跳槽') || q.includes('创业') || q.includes('事业')) {
    return bazi
      ? `【结论：先稳底盘、借喜用之势再跃迁】\n\n依据你的命盘：日主「${bazi.dayMaster.stem}${bazi.dayMaster.element}」（${bazi.dayMaster.strengthLevel}），喜用神为「${fav.join('、')}」，当前流年「${yearPoint?.ganZhi ?? ''}」（主星${yearPoint?.tenStar ?? ''}，评分 ${yearPoint?.score ?? 75}）与明年「${nextYearPoint?.ganZhi ?? ''}」（主星${nextYearPoint?.tenStar ?? ''}，评分 ${nextYearPoint?.score ?? 75}）呈「${(nextYearPoint?.score ?? 75) >= (yearPoint?.score ?? 75) ? '稳步上扬' : '以守蓄势'}」态势。\n\n• 若你打算跳槽或跨界，优先投向五行属「${fav[0]}」或地理朝「${ELEMENT_DIRECTION_MAP[fav[0]]}」的平台；\n• 若想创业，建议采取“轻资产试跑 + 主业现金流托底”，切忌在未验证客户前重金压货。\n\n（提示：点击右上角「本地预置 AI 接口」填入 DeepSeek/OpenAI Key，即可由大模型针对你的盘面做更细颗粒度推理。）`
      : `【结论：${astro?.sunSign.name ?? ''}宜发挥核心长板，先建立专业壁垒】\n\n你太阳落在${astro?.sunSign.name ?? ''}（${astro?.sunSign.careerTalent ?? ''}），近期行运木星过境${astro?.currentSkyHighlights.transitJupiterSign ?? ''}提供扩张机会，土星在${astro?.currentSkyHighlights.transitSaturnSign ?? ''}要求方案扎实落地。跳槽或转行前，建议先确保手里有明确作品集或 6 个月以上备用金。`;
  }

  if (q.includes('感情') || q.includes('桃花') || q.includes('正缘') || q.includes('婚姻')) {
    const dayBranch = bazi?.pillars[2].earthBranch ?? '';
    return bazi
      ? `【结论：你的正缘看重精神同频与现实担当，遇合流年最易定局】\n\n你日柱为「${bazi.pillars[2].ganZhi}」，夫妻宫「${dayBranch}」内藏「${bazi.pillars[2].hiddenStems.map((h) => `${h.stem}(${h.tenStar})`).join('、')}」${bazi.ziweiSummary?.spouseStars.length ? `，参看紫微夫妻宫见【${bazi.ziweiSummary.spouseStars.join('、')}】` : ''}。未来几年中，凡流年地支助旺你的喜用神「${fav.join('、')}」或与「${dayBranch}」相合之年，都是脱单或走入实质婚姻的好时机。\n\n日常可多留意性格温暖、带「${fav[0]}」元素特质的对象，少在内耗型暧昧里消耗精力。`
      : `【结论：${astro?.sunSign.name ?? ''}在感情中最忌将就，灵魂同频才最长久】\n\n${astro?.sunSign.loveStyle ?? ''} 目前行运月亮在${astro?.currentSkyHighlights.transitMoonSign ?? ''}，建议把社交重心放到兴趣同好或线下深度活动中，遇到愿意用行动兑现承诺的人可多给一点耐心。`;
  }

  if (q.includes('风水') || q.includes('工位') || q.includes('卧室') || q.includes('财')) {
    return bazi
      ? `【结论：居家与工位围绕“补益${fav[0]}气”微调，即能见效】\n\n你的命局喜用神为「${fav.join('、')}」，今日财神位在「${bazi.almanacToday.wealthDirection}」，日常长期吉利方位在「${ELEMENT_DIRECTION_MAP[fav[0]]}」。\n\n• 空间布局：${ELEMENT_FENGSHUI_MAP[fav[0]]}\n• 开运色与器物：多用「${ELEMENT_COLOR_MAP[fav[0]]}」点缀桌面或贴身用品${astro ? `，可搭配「${astro.sunSign.luckyCrystal}」` : ''}。\n• 第一原则：保持玄关、书桌与财位明亮无杂物堆积，气顺则财顺。`
      : `【结论：借助${astro?.sunSign.luckyColor ?? '鎏金暖色'}与${astro?.sunSign.luckyCrystal ?? '天然晶石'}稳定个人磁场】\n\n保持书桌与床头整洁采光充足，可在常用办公区摆放「${astro?.sunSign.luckyCrystal ?? '黄水晶'}」助运。`;
  }

  return `已依据你的排盘证据（${report.oracleSealTag}）为你锚定当前运势：\n\n• 近期关键：${report.recentFortunes[0].summary}\n• 流年提示：${yearPoint ? `${yearPoint.year}（${yearPoint.ganZhi}年，评分 ${yearPoint.score}）属于「${yearPoint.tag}」窗口` : report.recentFortunes[3].summary}\n• 实操建议：${bazi ? `顺应喜用神「${fav.join('、')}」，多往「${ELEMENT_DIRECTION_MAP[fav[0]]}」方向或相关领域发力；` : ''}${astro ? `结合${astro.sunSign.name}天赋，${astro.sunSign.shadowWarning}` : ''}\n\n💡 当前处于本地玄机引擎模式；若在右上角「本地预置 AI 接口」配置好 API Key，可对“${q}”进行更深入的定制推理。`;
}

function normalizeModelsEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/chat/completions')) {
    return trimmed.replace(/\/chat\/completions$/, '/models');
  }
  if (trimmed.endsWith('/models')) return trimmed;
  return `${trimmed}/models`;
}

export async function fetchAvailableModels(settings: AiSettings): Promise<string[]> {
  const response = await fetch(normalizeModelsEndpoint(settings.baseUrl), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`HTTP ${response.status}: ${errText.slice(0, 140)}`);
  }
  const data = (await response.json()) as { data?: Array<{ id?: string }> };
  const ids = (data?.data ?? [])
    .map((m) => (m.id ?? '').replace(/^models\//, '').trim())
    .filter((id) => id.length > 0 && !id.includes('embedding') && !id.includes('imagen') && !id.includes('veo'));
  return Array.from(new Set(ids));
}

export async function testAiConnection(settings: AiSettings): Promise<string> {
  const response = await fetch(normalizeEndpoint(settings.baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: settings.model.trim() || 'deepseek-chat',
      max_tokens: 512,
      messages: [{ role: 'user', content: '请只回复四个字：玄机已连通' }],
    }),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`HTTP ${response.status}: ${errText.slice(0, 160)}`);
  }
  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || '连接成功';
}

/* -------------------------------------------------------------------------- */
/*                       Synastry (双人合盘) Service Layer                      */
/* -------------------------------------------------------------------------- */

const RELATION_LABEL: Record<SynastryRelationType, string> = {
  love: '恋爱 / 婚姻合盘',
  business: '事业 / 创业搭档',
  family: '家庭 / 亲友相处',
};

function buildSynastryEvidencePrompt(
  metrics: ReturnType<typeof computeSynastryMetrics>,
): string {
  const {
    personA,
    personB,
    baziA,
    baziB,
    astroA,
    astroB,
    baziHighlights,
    mutualTenGods,
    todaySync,
    auspiciousDays,
    astroHighlights,
    fengShuiHarmony,
    subScores,
    overallScore,
    dualTimeline,
  } = metrics;
  const nameA = personA.name || '甲方';
  const nameB = personB.name || '乙方';
  const lines: string[] = [];

  lines.push(`【合盘关系场景】${RELATION_LABEL[metrics.relationType]} | 综合契合度：${overallScore}/100`);
  lines.push(`- 维度基线：情感共鸣 ${subScores.emotion} | 沟通同频 ${subScores.communication} | 事业财运 ${subScores.careerWealth} | 风水协同 ${subScores.fengShuiSync} | 长久稳固 ${subScores.longTerm}`);

  lines.push(`\n【甲方（${nameA}）硬证据】`);
  if (baziA) {
    lines.push(`- 四柱：${baziA.pillars.map((p) => `${p.label}${p.ganZhi}(${p.tenStar})`).join(' ')} | 日主：${baziA.dayMaster.stem}${baziA.dayMaster.element}(${baziA.dayMaster.strengthLevel}) | 喜用：${baziA.dayMaster.favorableElements.join('、')}`);
  }
  lines.push(`- 星盘：太阳${astroA.sunSign.name} | 月亮${astroA.moonSign.name}${astroA.risingSign ? ` | 上升${astroA.risingSign.name}` : ''}`);

  lines.push(`\n【乙方（${nameB}）硬证据】`);
  if (baziB) {
    lines.push(`- 四柱：${baziB.pillars.map((p) => `${p.label}${p.ganZhi}(${p.tenStar})`).join(' ')} | 日主：${baziB.dayMaster.stem}${baziB.dayMaster.element}(${baziB.dayMaster.strengthLevel}) | 喜用：${baziB.dayMaster.favorableElements.join('、')}`);
  }
  lines.push(`- 星盘：太阳${astroB.sunSign.name} | 月亮${astroB.moonSign.name}${astroB.risingSign ? ` | 上升${astroB.risingSign.name}` : ''}`);

  lines.push(`\n【双人八字对比硬证据】`);
  lines.push(`- 五行互补：${baziHighlights.elementComplementNotes.join('；')}`);
  lines.push(`- 天干合化：${baziHighlights.stemInteractions.join('；')}`);
  lines.push(`- 地支合冲：${baziHighlights.branchInteractions.join('；')}`);
  lines.push(`- 贵人互助：${baziHighlights.nobleHelpNotes.join('；')}`);
  if (mutualTenGods) {
    lines.push(`- 互为十神：${mutualTenGods.aToBNote} ${mutualTenGods.bToANote}`);
    lines.push(`- 紫微双盘：${mutualTenGods.ziweiCrossNote}`);
  }
  lines.push(`- 通关五行：${baziHighlights.bridgeElement}（共同幸运色：${fengShuiHarmony.sharedColor}，调和吉位：${fengShuiHarmony.sharedDirection}）`);

  lines.push(`\n【双人星盘跨盘相位】`);
  lines.push(`- ${astroHighlights.elementSyncNote}`);
  if (astroHighlights.crossAspects.length > 0) {
    lines.push(`- 关键相位：${astroHighlights.crossAspects.map((a) => a.label).join('、')}`);
  }

  lines.push(`\n【今日默契与未来30天良辰吉日】`);
  lines.push(`- 今日（${todaySync.dateText} ${todaySync.ganZhiDay}）：默契度 ${todaySync.moodScore} 分；${todaySync.summary}`);
  lines.push(
    `- 精选吉日：${auspiciousDays.map((d) => `${d.solarDate}(${d.lunarDate}/${d.ganZhi}/${d.reason})`).join('；')}`,
  );

  lines.push(`\n【近五年双人流年共振】`);
  lines.push(
    dualTimeline
      .slice(2, 7)
      .map((t) => `${t.year}(${t.ganZhi}:${nameA}${t.scoreA}/${nameB}${t.scoreB}/${t.combinedTag})`)
      .join(' → '),
  );

  return lines.join('\n');
}

export function generateLocalSynastryReport(
  personA: OracleInput,
  personB: OracleInput,
  relationType: SynastryRelationType,
): SynastryReport {
  const metrics = computeSynastryMetrics(personA, personB, relationType);
  const rawPromptEvidence = buildSynastryEvidencePrompt(metrics);

  const nameA = personA.name || '甲方';
  const nameB = personB.name || '乙方';
  const { baziA, baziB, astroA, astroB, baziHighlights, astroHighlights, fengShuiHarmony, overallScore, subScores, dualTimeline } = metrics;

  const sealTag =
    overallScore >= 85
      ? `天作互补 · ${baziHighlights.bridgeElement}气通关`
      : overallScore >= 75
        ? `刚柔相济 · 互扶成局`
        : `差异互补 · 以${baziHighlights.bridgeElement}化合`;

  const headline = `${nameA}（${baziA ? `${baziA.dayMaster.stem}${baziA.dayMaster.element} · ` : ''}${astroA.sunSign.name}）与${nameB}（${baziB ? `${baziB.dayMaster.stem}${baziB.dayMaster.element} · ` : ''}${astroB.sunSign.name}）在「${RELATION_LABEL[relationType]}」维度综合契合度为 ${overallScore} 分；属于“${
    baziHighlights.elementComplementNotes[0]?.includes('补')
      ? '先天气场互补、越相处越显助力'
      : '各自独立鲜明、借助共同目标与空间调和能走得更远'
  }”的组合。`;

  const topYears = [...dualTimeline]
    .filter((t) => t.year >= new Date().getFullYear())
    .sort((x, y) => x.scoreA + x.scoreB - (y.scoreA + y.scoreB))
    .reverse()
    .slice(0, 3);

  const dimensions: SynastryDimensionSection[] = [
    {
      id: 'overview',
      title: '双人关系总断与气象基调',
      subtitle: '五行互补 · 日主合冲 · 整体走势',
      badge: `${overallScore}分 · ${sealTag.split('·')[0].trim()}`,
      evidenceTags: [
        baziA ? `${nameA} ${baziA.dayMaster.stem}${baziA.dayMaster.element}` : `${nameA} ${astroA.sunSign.name}`,
        baziB ? `${nameB} ${baziB.dayMaster.stem}${baziB.dayMaster.element}` : `${nameB} ${astroB.sunSign.name}`,
        `通关五行 ${baziHighlights.bridgeElement}`,
      ],
      headline: `${RELATION_LABEL[relationType]}核心定位：${baziHighlights.stemInteractions[0] ?? astroHighlights.elementSyncNote}`,
      content: `${baziHighlights.elementComplementNotes.join('。')}。${baziHighlights.branchInteractions.join('；')}。综合来看，你们之间既有先天的吸引力，也有清晰的协作边界；${
        relationType === 'love'
          ? '感情中只要守住“小事不翻旧账、大事商量落盘”的节奏，长久稳定性颇高。'
          : relationType === 'business'
            ? '事业合作最怕权责模糊，只要前端把分工与分润写明，一人主外破局、一人守内风控，效率远超单打独斗。'
            : '亲友家人相处讲究“一碗汤的温度”，保留各自习惯与生活边界反而更亲近。'
      }`,
      actionableTips: [
        `关系保鲜锚点：多围绕共同喜欢的「${baziHighlights.bridgeElement}」属活动或环境建立仪式感。`,
        `关键助力：${baziHighlights.nobleHelpNotes[0]}`,
      ],
    },
    {
      id: 'communication',
      title: '性格碰撞与沟通频率',
      subtitle: '水星同频 · 日干交互 · 避雷清单',
      badge: `沟通指数 ${subScores.communication}`,
      evidenceTags: [
        `${astroA.sunSign.element}象 × ${astroB.sunSign.element}象`,
        ...(astroHighlights.crossAspects.slice(0, 2).map((a) => a.label)),
      ],
      headline: astroHighlights.elementSyncNote,
      content: `${
        astroHighlights.crossAspects.length > 0
          ? `从西方跨盘相位看：${astroHighlights.crossAspects.slice(0, 3).map((a) => a.meaning).join('；')}。`
          : `从太阳四象看，${astroA.sunSign.name}偏重「${astroA.sunSign.keywords[0]}」，而${astroB.sunSign.name}重在「${astroB.sunSign.keywords[0]}」。`
      } 在日常沟通中，最有效的方式是“先给情绪确认或核心结论，再展开细节讨论”，避免一方急着给方案、另一方其实只想先被听见。`,
      actionableTips: [
        `发生分歧时：先暂停 15 分钟冷却火气，再各自用“我需要的是……”替代指责句式。`,
        `决策分工：直觉拍板交给气势更果决的一方，细节校验交给更细腻稳健的一方。`,
      ],
    },
    {
      id: 'emotion_attraction',
      title: '情感牵引与日常相处模式',
      subtitle: '夫妻/内宫合冲 · 金星火星 · 月亮安抚',
      badge: `共鸣指数 ${subScores.emotion}`,
      evidenceTags: [
        ...(baziA ? [`${nameA}日支 ${baziA.pillars[2].earthBranch}`] : []),
        ...(baziB ? [`${nameB}日支 ${baziB.pillars[2].earthBranch}`] : []),
        `月亮 ${astroA.moonSign.name}×${astroB.moonSign.name}`,
      ],
      headline: `月亮${astroA.moonSign.name}遇上月亮${astroB.moonSign.name}，决定了你们关起门来相处舒不舒服`,
      content: `${baziHighlights.branchInteractions[0] ?? ''}。在私密相处层面，${nameA}的月亮在「${astroA.moonSign.name}」（重${astroA.moonSign.keywords[0]}），${nameB}的月亮在「${astroB.moonSign.name}」（重${astroB.moonSign.keywords[0]}）。${
        relationType === 'love'
          ? '两人既能分享生活中的烟火气，也能在精神深处互相打气；遇到彼此情绪低潮时，静静陪伴往往比讲大道理更管用。'
          : '日常共事或同住时，彼此都能敏锐察觉对方的状态起伏，只要避免把外部工作焦虑带进私人交流就非常顺畅。'
      }`,
      actionableTips: [
        `情绪充电：每两周安排一次完全脱离琐事的散步、看展或美食聚会，重塑新鲜感。`,
      ],
    },
    {
      id: 'career_wealth',
      title: '事业协同与双人聚财格局',
      subtitle: '财官互补 · 贵人互旺 · 合作避坑',
      badge: `财业指数 ${subScores.careerWealth}`,
      evidenceTags: [
        ...baziHighlights.nobleHelpNotes.slice(0, 1),
        `合盘财业 ${subScores.careerWealth}分`,
      ],
      headline: `二人合局属于「${subScores.careerWealth >= 80 ? '彼此旺财、越合伙资源越厚' : '各有所长、先明确分工再求共赢'}」`,
      content: `${baziHighlights.nobleHelpNotes.join('；')}。当两人共同面对商业决策、买房投资或家庭大额开支时，${
        baziA && baziB
          ? `${nameA}擅长借助「${baziA.dayMaster.favorableElements[0]}」领域打开局面，${nameB}则更适合在「${baziB.dayMaster.favorableElements[0]}」赛道或稳健收口环节护航。`
          : '一攻一守的节奏比两人都同时冒险更安全。'
      } 记住一条黄金铁律：凡涉及大额共同资产或合伙协议，账目透明、白纸黑字反而能保住感情与长久信任。`,
      actionableTips: [
        `共同聚财方式：建立“共同梦想基金 + 各自独立自由账户”，既有绑定感又不失体面自由。`,
      ],
    },
    {
      id: 'fengshui_cohabit',
      title: '双人风水方位与空间调和方案',
      subtitle: '通关五行 · 居家床位 · 工位协作',
      badge: `通关「${fengShuiHarmony.bridgeElement}」`,
      evidenceTags: [
        `${nameA}吉位 ${fengShuiHarmony.personADirection}`,
        `${nameB}吉位 ${fengShuiHarmony.personBDirection}`,
        `共同吉位 ${fengShuiHarmony.sharedDirection}`,
      ],
      headline: `用「${fengShuiHarmony.bridgeElement}」五行与「${fengShuiHarmony.sharedColor}」软装作媒介，化解双人方位差异`,
      content: `${fengShuiHarmony.homeAdvice} ${fengShuiHarmony.officeAdvice}`,
      actionableTips: [
        `空间色彩：客厅与主卧可点缀「${fengShuiHarmony.sharedColor}」，避免大面积使用同时克制双方喜用神的颜色。`,
        `共同开运物：书房或客厅「${fengShuiHarmony.sharedDirection}」位保持明亮整洁，摆放属「${fengShuiHarmony.bridgeElement}」的器物或绿植/晶石。`,
      ],
    },
    {
      id: 'timeline_future',
      title: '未来流年共舞与节点规划',
      subtitle: '双人走势叠加 · 同频高峰年 · 托底节奏',
      badge: `长久稳固 ${subScores.longTerm}`,
      evidenceTags: topYears.map((t) => `${t.year}(${t.ganZhi})`),
      headline: `未来最易同频起势的高光年份：${topYears.map((t) => `${t.year}年`).join('、')}`,
      content: `把两人的流年曲线叠在一起观察，可以清晰看到彼此运气交替托底的妙处：在 ${topYears
        .map((t) => `${t.year}（${t.ganZhi}年，${t.combinedTag}）`)
        .join('、')} 这几个窗口，双方能量共振明显走强，非常适合合力推动置业、婚嫁、深造或联合项目落地。而在遇到「一强托底」年份时，走旺的一方多担待、多输出正向情绪，走低的一方则顺势做减法休养生息，关系便能稳如磐石。`,
      actionableTips: [
        `近期年度策略：${dualTimeline[2]?.note ?? ''}`,
      ],
    },
  ];

  return {
    ...metrics,
    id: `syn_${Date.now()}`,
    createdAt: new Date().toISOString(),
    source: 'local-engine',
    sealTag,
    headline,
    dimensions,
    rawPromptEvidence,
  };
}

export async function enhanceSynastryWithAI(
  baseReport: SynastryReport,
  settings: AiSettings,
): Promise<SynastryReport> {
  if (!settings.enabled || !settings.apiKey.trim() || !settings.baseUrl.trim()) {
    return baseReport;
  }

  const systemPrompt = `你是一位兼通东方《子平真诠》《合婚古法》与西方占星合盘（Synastry）的命理宗师「玄机先生」。
你必须严格遵守以下铁律：
1. 绝不得篡改或重算输入中提供的双方四柱、十神、喜用神、通关五行、星盘落座、跨盘相位与流年评分，所有结论必须以【硬证据】为基准。
2. 风格：先出直截了当的合盘结论，再引用双方具体的干支合冲、互补五行或星盘相位作证；针对「${RELATION_LABEL[baseReport.relationType]}」给出可落地的相处、财务与风水空间调整建议，严禁制造恐慌或拆散式恐吓。
3. 必须严格返回合法 JSON 对象（不要用多余文字包裹），结构如下：
{
  "sealTag": "6-12字合盘批语印章",
  "headline": "80-130字双人合盘总断",
  "dimensions": {
    "overview": { "headline": "...", "content": "200字左右深度合断", "actionableTips": ["建议1", "建议2"] },
    "communication": { "headline": "...", "content": "...", "actionableTips": ["..."] },
    "emotion_attraction": { "headline": "...", "content": "...", "actionableTips": ["..."] },
    "career_wealth": { "headline": "...", "content": "...", "actionableTips": ["..."] },
    "fengshui_cohabit": { "headline": "...", "content": "...", "actionableTips": ["..."] },
    "timeline_future": { "headline": "...", "content": "...", "actionableTips": ["..."] }
  }
}`;

  const { data, actualModel } = await postChatCompletionWithResilience(
    settings,
    [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `请基于以下双人排盘对比硬证据，为二人撰写深度合盘全书 JSON：\n\n${baseReport.rawPromptEvidence}`,
      },
    ],
    0.7,
  );

  const choices = data?.choices as Array<{ message?: { content?: string } }> | undefined;
  const rawContent: string = choices?.[0]?.message?.content ?? '';
  const cleaned = extractJsonObject(rawContent);
  const parsed = JSON.parse(cleaned) as {
    sealTag?: string;
    headline?: string;
    dimensions?: Record<string, { headline?: string; content?: string; actionableTips?: string[] }>;
  };

  const mergedDimensions = baseReport.dimensions.map((sec) => {
    const aiSec = parsed.dimensions?.[sec.id];
    if (!aiSec) return sec;
    return {
      ...sec,
      headline: aiSec.headline?.trim() || sec.headline,
      content: aiSec.content?.trim() || sec.content,
      actionableTips:
        Array.isArray(aiSec.actionableTips) && aiSec.actionableTips.length > 0
          ? aiSec.actionableTips
          : sec.actionableTips,
    };
  });

  return {
    ...baseReport,
    source: 'ai-enhanced',
    modelName: actualModel,
    sealTag: parsed.sealTag?.trim() || baseReport.sealTag,
    headline: parsed.headline?.trim() || baseReport.headline,
    dimensions: mergedDimensions,
  };
}

export async function askSynastryMaster(
  question: string,
  report: SynastryReport,
  history: ChatMessage[],
  settings: AiSettings,
): Promise<string> {
  if (settings.enabled && settings.apiKey.trim() && settings.baseUrl.trim()) {
    const { data } = await postChatCompletionWithResilience(
      settings,
      [
        {
          role: 'system',
          content: `你是东方新中式命理宗师「玄机先生」。请严格依据下方双人的【真实合盘硬证据】回答追问，不篡改排盘事实；回答需“先给结论，再摆双方命盘/星盘/风水依据”，给出温暖笃定且可执行的建议。\n\n${report.rawPromptEvidence}`,
        },
        ...history.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        { role: 'user', content: question },
      ],
      0.72,
    );
    const choices = data?.choices as Array<{ message?: { content?: string } }> | undefined;
    const reply: string = choices?.[0]?.message?.content ?? '';
    if (reply.trim()) return reply.trim();
  }

  const nameA = report.personA.name || '甲方';
  const nameB = report.personB.name || '乙方';
  const q = question.trim();
  const topYear = report.dualTimeline.find((t) => t.year >= new Date().getFullYear() && t.combinedTag === '双星同辉') ?? report.dualTimeline[2];

  if (q.includes('吉日') || q.includes('约会') || q.includes('签约') || q.includes('见家长') || q.includes('哪天')) {
    return `【结论：未来 30 天内有 ${report.auspiciousDays.length} 天最适合你们共同推进要事】\n\n以下吉日已按老黄历宜忌、避开双方日支冲克，并优先匹配双方喜用神精筛而出：\n\n${report.auspiciousDays
      .map((d, i) => `${i + 1}. ${d.solarDate}（${d.lunarDate} · ${d.weekName} · ${d.ganZhi}，契合 ${d.score}分）：${d.reason}；宜 ${d.tags.join('、')}`)
      .join('\n')}\n\n• 今日提醒：${report.todaySync.summary}`;
  }

  if (q.includes('十神') || q.includes('紫微') || q.includes('眼中') || q.includes('关系')) {
    if (report.mutualTenGods) {
      return `【结论：双方互为十神与紫微主星呈现清晰的互补牵引】\n\n• ${report.mutualTenGods.aToBNote}\n• ${report.mutualTenGods.bToANote}\n• ${report.mutualTenGods.ziweiCrossNote}\n\n把握互相欣赏的十神特质，就能少消耗、多赋能。`;
    }
  }

  if (q.includes('风水') || q.includes('住') || q.includes('办公') || q.includes('床') || q.includes('方位')) {
    return `【结论：以「${report.fengShuiHarmony.bridgeElement}」居中调和，兼顾各自财位最稳】\n\n${nameA}吉利方位在「${report.fengShuiHarmony.personADirection}」，${nameB}吉利方位在「${report.fengShuiHarmony.personBDirection}」。\n\n• 共同居家：${report.fengShuiHarmony.homeAdvice}\n• 办公协作：${report.fengShuiHarmony.officeAdvice}\n• 开运配色：多使用「${report.fengShuiHarmony.sharedColor}」系软装作为两人气场的桥梁。`;
  }

  if (q.includes('结婚') || q.includes('合伙') || q.includes('今年') || q.includes('明年') || q.includes('合适')) {
    return `【结论：当前合盘综合评分 ${report.overallScore}/100，把握共振窗口即可稳步推进】\n\n依据对比证据：${report.baziHighlights.elementComplementNotes[0]}；${report.baziHighlights.branchInteractions[0]}\n\n• 流年节点：${topYear ? `「${topYear.year}（${topYear.ganZhi}年）」属于两人「${topYear.combinedTag}」窗口（${nameA} ${topYear.scoreA}分 / ${nameB} ${topYear.scoreB}分），非常利于定局大事。` : '近两年两人运势整体平稳，适合循序推进。'}\n• 建议动作：先统一目标与权责边界，大事提前半年筹备落地。`;
  }

  return `已依据你们的双人合盘证据（${report.sealTag} · 契合度 ${report.overallScore}分）为你推演：\n\n• 互补核心：${report.baziHighlights.elementComplementNotes[0]}\n• 沟通与相处：${report.astroHighlights.elementSyncNote}\n• 风水借力：共同宜朝「${report.fengShuiHarmony.sharedDirection}」，搭配「${report.fengShuiHarmony.sharedColor}」增强双人运势共振。\n\n💡 当前处于本地玄机规则引擎；若在右上角配置好 API Key，可对“${q}”展开更细致的双人推演。`;
}
