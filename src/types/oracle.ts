export type OracleMode = 'combined' | 'bazi' | 'astrology' | 'synastry';
export type SynastryRelationType = 'love' | 'business' | 'family';
export type CalendarType = 'solar' | 'lunar';
export type GenderType = 'male' | 'female';
export type FiveElement = '木' | '火' | '土' | '金' | '水';

export interface CityInfo {
  name: string;
  province: string;
  longitude: number;
  latitude: number;
  timezoneOffsetHours: number; // e.g., 8 for UTC+8
}

export interface OracleInput {
  id?: string;
  name: string;
  mode: OracleMode;
  calendarType: CalendarType;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  isLeapMonth?: boolean;
  gender: GenderType;
  cityName: string;
  longitude: number;
  latitude: number;
  timezoneOffsetHours: number;
  useTrueSolarTime: boolean;
  quickZodiacId?: string; // Used when user picks a zodiac directly without birth date
  knowExactBirthTime: boolean;
}

export interface PillarDetail {
  label: '年柱' | '月柱' | '日柱' | '时柱';
  ganZhi: string;
  heavenStem: string;
  earthBranch: string;
  stemElement: FiveElement;
  branchElement: FiveElement;
  stemYinYang: '阳' | '阴';
  branchYinYang: '阳' | '阴';
  tenStar: string; // 主星（日柱标注“元男”/“元女”）
  hiddenStems: Array<{
    stem: string;
    element: FiveElement;
    tenStar: string;
    weightLabel: '本气' | '中气' | '余气';
  }>;
  nayin: string; // 纳音
  terrain: string; // 十二长生（星运）
  xunKong: string; // 空亡
}

export interface ElementStat {
  element: FiveElement;
  score: number;
  percentage: number;
  status: '偏旺' | '中和' | '偏弱' | '极弱';
  tenStarRole: string;
}

export interface DaYunCycle {
  index: number;
  ganZhi: string;
  stemElement: FiveElement;
  branchElement: FiveElement;
  tenStar: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  isCurrent: boolean;
  summaryTag: string;
}

export interface LifeKLinePoint {
  age: number;
  year: number;
  daYun: string;
  ganZhi: string;
  tenStar: string;
  open: number;
  close: number;
  high: number;
  low: number;
  score: number;
  trend: 'up' | 'down';
  tag: string;
  reason: string;
}

export interface ZiweiSummary {
  soulStar: string;
  bodyStar: string;
  fiveElementsClass: string;
  soulPalaceName: string;
  soulPalaceBranch: string;
  majorStars: string[];
  wealthStars: string[];
  careerStars: string[];
  spouseStars: string[];
  siHua: string[];
}

export interface RecentPeriodFortune {
  key: 'today' | 'week' | 'month' | 'year';
  label: string;
  periodTitle: string;
  ganZhiOrTransit: string;
  overallScore: number;
  scores: {
    career: number;
    wealth: number;
    love: number;
    health: number;
  };
  keyword: string;
  luckyColor: string;
  luckyNumber: string;
  luckyDirection: string;
  recommends: string[];
  avoids: string[];
  summary: string;
  advice: string;
}

export interface BaziChartData {
  inputSummary: {
    solarText: string;
    trueSolarText: string;
    lunarText: string;
    trueSolarDeltaMinutes: number;
    solarTermCurrent: string;
    zodiacAnimal: string;
  };
  pillars: PillarDetail[];
  dayMaster: {
    stem: string;
    element: FiveElement;
    yinYang: '阳' | '阴';
    archetypeTitle: string;
    strengthLevel: '身旺' | '中和偏旺' | '中和平衡' | '中和偏弱' | '身弱';
    strengthScore: number; // 0-100
    favorableElements: FiveElement[];
    unfavorableElements: FiveElement[];
    tiaoHouTip: string;
  };
  elementStats: ElementStat[];
  extraSigns: {
    fetalOrigin: string; // 胎元
    ownSign: string; // 命宫
    bodySign: string; // 身宫
  };
  interactions: string[]; // 干支合冲刑害
  shenSha: Array<{ name: string; pillar: string; meaning: string }>;
  childLimitInfo: {
    startAge: number;
    startYear: number;
    isForward: boolean;
    description: string;
  };
  daYunList: DaYunCycle[];
  lifeKLine: LifeKLinePoint[];
  ziweiSummary: ZiweiSummary | null;
  almanacToday: {
    solarText: string;
    lunarText: string;
    ganZhiDay: string;
    duty: string;
    twentyEightStar: string;
    twelveStar: string;
    wealthDirection: string;
    joyDirection: string;
    mascotDirection: string;
    recommends: string[];
    avoids: string[];
  };
}

export interface ZodiacSignInfo {
  id: string;
  name: string;
  englishName: string;
  symbol: string;
  dateRange: string;
  element: '火' | '土' | '风' | '水';
  modality: '开创' | '固定' | '变动';
  ruler: string;
  startLongitude: number;
  luckyColor: string;
  luckyCrystal: string;
  luckyNumber: string;
  keywords: string[];
  coreTrait: string;
  loveStyle: string;
  careerTalent: string;
  shadowWarning: string;
}

