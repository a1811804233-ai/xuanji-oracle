import React, { useState } from 'react';
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Copy,
  FileCode2,
  Flame,
  Heart,
  Home,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Sun,
  UserCheck,
  Wand2,
} from 'lucide-react';
import type {
  AiSettings,
  ChatMessage,
  FiveElement,
  LifeDimensionSection,
  OracleFullReport,
} from '../types/oracle';
import { AstroNatalWheel } from './AstroNatalWheel';
import { FiveElementsRadar } from './FiveElementsRadar';
import { LifeKLineChart } from './LifeKLineChart';

interface Props {
  report: OracleFullReport;
  aiSettings: AiSettings;
  aiLoading: boolean;
  aiError: string | null;
  chatMessages: ChatMessage[];
  chatLoading: boolean;
  onEnhanceWithAi: () => void;
  onOpenAiSettings: () => void;
  onAskQuestion: (q: string) => void;
  onReset: () => void;
}

const ELEMENT_TEXT_CLASS: Record<FiveElement, string> = {
  木: 'text-emerald-300',
  火: 'text-rose-300',
  土: 'text-amber-300',
  金: 'text-stone-100',
  水: 'text-sky-300',
};

const DIMENSION_ICONS: Record<LifeDimensionSection['id'], React.ReactNode> = {
  summary: <Compass className="w-4 h-4 text-[#f2d98d]" />,
  personality: <UserCheck className="w-4 h-4 text-[#f2d98d]" />,
  career: <Briefcase className="w-4 h-4 text-[#f2d98d]" />,
  wealth: <Coins className="w-4 h-4 text-[#f2d98d]" />,
  love: <Heart className="w-4 h-4 text-rose-300" />,
  marriage: <Sparkles className="w-4 h-4 text-[#f2d98d]" />,
  family: <Home className="w-4 h-4 text-[#f2d98d]" />,
  fengshui_health: <Shield className="w-4 h-4 text-emerald-300" />,
};

const QUICK_QUESTIONS = [
  '我明年适合换工作或自己创业吗？',
  '我的正缘大概何时出现，对方是什么特征？',
  '近期工位或卧室怎么布置风水最旺财运？',
  '未来三年哪一年最需要注意防破财与压力？',
];

