import { SixtyCycleYear } from 'tyme4ts';
import type {
  AstrologyChartData,
  BaziChartData,
  DualTimelinePoint,
  FiveElement,
  OracleInput,
  SynastryRelationType,
  SynastryReport,
} from '../types/oracle';
import { calculateAstrologyChart } from './astrologyEngine';
import { calculateBaziChart } from './baziEngine';

const DIRECTION_BY_ELEMENT: Record<FiveElement, string> = {
  木: '正东 / 东南',
  火: '正南',
  土: '西南 / 东北 / 中宫',
  金: '正西 / 西北',
  水: '正北',
};

const COLOR_BY_ELEMENT: Record<FiveElement, string> = {
  木: '翠竹青 / 墨玉绿',
  火: '朱砂红 / 琥珀金',
  土: '鎏金黄 / 沉香棕',
  金: '月白银 / 香槟金',
  水: '玄墨黑 / 黛海蓝',
};

const ELEMENT_BRIDGE_TABLE: Record<string, FiveElement> = {
  木土: '火',
  土木: '火',
  火金: '土',
  金火: '土',
  土水: '金',
  水土: '金',
  金木: '水',
  木金: '水',
  水火: '木',
  火水: '木',
};

const STEM_COMBINE_PAIRS: Record<string, string> = {
  甲己: '甲己合化土（中正笃实，价值观契合度高）',
  己甲: '甲己合化土（中正笃实，价值观契合度高）',
  乙庚: '乙庚合化金（刚柔相济，互补决断）',
  庚乙: '乙庚合化金（刚柔相济，互补决断）',
  丙辛: '丙辛合化水（灵动默契，互相吸引）',
  辛丙: '丙辛合化水（灵动默契，互相吸引）',
  丁壬: '丁壬合化木（温情生发，情感联结深）',
  壬丁: '丁壬合化木（温情生发，情感联结深）',
  戊癸: '戊癸合化火（外静内热，现实与灵性呼应）',
  癸戊: '戊癸合化火（外静内热，现实与灵性呼应）',
};

const BRANCH_COMBINE_MAP: Record<string, string> = {
  子丑: '子丑六合土',
  丑子: '子丑六合土',
  寅亥: '寅亥六合木',
  亥寅: '寅亥六合木',
  卯戌: '卯戌六合火',
  戌卯: '卯戌六合火',
  辰酉: '辰酉六合金',
  酉辰: '辰酉六合金',
  巳申: '巳申六合水',
  申巳: '巳申六合水',
  午未: '午未六合火土',
  未午: '午未六合火土',
};

const BRANCH_CLASH_MAP: Record<string, string> = {
  子午: '子午相冲',
  午子: '子午相冲',
  丑未: '丑未相冲',
  未丑: '丑未相冲',
  寅申: '寅申相冲',
  申寅: '寅申相冲',
  卯酉: '卯酉相冲',
  酉卯: '卯酉相冲',
  辰戌: '辰戌相冲',
  戌辰: '辰戌相冲',
  巳亥: '巳亥相冲',
  亥巳: '巳亥相冲',
};

const BRANCH_THREE_COMBINE_GROUPS: Array<{ members: string[]; label: string }> = [
  { members: ['申', '子', '辰'], label: '申子辰三合水局' },
  { members: ['亥', '卯', '未'], label: '亥卯未三合木局' },
  { members: ['寅', '午', '戌'], label: '寅午戌三合火局' },
  { members: ['巳', '酉', '丑'], label: '巳酉丑三合金局' },
];