export interface PlanetPlacement {
  body: string;
  chineseName: string;
  symbol: string;
  longitude: number;
  signId: string;
  signName: string;
  signSymbol: string;
  degreeInSign: number;
  formattedDegree: string;
  house: number | null;
  element: '火' | '土' | '风' | '水';
}

export interface AspectInfo {
  planetA: string;
  planetB: string;
  type: '合相' | '六合' | '刑相' | '拱相' | '冲相';
  angle: number;
  orb: number;
  harmony: '和谐' | '张力' | '聚焦';
  meaning: string;
}

export interface AstrologyChartData {
  isQuickZodiacOnly: boolean;
  sunSign: ZodiacSignInfo;
  moonSign: ZodiacSignInfo;
  risingSign: ZodiacSignInfo | null;
  midheavenSign: ZodiacSignInfo | null;
  planets: PlanetPlacement[];
  aspects: AspectInfo[];
  elementBalance: Record<'火' | '土' | '风' | '水', number>;
  modalityBalance: Record<'开创' | '固定' | '变动', number>;
  currentSkyHighlights: {
    dateStr: string;
    transitSunSign: string;
    transitMoonSign: string;
    transitJupiterSign: string;
    transitSaturnSign: string;
    activeTriggers: string[];
  };
}

export interface LifeDimensionSection {
  id:
    | 'summary'
    | 'personality'
    | 'career'
    | 'wealth'
    | 'love'
    | 'marriage'
    | 'family'
    | 'fengshui_health';
  title: string;
  subtitle: string;
  score: number; // 0-100
  badge: string;
  evidenceTags: string[];
  headline: string;
  content: string;
  actionableTips: string[];
}

export interface OracleFullReport {
  id: string;
  createdAt: string;
  source: 'local-engine' | 'ai-enhanced';
  modelName?: string;
  input: OracleInput;
  bazi: BaziChartData | null;
  astrology: AstrologyChartData | null;
  recentFortunes: RecentPeriodFortune[];
  oracleSealTag: string; // e.g., "火土相济 · 贵星照命"
  overallHeadline: string;
  dimensions: LifeDimensionSection[];
  rawPromptEvidence: string;
}

export interface AiSettings {
  enabled: boolean;
  providerPreset: 'deepseek' | 'gemini' | 'openai' | 'moonshot' | 'siliconflow' | 'custom';
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface DualTimelinePoint {
  year: number;
  ganZhi: string;
  scoreA: number;
  scoreB: number;
  combinedTag: string;
  note: string;
}

export interface SynastryDimensionSection {
  id:
    | 'overview'
    | 'communication'
    | 'emotion_attraction'
    | 'career_wealth'
    | 'fengshui_cohabit'
    | 'timeline_future';
  title: string;
  subtitle: string;
  badge: string;
  evidenceTags: string[];
  headline: string;
  content: string;
  actionableTips: string[];
}

export interface MutualTenGodSummary {
  aToBTenStar: string;
  bToATenStar: string;
  aToBNote: string;
  bToANote: string;
  ziweiCrossNote: string;
}

export interface DualElementBalancePoint {
  element: FiveElement;
  pctA: number;
  pctB: number;
  combinedPct: number;
}

export interface SynastryAuspiciousDay {
  solarDate: string;
  lunarDate: string;
  weekName: string;
  ganZhi: string;
  score: number;
  tags: string[];
  reason: string;
}

export interface SynastryTodaySync {
  dateText: string;
  ganZhiDay: string;
  moodScore: number;
  tenStarA: string;
  tenStarB: string;
  summary: string;
  bestActionTip: string;
}

export interface SynastryReport {
  id: string;
  createdAt: string;
  source: 'local-engine' | 'ai-enhanced';
  modelName?: string;
  relationType: SynastryRelationType;
  personA: OracleInput;
  personB: OracleInput;
  baziA: BaziChartData | null;
  baziB: BaziChartData | null;
  astroA: AstrologyChartData;
  astroB: AstrologyChartData;
  overallScore: number;
  subScores: {
    emotion: number;
    communication: number;
    careerWealth: number;
    fengShuiSync: number;
    longTerm: number;
  };
  sealTag: string;
  headline: string;
  baziHighlights: {
    elementComplementNotes: string[];
    stemInteractions: string[];
    branchInteractions: string[];
    nobleHelpNotes: string[];
    bridgeElement: FiveElement;
  };
  mutualTenGods: MutualTenGodSummary | null;
  elementRadarComparison: DualElementBalancePoint[];
  todaySync: SynastryTodaySync;
  auspiciousDays: SynastryAuspiciousDay[];
  astroHighlights: {
    crossAspects: Array<{
      label: string;
      harmony: '和谐' | '张力' | '聚焦';
      meaning: string;
    }>;
    elementSyncNote: string;
  };
  fengShuiHarmony: {
    personADirection: string;
    personBDirection: string;
    bridgeElement: FiveElement;
    sharedColor: string;
    sharedDirection: string;
    homeAdvice: string;
    officeAdvice: string;
  };
  dualTimeline: DualTimelinePoint[];
  dimensions: SynastryDimensionSection[];
  rawPromptEvidence: string;
}