export const ReportDashboard: React.FC<Props> = ({
  report,
  aiSettings,
  aiLoading,
  aiError,
  chatMessages,
  chatLoading,
  onEnhanceWithAi,
  onOpenAiSettings,
  onAskQuestion,
  onReset,
}) => {
  const [recentTab, setRecentTab] = useState<'today' | 'week' | 'month' | 'year'>('today');
  const [activeDimFilter, setActiveDimFilter] = useState<'all' | LifeDimensionSection['id']>('all');
  const [showEvidence, setShowEvidence] = useState(false);
  const [copied, setCopied] = useState(false);
  const [questionInput, setQuestionInput] = useState('');

  const activeRecent =
    report.recentFortunes.find((f) => f.key === recentTab) ?? report.recentFortunes[0];

  const visibleDimensions =
    activeDimFilter === 'all'
      ? report.dimensions
      : report.dimensions.filter((d) => d.id === activeDimFilter);

  const handleCopyMarkdown = async () => {
    const lines: string[] = [
      `# ${report.input.name || '缘主'} · 玄机命理星盘全书`,
      `> 御批印章：${report.oracleSealTag}`,
      `\n${report.overallHeadline}\n`,
      `## 近期运势`,
      ...report.recentFortunes.map(
        (f) => `- **${f.label}**（${f.overallScore}分 · ${f.keyword}）：${f.summary} 建议：${f.advice}`,
      ),
      `\n## 人生八维深解`,
      ...report.dimensions.map(
        (d) =>
          `### ${d.title}（${d.score}分 · ${d.badge}）\n**${d.headline}**\n${d.content}\n- ${d.actionableTips.join('\n- ')}`,
      ),
    ];
    await navigator.clipboard.writeText(lines.join('\n\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim() || chatLoading) return;
    onAskQuestion(questionInput.trim());
    setQuestionInput('');
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 pt-2 sm:pt-4 pb-28 md:pb-20 space-y-5 sm:space-y-8">
      {/* 1. Hero Seal Banner */}
      <section
        id="sec-overview"
        className="scroll-mt-16 gold-border-card-strong rounded-2xl p-4 sm:p-7 relative overflow-hidden"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="cinnabar-seal px-3 py-1 rounded-md text-xs font-seal font-semibold tracking-wider">
                玄机御批 · {report.oracleSealTag}
              </span>
              <span
                className={`text-xs px-2.5 py-1 rounded-full border ${
                  report.source === 'ai-enhanced'
                    ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#f2d98d]'
                    : 'border-white/15 bg-white/5 text-[#cfc5b2]'
                }`}
              >
                {report.source === 'ai-enhanced'
                  ? `已由 AI 宗师深度升华（${report.modelName}）`
                  : '本地精准排盘 + 规则引擎驱动'}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-seal font-bold text-[#f8e6b0] leading-snug">
              {report.input.name || '缘主'} · 全景命理与运势总览
            </h2>
            <p className="text-sm sm:text-base text-[#dfd5c3] leading-relaxed">
              {report.overallHeadline}
            </p>

            {report.bazi && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#9c927d] pt-1">
                <span>公历：{report.bazi.inputSummary.solarText}</span>
                <span>
                  真太阳时：{report.bazi.inputSummary.trueSolarText}（
                  {report.bazi.inputSummary.trueSolarDeltaMinutes >= 0 ? '+' : ''}
                  {report.bazi.inputSummary.trueSolarDeltaMinutes}分）
                </span>
                <span>农历：{report.bazi.inputSummary.lunarText}</span>
                <span>生肖：{report.bazi.inputSummary.zodiacAnimal}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-stretch lg:items-end gap-2.5 shrink-0">
            <button
              type="button"
              disabled={aiLoading}
              onClick={aiSettings.enabled && aiSettings.apiKey.trim() ? onEnhanceWithAi : onOpenAiSettings}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c4962c] text-[#110e08] font-seal font-bold text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer shadow-[0_8px_24px_-6px_rgba(212,175,55,0.5)]"
            >
              <Wand2 className="w-4 h-4" />
              <span>
                {aiLoading
                  ? '宗师正在批注（遇高峰自动重试）…'
                  : aiSettings.enabled && aiSettings.apiKey.trim()
                    ? '调用 AI 宗师深度重写批注'
                    : '接入 AI Key 解锁大模型深解'}
              </span>
            </button>

            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#d4af37]/30 bg-black/35 text-xs text-[#e5dac6] hover:border-[#d4af37]/60 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#d4af37]" />
                {copied ? '已复制' : '复制全文'}
              </button>

              <button
                type="button"
                onClick={onReset}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.03] text-xs text-[#b8ae99] hover:text-[#f2d98d] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                返回重测
              </button>
            </div>
          </div>
        </div>

        {aiError && (
          <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>AI 调用提示：{aiError}（已自动保留本地精确排盘与解析内容）</span>
            {aiSettings.enabled && aiSettings.apiKey.trim() && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={onEnhanceWithAi}
                className="shrink-0 px-3 py-1 rounded-lg border border-rose-300/40 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30 cursor-pointer disabled:opacity-50"
              >
                立即重试
              </button>
            )}
          </div>
        )}
      </section>

      {/* 2. Recent Fortunes Compass (Today / Week / Month / Year) */}
      <section id="sec-recent" className="scroll-mt-16 gold-border-card rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
              <Sun className="w-5 h-5 text-[#d4af37]" />
              近期流转气运罗盘
            </h3>
            <p className="text-xs text-[#9c927d] mt-0.5">
              结合当前实时历法干支与天象星历，精确推演今日、本周、本月及流年气象
            </p>
          </div>

          <div className="grid grid-cols-4 w-full sm:w-auto sm:inline-flex rounded-xl border border-[#d4af37]/25 bg-black/45 p-1">
            {report.recentFortunes.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setRecentTab(f.key)}
                className={`px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-xs transition cursor-pointer text-center ${
                  recentTab === f.key
                    ? 'bg-[#d4af37]/25 text-[#f8e6b0] font-semibold'
                    : 'text-[#9e9481] hover:text-[#efe6d5]'
                }`}
              >
                {f.label.replace('运势', '').replace('气运', '').replace('运程', '')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Score & 4 Sub-bars */}
          <div className="lg:col-span-5 rounded-xl border border-[#d4af37]/20 bg-black/35 p-4 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#9c927d]">{activeRecent.periodTitle}</div>
                <div className="text-base font-seal font-semibold text-[#f8e6b0] mt-1">
                  {activeRecent.keyword}
                </div>
                <div className="text-xs text-[#bfa365] mt-1">{activeRecent.ganZhiOrTransit}</div>
              </div>

              <div className="shrink-0 w-20 h-20 rounded-full border-2 border-[#d4af37]/60 bg-[#d4af37]/10 flex flex-col items-center justify-center shadow-[0_0_24px_-6px_rgba(212,175,55,0.4)]">
                <span className="text-2xl font-seal font-bold gold-text-gradient tabular-nums">
                  {activeRecent.overallScore}
                </span>
                <span className="text-[10px] text-[#b5aa95]">运势分</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/5">
              {(
                [
                  { label: '事业学业', val: activeRecent.scores.career, color: 'bg-[#d4af37]' },
                  { label: '财富进益', val: activeRecent.scores.wealth, color: 'bg-amber-400' },
                  { label: '感情桃花', val: activeRecent.scores.love, color: 'bg-rose-400' },
                  { label: '身心精力', val: activeRecent.scores.health, color: 'bg-emerald-400' },
                ] as const
              ).map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#b5aa95]">{item.label}</span>
                    <span className="text-[#efe6d5] font-semibold tabular-nums">{item.val}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary, Lucky Info & Almanac */}
          <div className="lg:col-span-7 rounded-xl border border-[#d4af37]/20 bg-black/35 p-4 space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-[#e6dcc9] leading-relaxed">{activeRecent.summary}</p>
              <p className="text-xs sm:text-sm text-[#d4c08f] bg-[#d4af37]/8 border border-[#d4af37]/20 rounded-lg px-3 py-2">
                大师叮嘱：{activeRecent.advice}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg bg-white/[0.03] border border-white/10 p-2.5">
                <div className="text-[#8d8371]">开运色系</div>
                <div className="text-[#f2d98d] font-medium mt-0.5">{activeRecent.luckyColor}</div>
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/10 p-2.5">
                <div className="text-[#8d8371]">吉利方位</div>
                <div className="text-[#f2d98d] font-medium mt-0.5">{activeRecent.luckyDirection}</div>
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/10 p-2.5">
                <div className="text-[#8d8371]">幸运灵数</div>
                <div className="text-[#f2d98d] font-medium mt-0.5">{activeRecent.luckyNumber}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                  宜
                </span>
                {activeRecent.recommends.map((r) => (
                  <span key={r} className="text-[#d6cbb7]">
                    {r}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 font-medium">
                  忌
                </span>
                {activeRecent.avoids.map((a) => (
                  <span key={a} className="text-[#a99e8a]">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Bazi Four Pillars + Five Elements + Ziwei */}
      {report.bazi && (
        <section id="sec-chart" className="scroll-mt-16 gold-border-card rounded-2xl p-4 sm:p-6 space-y-5 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d]">
                四柱八字命盘与五行气象
              </h3>
              <p className="text-xs text-[#9c927d] mt-0.5">
                {report.bazi.dayMaster.archetypeTitle} · 喜用神「{report.bazi.dayMaster.favorableElements.join('、')}」 · 节气「{report.bazi.inputSummary.solarTermCurrent}」
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-[#d4af37]/20 text-[#cfc5b2]">
                胎元：{report.bazi.extraSigns.fetalOrigin}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-[#d4af37]/20 text-[#cfc5b2]">
                命宫：{report.bazi.extraSigns.ownSign}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-[#d4af37]/20 text-[#cfc5b2]">
                身宫：{report.bazi.extraSigns.bodySign}
              </span>
            </div>
          </div>

          {/* 4 Pillars Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {report.bazi.pillars.map((p) => (
              <div
                key={p.label}
                className={`rounded-xl p-4 border ${
                  p.label === '日柱'
                    ? 'border-[#d4af37]/55 bg-gradient-to-b from-[#d4af37]/12 to-black/50'
                    : 'border-[#d4af37]/22 bg-black/40'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[#9c927d]">{p.label}</span>
                  <span className="text-[#f2d98d] font-medium">{p.tenStar}</span>
                </div>

                <div className="flex items-center justify-center gap-3 py-2 border-y border-[#d4af37]/15">
                  <div className="text-center">
                    <div className={`text-3xl font-seal font-bold ${ELEMENT_TEXT_CLASS[p.stemElement]}`}>
                      {p.heavenStem}
                    </div>
                    <div className="text-[10px] text-[#8d8371] mt-0.5">
                      {p.stemYinYang}
                      {p.stemElement}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className={`text-3xl font-seal font-bold ${ELEMENT_TEXT_CLASS[p.branchElement]}`}>
                      {p.earthBranch}
                    </div>
                    <div className="text-[10px] text-[#8d8371] mt-0.5">
                      {p.branchYinYang}
                      {p.branchElement}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 space-y-1.5 text-xs">
                  <div className="text-[#9c927d]">
                    藏干：
                    <span className="text-[#dcd2bf]">
                      {p.hiddenStems.map((h) => `${h.stem}(${h.tenStar})`).join(' ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#8d8371]">
                    <span>纳音：{p.nayin}</span>
                    <span>星运：{p.terrain}</span>
                  </div>
                  <div className="text-[11px] text-[#7c7364]">空亡：{p.xunKong || '—'}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Five Elements Radar + TiaoHou & ShenSha */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 items-center">
            <div className="lg:col-span-7 rounded-xl border border-[#d4af37]/18 bg-black/30 p-4">
              <FiveElementsRadar
                stats={report.bazi.elementStats}
                favorable={report.bazi.dayMaster.favorableElements}
                unfavorable={report.bazi.dayMaster.unfavorableElements}
              />
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-xl border border-[#d4af37]/18 bg-black/30 p-4 space-y-2">
                <div className="text-xs font-semibold text-[#f2d98d]">《穷通宝鉴》调候与合冲脉络</div>
                <p className="text-xs text-[#cfc5b2] leading-relaxed">{report.bazi.dayMaster.tiaoHouTip}</p>
                <div className="space-y-1 pt-1">
                  {report.bazi.interactions.slice(0, 4).map((inter, i) => (
                    <div key={i} className="text-xs text-[#bfa365]">
                      • {inter}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#d4af37]/18 bg-black/30 p-4 space-y-2">
                <div className="text-xs font-semibold text-[#f2d98d]">本命神煞星曜</div>
                <div className="flex flex-wrap gap-1.5">
                  {report.bazi.shenSha.length > 0 ? (
                    report.bazi.shenSha.map((s, idx) => (
                      <span
                        key={`${s.name}-${idx}`}
                        title={s.meaning}
                        className="text-xs px-2.5 py-1 rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#f2d98d]"
                      >
                        {s.name} · {s.pillar}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#9c927d]">原局格局纯正，少偏门神煞冲扰</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Ziwei Dou Shu Cross-check */}
          {report.bazi.ziweiSummary && (
            <div className="rounded-xl border border-[#d4af37]/22 bg-[#14131d]/80 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-seal font-semibold text-[#f2d98d]">
                  紫微斗数双盘合参（iztro 引擎）
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-[#cfc5b2]">
                  <span>{report.bazi.ziweiSummary.fiveElementsClass}</span>
                  <span>· 命主「{report.bazi.ziweiSummary.soulStar}」</span>
                  <span>· 身主「{report.bazi.ziweiSummary.bodyStar}」</span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-lg bg-black/35 p-2.5 border border-white/5">
                  <div className="text-[#8d8371]">命宫（{report.bazi.ziweiSummary.soulPalaceBranch}）</div>
                  <div className="text-[#efe6d5] mt-1">
                    {report.bazi.ziweiSummary.majorStars.join('、') || '借对宫主星'}
                  </div>
                </div>
                <div className="rounded-lg bg-black/35 p-2.5 border border-white/5">
                  <div className="text-[#8d8371]">财帛宫</div>
                  <div className="text-[#efe6d5] mt-1">
                    {report.bazi.ziweiSummary.wealthStars.join('、') || '借对宫主星'}
                  </div>
                </div>
                <div className="rounded-lg bg-black/35 p-2.5 border border-white/5">
                  <div className="text-[#8d8371]">官禄宫</div>
                  <div className="text-[#efe6d5] mt-1">
                    {report.bazi.ziweiSummary.careerStars.join('、') || '借对宫主星'}
                  </div>
                </div>
                <div className="rounded-lg bg-black/35 p-2.5 border border-white/5">
                  <div className="text-[#8d8371]">夫妻宫</div>
                  <div className="text-[#efe6d5] mt-1">
                    {report.bazi.ziweiSummary.spouseStars.join('、') || '借对宫主星'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. Life K-Line & DaYun */}
      {report.bazi && (
        <section id="sec-kline" className="scroll-mt-16 gold-border-card rounded-2xl p-4 sm:p-6 space-y-4">
          <div>
            <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#d4af37]" />
              大运推演与 85 载人生 K 线
            </h3>
            <p className="text-xs text-[#9c927d] mt-0.5">
              {report.bazi.childLimitInfo.description}；点击任意流年 K 线或大运卡片查看详批
            </p>
          </div>
          <LifeKLineChart points={report.bazi.lifeKLine} daYunList={report.bazi.daYunList} />
        </section>
      )}

      {/* 5. Western Astrology Chart & Placements */}
      {report.astrology && (
        <section
          id={report.bazi ? 'sec-astro' : 'sec-chart'}
          className="scroll-mt-16 gold-border-card rounded-2xl p-4 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d]">
                西方星盘与实时行星天象
              </h3>
              <p className="text-xs text-[#9c927d] mt-0.5">
                {report.astrology.isQuickZodiacOnly
                  ? `${report.astrology.sunSign.name}（${report.astrology.sunSign.dateRange}）· 守护星 ${report.astrology.sunSign.ruler}`
                  : `太阳${report.astrology.sunSign.name} · 月亮${report.astrology.moonSign.name}${report.astrology.risingSign ? ` · 上升${report.astrology.risingSign.name}` : ''}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {(['火', '土', '风', '水'] as const).map((el) => (
                <span key={el} className="px-2.5 py-1 rounded-lg border border-[#d4af37]/20 bg-black/35 text-[#cfc5b2]">
                  {el}象：{report.astrology!.elementBalance[el]}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <AstroNatalWheel astrology={report.astrology} />
            </div>

            <div className="lg:col-span-7 space-y-4">
              {/* Big 3 Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#d4af37]/30 bg-black/35 p-3">
                  <div className="text-[11px] text-[#9c927d]">太阳星座（核心意志）</div>
                  <div className="text-base font-seal font-bold text-[#f8e6b0] mt-1">
                    {report.astrology.sunSign.symbol} {report.astrology.sunSign.name}
                  </div>
                  <div className="text-[11px] text-[#b5aa95] mt-0.5">
                    {report.astrology.sunSign.keywords.slice(0, 2).join(' · ')}
                  </div>
                </div>

                <div className="rounded-xl border border-[#d4af37]/22 bg-black/35 p-3">
                  <div className="text-[11px] text-[#9c927d]">
                    {report.astrology.isQuickZodiacOnly ? '今日行运月相' : '月亮星座（情感内核）'}
                  </div>
                  <div className="text-base font-seal font-bold text-[#f2d98d] mt-1">
                    ☽ {report.astrology.isQuickZodiacOnly
                      ? report.astrology.currentSkyHighlights.transitMoonSign
                      : report.astrology.moonSign.name}
                  </div>
                  <div className="text-[11px] text-[#b5aa95] mt-0.5">直觉安全感与情绪节律</div>
                </div>

                <div className="rounded-xl border border-[#d4af37]/22 bg-black/35 p-3">
                  <div className="text-[11px] text-[#9c927d]">上升 / 天顶</div>
                  <div className="text-base font-seal font-bold text-[#f2d98d] mt-1">
                    {report.astrology.risingSign
                      ? `↑ ${report.astrology.risingSign.name}`
                      : '需精确时辰'}
                  </div>
                  <div className="text-[11px] text-[#b5aa95] mt-0.5">
                    {report.astrology.midheavenSign
                      ? `天顶 MC：${report.astrology.midheavenSign.name}`
                      : `木星行经${report.astrology.currentSkyHighlights.transitJupiterSign}`}
                  </div>
                </div>
              </div>

              {/* Planet Table */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {report.astrology.planets.map((p) => (
                  <div key={p.body} className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-xs">
                    <div className="text-[#9c927d]">
                      {p.symbol} {p.chineseName}
                    </div>
                    <div className="text-[#efe6d5] font-medium mt-0.5">
                      {p.signSymbol} {p.signName}
                    </div>
                    <div className="text-[10px] text-[#8d8371] tabular-nums">
                      {p.formattedDegree}
                      {p.house ? ` · ${p.house}宫` : ''}
                    </div>
                  </div>
                ))}
              </div>

              {/* Aspects */}
              {report.astrology.aspects.length > 0 && (
                <div className="rounded-xl border border-[#d4af37]/18 bg-black/30 p-3 space-y-1">
                  <div className="text-xs font-semibold text-[#f2d98d]">主要本命相位</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#cfc5b2]">
                    {report.astrology.aspects.slice(0, 4).map((a, idx) => (
                      <div key={idx}>• {a.meaning}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 6. Eight Life Dimensions Panoramic Chapters */}
      <section id="sec-dimensions" className="scroll-mt-16 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d]">
              整个人生全维精批长卷
            </h3>
            <p className="text-xs text-[#9c927d] mt-0.5">
              涵盖性格、事业、财富、感情、婚姻、家庭与风水上调，每项结论均附盘面依据
            </p>
          </div>

          <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setActiveDimFilter('all')}
              className={`shrink-0 px-3 py-1.5 sm:py-1 rounded-lg text-xs border transition cursor-pointer ${
                activeDimFilter === 'all'
                  ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f8e6b0]'
                  : 'border-white/10 bg-white/[0.02] text-[#9c927d] hover:text-[#efe6d5]'
              }`}
            >
              全部展开
            </button>
            {report.dimensions.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveDimFilter(d.id)}
                className={`shrink-0 px-2.5 py-1.5 sm:py-1 rounded-lg text-xs border transition cursor-pointer ${
                  activeDimFilter === d.id
                    ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f8e6b0]'
                    : 'border-white/10 bg-white/[0.02] text-[#9c927d] hover:text-[#efe6d5]'
                }`}
              >
                {d.title.slice(0, 4)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleDimensions.map((sec) => (
            <article key={sec.id} className="gold-border-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#d4af37]/12 border border-[#d4af37]/30 flex items-center justify-center shrink-0">
                      {DIMENSION_ICONS[sec.id]}
                    </div>
                    <div>
                      <h4 className="font-seal font-bold text-base text-[#f8e6b0]">{sec.title}</h4>
                      <div className="text-[11px] text-[#8d8371]">{sec.subtitle}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#f2d98d]">
                      {sec.badge}
                    </span>
                  </div>
                </div>

                {/* Evidence Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {sec.evidenceTags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2 py-0.5 rounded bg-white/[0.04] border border-white/10 text-[#bfa365]"
                    >
                      依据：{tag}
                    </span>
                  ))}
                </div>

                <div className="text-sm font-medium text-[#f2d98d] leading-snug">{sec.headline}</div>
                <p className="text-sm text-[#d8cebb] leading-relaxed">{sec.content}</p>
              </div>

              <div className="rounded-xl bg-black/35 border border-[#d4af37]/15 p-3 space-y-1.5">
                {sec.actionableTips.map((tip, idx) => (
                  <div key={idx} className="text-xs text-[#cbbda4] leading-relaxed">
                    ✦ {tip}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 7. Interactive Ask Master + Inspect Raw Evidence */}
      <section id="sec-ask" className="scroll-mt-16 gold-border-card-strong rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
              <MessageCircleQuestion className="w-5 h-5 text-[#d4af37]" />
              问卜玄机先生 · 针对本命盘深度追问
            </h3>
            <p className="text-xs text-[#9c927d] mt-0.5">
              所有回答均锁定上方真实排盘与流年证据进行推演，不会脱离原局瞎猜
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowEvidence((v) => !v)}
            className="text-xs px-3 py-1.5 rounded-lg border border-[#d4af37]/30 bg-black/40 text-[#bfa365] hover:text-[#f2d98d] inline-flex items-center gap-1.5 cursor-pointer self-start"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>查看底层排盘硬证据 Prompt</span>
            {showEvidence ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showEvidence && (
          <pre className="rounded-xl bg-[#07070b] border border-[#d4af37]/20 p-4 text-xs text-[#bfb49f] whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto font-mono">
            {report.rawPromptEvidence}
          </pre>
        )}

        {/* Quick Questions */}
        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-1 sm:pb-0">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={chatLoading}
              onClick={() => onAskQuestion(q)}
              className="shrink-0 sm:shrink text-xs px-3.5 py-2 sm:py-1.5 rounded-full border border-[#d4af37]/28 bg-[#d4af37]/8 text-[#e9dbb9] hover:bg-[#d4af37]/18 disabled:opacity-50 transition cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Chat History */}
        {chatMessages.length > 0 && (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl p-3.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#d4af37]/14 border border-[#d4af37]/35 text-[#f8e6b0] ml-6 sm:ml-16'
                    : 'bg-black/45 border border-white/10 text-[#dfd5c3] mr-2 sm:mr-12'
                }`}
              >
                <div className="text-[11px] text-[#9c927d] mb-1">
                  {msg.role === 'user' ? `${report.input.name || '缘主'} 问` : '玄机先生批注'}
                </div>
                {msg.content}
              </div>
            ))}
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSendChat} className="flex gap-2">
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="输入想追问的问题（如：明年适合跳槽吗？）"
            className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-black/50 border border-[#d4af37]/30 px-3.5 sm:px-4 py-2.5 text-base sm:text-sm text-[#efe6d5] placeholder:text-[#6e6657] focus:outline-none focus:border-[#d4af37]"
          />
          <button
            type="submit"
            disabled={chatLoading || !questionInput.trim()}
            className="min-h-[44px] px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c4962c] text-[#110e08] font-medium text-sm flex items-center gap-1.5 disabled:opacity-45 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{chatLoading ? '推演…' : '问卜'}</span>
          </button>
        </form>
      </section>

      {/* Mobile Native Bottom App Navigation Bar */}
      <nav
        aria-label="移动端报告导航"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#d4af37]/25 bg-[#09090e]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          <button
            type="button"
            onClick={() => scrollToSection('sec-overview')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#e5dac6] active:text-[#f2d98d] cursor-pointer"
          >
            <Sun className="w-4 h-4 text-[#d4af37]" />
            <span>总览</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection(report.bazi ? 'sec-chart' : 'sec-recent')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#e5dac6] active:text-[#f2d98d] cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#d4af37]" />
            <span>{report.bazi ? '命盘' : '运势'}</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection(report.bazi ? 'sec-kline' : 'sec-chart')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#e5dac6] active:text-[#f2d98d] cursor-pointer"
          >
            <Flame className="w-4 h-4 text-[#d4af37]" />
            <span>{report.bazi ? 'K线' : '星盘'}</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('sec-dimensions')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#e5dac6] active:text-[#f2d98d] cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#d4af37]" />
            <span>精批</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('sec-ask')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#f2d98d] active:scale-95 cursor-pointer"
          >
            <MessageCircleQuestion className="w-4 h-4 text-[#f2d98d]" />
            <span>问卜</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