const TIAN_YI_MAP: Record<string, string[]> = {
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

const WEN_CHANG_MAP: Record<string, string> = {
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

function clamp(n: number, min = 52, max = 97): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function getCrossAspect(
  lonA: number,
  lonB: number,
  labelA: string,
  labelB: string,
): { label: string; harmony: '和谐' | '张力' | '聚焦'; meaning: string; delta: number } | null {
  let diff = Math.abs(lonA - lonB);
  if (diff > 180) diff = 360 - diff;
  const rules: Array<{ angle: number; orb: number; name: string; harmony: '和谐' | '张力' | '聚焦'; delta: number }> = [
    { angle: 0, orb: 8, name: '合相', harmony: '聚焦', delta: 7 },
    { angle: 120, orb: 7, name: '三分拱相', harmony: '和谐', delta: 8 },
    { angle: 60, orb: 6, name: '六合相', harmony: '和谐', delta: 6 },
    { angle: 90, orb: 6, name: '四分刑相', harmony: '张力', delta: -3 },
    { angle: 180, orb: 7, name: '对冲相', harmony: '张力', delta: 1 },
  ];
  for (const r of rules) {
    if (Math.abs(diff - r.angle) <= r.orb) {
      const desc =
        r.harmony === '和谐'
          ? '能量天然流畅，无需刻意磨合即可懂彼此频率'
          : r.harmony === '聚焦'
            ? '两股能量高度同频重合，吸引与共鸣感极强'
            : '存在观感拉扯与成长张力，坦诚沟通可转化为互补';
      return {
        label: `${labelA} ${r.name} ${labelB}`,
        harmony: r.harmony,
        meaning: `${labelA}${r.name}${labelB}：${desc}`,
        delta: r.delta,
      };
    }
  }
  return null;
}

function pickSharedBridgeElement(baziA: BaziChartData | null, baziB: BaziChartData | null): FiveElement {
  if (!baziA || !baziB) return '火';
  const favA = baziA.dayMaster.favorableElements;
  const favB = baziB.dayMaster.favorableElements;
  const overlap = favA.find((el) => favB.includes(el));
  if (overlap) return overlap;
  const pair = `${favA[0]}${favB[0]}`;
  return ELEMENT_BRIDGE_TABLE[pair] ?? '土';
}

export function computeSynastryMetrics(
  personA: OracleInput,
  personB: OracleInput,
  relationType: SynastryRelationType,
): Omit<SynastryReport, 'id' | 'createdAt' | 'source' | 'dimensions' | 'rawPromptEvidence' | 'sealTag' | 'headline'> {
  const baziA = personA.quickZodiacId ? null : calculateBaziChart(personA);
  const baziB = personB.quickZodiacId ? null : calculateBaziChart(personB);

  const astroA: AstrologyChartData = calculateAstrologyChart({
    ...personA,
    mode: personA.quickZodiacId ? 'astrology' : 'combined',
  });
  const astroB: AstrologyChartData = calculateAstrologyChart({
    ...personB,
    mode: personB.quickZodiacId ? 'astrology' : 'combined',
  });

  const nameA = personA.name || '甲方';
  const nameB = personB.name || '乙方';

  const elementComplementNotes: string[] = [];
  const stemInteractions: string[] = [];
  const branchInteractions: string[] = [];
  const nobleHelpNotes: string[] = [];

  let baziEmotionDelta = 0;
  let baziCareerDelta = 0;
  let baziLongTermDelta = 0;

  if (baziA && baziB) {
    // 1. Favorable element complementarity
    const topB = [...baziB.elementStats].sort((x, y) => y.percentage - x.percentage)[0];
    const topA = [...baziA.elementStats].sort((x, y) => y.percentage - x.percentage)[0];

    if (baziA.dayMaster.favorableElements.includes(topB.element)) {
      baziEmotionDelta += 8;
      baziCareerDelta += 7;
      elementComplementNotes.push(
        `${nameA}喜用「${baziA.dayMaster.favorableElements.join('、')}」，而${nameB}命局最旺五行为「${topB.element}（${topB.percentage}%）」，正是天然补气旺运之象`,
      );
    }
    if (baziB.dayMaster.favorableElements.includes(topA.element)) {
      baziEmotionDelta += 8;
      baziCareerDelta += 7;
      elementComplementNotes.push(
        `${nameB}喜用「${baziB.dayMaster.favorableElements.join('、')}」，而${nameA}恰恰「${topA.element}（${topA.percentage}%）」气足，彼此互为补益`,
      );
    }
    const commonFav = baziA.dayMaster.favorableElements.filter((el) =>
      baziB.dayMaster.favorableElements.includes(el),
    );
    if (commonFav.length > 0) {
      baziLongTermDelta += 6;
      elementComplementNotes.push(
        `双方同喜五行「${commonFav.join('、')}」，人生大方向、审美倾向与发财赛道高度一致`,
      );
    }
    if (elementComplementNotes.length === 0) {
      elementComplementNotes.push(
        `${nameA}喜「${baziA.dayMaster.favorableElements.join('、')}」，${nameB}喜「${baziB.dayMaster.favorableElements.join('、')}」，属于需要借“通关五行”调和互补的组合`,
      );
    }

    // 2. Day Stem & Year Stem combines
    const dayStemPair = `${baziA.dayMaster.stem}${baziB.dayMaster.stem}`;
    if (STEM_COMBINE_PAIRS[dayStemPair]) {
      baziEmotionDelta += 10;
      baziLongTermDelta += 8;
      stemInteractions.push(`双方日主天干「${dayStemPair}」：${STEM_COMBINE_PAIRS[dayStemPair]}`);
    }
    const yearStemPair = `${baziA.pillars[0].heavenStem}${baziB.pillars[0].heavenStem}`;
    if (STEM_COMBINE_PAIRS[yearStemPair]) {
      baziCareerDelta += 5;
      stemInteractions.push(`双方年干「${yearStemPair}」：${STEM_COMBINE_PAIRS[yearStemPair]}`);
    }
    if (baziA.dayMaster.stem === baziB.dayMaster.stem) {
      stemInteractions.push(`双方同为「${baziA.dayMaster.stem}${baziA.dayMaster.element}」日主，处世直觉相近、极易理解对方思路`);
    }

    // 3. Day Branch (Spouse/Inner Palace) & Year Branch interactions
    const dayBrA = baziA.pillars[2].earthBranch;
    const dayBrB = baziB.pillars[2].earthBranch;
    const dayBrPair = `${dayBrA}${dayBrB}`;
    if (BRANCH_COMBINE_MAP[dayBrPair]) {
      baziEmotionDelta += 10;
      baziLongTermDelta += 9;
      branchInteractions.push(`日支夫妻/内宫「${dayBrPair}」呈${BRANCH_COMBINE_MAP[dayBrPair]}，生活默契与亲密凝聚力极佳`);
    } else if (BRANCH_CLASH_MAP[dayBrPair]) {
      baziEmotionDelta -= 4;
      baziLongTermDelta -= 3;
      branchInteractions.push(`日支「${dayBrPair}」呈${BRANCH_CLASH_MAP[dayBrPair]}，亲密相处有火花但意见易直来直去，宜留沟通缓冲`);
    } else {
      for (const grp of BRANCH_THREE_COMBINE_GROUPS) {
        if (grp.members.includes(dayBrA) && grp.members.includes(dayBrB) && dayBrA !== dayBrB) {
          baziEmotionDelta += 6;
          branchInteractions.push(`日支「${dayBrA}」「${dayBrB}」半合入${grp.label}，目标感一致、协作顺畅`);
        }
      }
    }

    const yearBrPair = `${baziA.pillars[0].earthBranch}${baziB.pillars[0].earthBranch}`;
    if (BRANCH_COMBINE_MAP[yearBrPair]) {
      baziLongTermDelta += 5;
      branchInteractions.push(`年支生肖「${yearBrPair}」呈${BRANCH_COMBINE_MAP[yearBrPair]}，家庭与长期根基相和`);
    } else if (BRANCH_CLASH_MAP[yearBrPair]) {
      branchInteractions.push(`年支生肖「${yearBrPair}」见${BRANCH_CLASH_MAP[yearBrPair]}，早期磨合或与双方长辈观念略异，小家庭独立居住尤佳`);
    }

    // 4. Mutual Noble Stars (天乙贵人 / 文昌)
    const branchesA = baziA.pillars.map((p) => p.earthBranch);
    const branchesB = baziB.pillars.map((p) => p.earthBranch);
    if (TIAN_YI_MAP[baziA.dayMaster.stem]?.some((b) => branchesB.includes(b))) {
      baziCareerDelta += 6;
      nobleHelpNotes.push(`${nameB}命中带着${nameA}的「天乙贵人」，关键时刻能帮${nameA}兜底解困`);
    }
    if (TIAN_YI_MAP[baziB.dayMaster.stem]?.some((b) => branchesA.includes(b))) {
      baziCareerDelta += 6;
      nobleHelpNotes.push(`${nameA}命中带着${nameB}的「天乙贵人」，是${nameB}的重要助力来源`);
    }
    if (WEN_CHANG_MAP[baziA.dayMaster.stem] && branchesB.includes(WEN_CHANG_MAP[baziA.dayMaster.stem])) {
      nobleHelpNotes.push(`${nameB}地支见${nameA}的「文昌星」，一起共事或沟通时灵光乍现`);
    }
  } else {
    elementComplementNotes.push('其中至少一方采用星座速测模式，五行对照以双方星象四象（火土风水）为主。');
  }

  // Western Cross Aspects (real longitudes from astronomy-engine when birth data provided)
  const crossAspects: SynastryReport['astroHighlights']['crossAspects'] = [];
  let astroCommDelta = 0;
  let astroEmotionDelta = 0;

  if (!astroA.isQuickZodiacOnly && !astroB.isQuickZodiacOnly) {
    const sunA = astroA.planets[0];
    const moonA = astroA.planets[1];
    const mercA = astroA.planets[2];
    const venusA = astroA.planets[3];
    const marsA = astroA.planets[4];

    const sunB = astroB.planets[0];
    const moonB = astroB.planets[1];
    const mercB = astroB.planets[2];
    const venusB = astroB.planets[3];
    const marsB = astroB.planets[4];

    const checks = [
      getCrossAspect(sunA.longitude, moonB.longitude, `${nameA}太阳`, `${nameB}月亮`),
      getCrossAspect(moonA.longitude, sunB.longitude, `${nameA}月亮`, `${nameB}太阳`),
      getCrossAspect(venusA.longitude, marsB.longitude, `${nameA}金星`, `${nameB}火星`),
      getCrossAspect(marsA.longitude, venusB.longitude, `${nameA}火星`, `${nameB}金星`),
      getCrossAspect(mercA.longitude, mercB.longitude, `${nameA}水星`, `${nameB}水星`),
      getCrossAspect(sunA.longitude, sunB.longitude, `${nameA}太阳`, `${nameB}太阳`),
    ];

    for (const c of checks) {
      if (c) {
        crossAspects.push({ label: c.label, harmony: c.harmony, meaning: c.meaning });
        if (c.label.includes('水星')) astroCommDelta += c.delta;
        else astroEmotionDelta += Math.round(c.delta * 0.7);
      }
    }
  }

  const elPair = `${astroA.sunSign.element}${astroB.sunSign.element}`;
  const isSameOrCompatibleZodiac =
    astroA.sunSign.element === astroB.sunSign.element ||
    ['火风', '风火', '土水', '水土'].includes(elPair);

  const elementSyncNote = isSameOrCompatibleZodiac
    ? `${nameA}太阳${astroA.sunSign.name}（${astroA.sunSign.element}象）与${nameB}太阳${astroB.sunSign.name}（${astroB.sunSign.element}象）同属和谐象限，天然节奏与情绪理解门槛很低。`
    : `${nameA}太阳${astroA.sunSign.name}（${astroA.sunSign.element}象）与${nameB}太阳${astroB.sunSign.name}（${astroB.sunSign.element}象）属于跨象限组合，一个重节奏/行动力、一个重感受/稳健，互补强但需防止语速不同步。`;

  if (isSameOrCompatibleZodiac) {
    astroCommDelta += 6;
    astroEmotionDelta += 5;
  }

  // Bridge Element & Feng Shui Harmony
  const bridgeElement = pickSharedBridgeElement(baziA, baziB);
  const favA = baziA?.dayMaster.favorableElements[0] ?? '木';
  const favB = baziB?.dayMaster.favorableElements[0] ?? '水';
  const dirA = DIRECTION_BY_ELEMENT[favA];
  const dirB = DIRECTION_BY_ELEMENT[favB];
  const sharedDir = DIRECTION_BY_ELEMENT[bridgeElement];
  const sharedColor = COLOR_BY_ELEMENT[bridgeElement];

  const homeAdvice = `居家同住时，主卧或客厅中心宜以「${bridgeElement}」元素（${sharedColor}软装、材质）做气场桥梁；床头或常待休息区可微调向「${sharedDir}」，兼顾${nameA}喜「${favA}」与${nameB}喜「${favB}」的气脉平衡。`;
  const officeAdvice = `合作共事或联合办公时，${nameA}工位宜偏居「${dirA}」位、${nameB}工位宜偏居「${dirB}」位，会议桌或共同财位放于「${sharedDir}」，摆放属「${bridgeElement}」摆件最利谈成大单与少起口舌。`;

  // Sub-scores tailored slightly to relationType
  const relationBoost = relationType === 'love' ? 2 : relationType === 'business' ? 1 : 2;
  const emotion = clamp(74 + baziEmotionDelta + astroEmotionDelta + (relationType === 'love' ? 2 : 0));
  const communication = clamp(75 + astroCommDelta + (nobleHelpNotes.length > 0 ? 4 : 0));
  const careerWealth = clamp(74 + baziCareerDelta + (relationType === 'business' ? 4 : 0));
  const fengShuiSync = clamp(76 + (favA === favB ? 10 : elementComplementNotes.length > 1 ? 7 : 3));
  const longTerm = clamp(75 + baziLongTermDelta + relationBoost);

  const overallScore = clamp(
    relationType === 'business'
      ? careerWealth * 0.34 + communication * 0.24 + longTerm * 0.22 + fengShuiSync * 0.2
      : emotion * 0.3 + communication * 0.22 + longTerm * 0.24 + fengShuiSync * 0.14 + careerWealth * 0.1,
  );

  // Dual 15-Year Timeline
  const currentYear = new Date().getFullYear();
  const dualTimeline: DualTimelinePoint[] = [];
  for (let y = currentYear - 2; y <= currentYear + 12; y++) {
    const gz = SixtyCycleYear.fromYear(y).getSixtyCycle().getName();
    const pA = baziA?.lifeKLine.find((k) => k.year === y);
    const pB = baziB?.lifeKLine.find((k) => k.year === y);
    const scoreA = pA?.score ?? clamp(72 + ((y * 5 + astroA.sunSign.startLongitude) % 18) - 8, 45, 92);
    const scoreB = pB?.score ?? clamp(72 + ((y * 7 + astroB.sunSign.startLongitude) % 18) - 8, 45, 92);

    let combinedTag = '平稳同行';
    let note = `${y}（${gz}年）：双方步调均衡，适合各自深耕主业同时稳步推进共同计划。`;
    if (scoreA >= 74 && scoreB >= 74) {
      combinedTag = '双星同辉';
      note = `${y}（${gz}年）：两人运势同处高位共振，极其适合推进买房置业、订婚成家或联合扩张大项目。`;
    } else if (Math.abs(scoreA - scoreB) >= 16) {
      const highName = scoreA > scoreB ? nameA : nameB;
      const lowName = scoreA > scoreB ? nameB : nameA;
      combinedTag = '一强托底';
      note = `${y}（${gz}年）：${highName}运势强劲，适合承担主攻与决策；${lowName}宜放慢节奏守成，互相借力最稳。`;
    } else if (scoreA < 60 && scoreB < 60) {
      combinedTag = '同舟蓄力';
      note = `${y}（${gz}年）：流年气场偏收敛，双方不宜同时冒进加杠杆，重在控支出、保健康、积蓄现金流。`;
    }

    dualTimeline.push({
      year: y,
      ganZhi: gz,
      scoreA,
      scoreB,
      combinedTag,
      note,
    });
  }

  return {
    relationType,
    personA,
    personB,
    baziA,
    baziB,
    astroA,
    astroB,
    overallScore,
    subScores: {
      emotion,
      communication,
      careerWealth,
      fengShuiSync,
      longTerm,
    },
    baziHighlights: {
      elementComplementNotes,
      stemInteractions:
        stemInteractions.length > 0
          ? stemInteractions
          : ['双方天干无直接冲克，各自保留独立节奏与个性空间。'],
      branchInteractions:
        branchInteractions.length > 0
          ? branchInteractions
          : ['双方地支气场平和，少剧烈对冲，重在日常点滴累积默契。'],
      nobleHelpNotes:
        nobleHelpNotes.length > 0
          ? nobleHelpNotes
          : ['双方互助主要靠后天沟通与明确分工，彼此坦诚最旺关系。'],
      bridgeElement,
    },
    astroHighlights: {
      crossAspects,
      elementSyncNote,
    },
    fengShuiHarmony: {
      personADirection: dirA,
      personBDirection: dirB,
      bridgeElement,
      sharedColor,
      sharedDirection: sharedDir,
      homeAdvice,
      officeAdvice,
    },
    dualTimeline,
  };
}
