import React, { useState } from 'react';
import {
  ArrowLeftRight,
  CalendarHeart,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  FileCode2,
  Flame,
  HeartHandshake,
  Home,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Sparkles,
  Sun,
  Users,
  Wand2,
} from 'lucide-react';
import type { AiSettings, ChatMessage, SynastryRelationType, SynastryReport } from '../types/oracle';
import { SynastryLineChart } from './SynastryLineChart';
import { SynastryRadarChart } from './SynastryRadarChart';

interface Props {
  report: SynastryReport;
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

const RELATION_NAME: Record<SynastryRelationType, string> = {
  love: '恋爱 / 婚姻合盘',
  business: '事业 / 创业搭档',
  family: '家庭 / 亲友相处',
};

const QUICK_SYNASTRY_QUESTIONS = [
  '我们适合今年或明年结婚 / 深度绑定吗？',
  '两个人一起住或共同办公，风水怎么布置最旺财？',
  '选哪天约会、见家长或签约合作最吉利？',
  '我们互为十神与日常相处，最需要注意什么？',
];

export const SynastryDashboard: React.FC<Props> = ({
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
  const [showEvidence, setShowEvidence] = useState(false);
  const [copied, setCopied] = useState(false);
  const [questionInput, setQuestionInput] = useState('');

  const nameA = report.personA.name || '甲方';
  const nameB = report.personB.name || '乙方';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyMarkdown = async () => {
    const lines: string[] = [
      `# ${nameA} × ${nameB} · 玄机双人合盘报告（${RELATION_NAME[report.relationType]}）`,
      `> 合盘印章：${report.sealTag} | 综合契合度：${report.overallScore}/100`,
      `\n${report.headline}\n`,
      `## 双人风水调理`,
      `- ${nameA}吉位：${report.fengShuiHarmony.personADirection}`,
      `- ${nameB}吉位：${report.fengShuiHarmony.personBDirection}`,
      `- 通关五行：${report.fengShuiHarmony.bridgeElement} | 共同吉位：${report.fengShuiHarmony.sharedDirection} | 调和色系：${report.fengShuiHarmony.sharedColor}`,
      `- 居家建议：${report.fengShuiHarmony.homeAdvice}`,
      `- 办公建议：${report.fengShuiHarmony.officeAdvice}`,
      `\n## 合盘六维深解`,
      ...report.dimensions.map(
        (d) =>
          `### ${d.title}（${d.badge}）\n**${d.headline}**\n${d.content}\n- ${d.actionableTips.join('\n- ')}`,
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

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 pt-2 sm:pt-4 pb-28 md:pb-20 space-y-5 sm:space-y-8">
      {/* 1. Hero Score & Summary */}
      <section
        id="syn-overview"
        className="scroll-mt-16 gold-border-card-strong rounded-2xl p-4 sm:p-7 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="cinnabar-seal px-3 py-1 rounded-md text-xs font-seal font-semibold tracking-wider">
                玄机合盘 · {report.sealTag}
              </span>
              <span className="text-xs px-2.5 py-1 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#f2d98d]">
                {RELATION_NAME[report.relationType]}
              </span>
              <span
                className={`text-xs px-2.5 py-1 rounded-full border ${
                  report.source === 'ai-enhanced'
                    ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#f2d98d]'
                    : 'border-white/15 bg-white/5 text-[#cfc5b2]'
                }`}
              >
                {report.source === 'ai-enhanced'
                  ? `AI 宗师深解（${report.modelName}）`
                  : '本地双盘对比引擎'}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="shrink-0 w-20 h-20 rounded-full border-2 border-[#d4af37]/70 bg-[#d4af37]/12 flex flex-col items-center justify-center shadow-[0_0_28px_-6px_rgba(212,175,55,0.45)]">
                <span className="text-3xl font-seal font-bold gold-text-gradient tabular-nums">
                  {report.overallScore}
                </span>
                <span className="text-[10px] text-[#b5aa95]">契合度</span>
              </div>
              <div>
                <h2 className="text-lg sm:text-2xl font-seal font-bold text-[#f8e6b0] leading-snug">
                  {nameA} × {nameB} · 双人合盘全书
                </h2>
                <p className="text-xs sm:text-sm text-[#dfd5c3] leading-relaxed mt-1">{report.headline}</p>
              </div>
            </div>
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
                  ? '正在生成 AI 双人合断…'
                  : aiSettings.enabled && aiSettings.apiKey.trim()
                    ? '调用 AI 宗师深解合盘'
                    : '接入 AI Key 解锁合盘深解'}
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

        {/* 5 Sub-Score Bars */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 border-t border-[#d4af37]/15">
          {(
            [
              { label: '情感共鸣', val: report.subScores.emotion, color: 'bg-rose-400' },
              { label: '沟通同频', val: report.subScores.communication, color: 'bg-sky-400' },
              { label: '财业协同', val: report.subScores.careerWealth, color: 'bg-[#d4af37]' },
              { label: '风水契合', val: report.subScores.fengShuiSync, color: 'bg-emerald-400' },
              { label: '长久稳固', val: report.subScores.longTerm, color: 'bg-amber-300' },
            ] as const
          ).map((item) => (
            <div key={item.label} className="rounded-xl bg-black/35 border border-white/5 p-3 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#b5aa95]">{item.label}</span>
                <span className="font-semibold text-[#f8e6b0] tabular-nums">{item.val}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.val}%` }} />
              </div>
            </div>
          ))}
        </div>

        {aiError && (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>AI 调用提示：{aiError}（已保留本地精确对比结论）</span>
            {aiSettings.enabled && aiSettings.apiKey.trim() && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={onEnhanceWithAi}
                className="shrink-0 px-3 py-1 rounded-lg border border-rose-300/40 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30 cursor-pointer"
              >
                立即重试
              </button>
            )}
          </div>
        )}
      </section>

      {/* 2. Dual Chart Comparison Card */}
      <section id="syn-compare" className="scroll-mt-16 gold-border-card rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#d4af37]" />
              双人命盘与星象对照
            </h3>
            <p className="text-xs text-[#9c927d] mt-0.5">
              五行强弱互补 · 天干五合与地支合冲 · 跨盘星座相位
            </p>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#f2d98d]">
            通关桥梁五行：{report.baziHighlights.bridgeElement}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch">
          {/* Person A Card */}
          <div className="lg:col-span-5 rounded-xl border border-[#d4af37]/25 bg-black/35 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-seal font-bold text-base text-[#f8e6b0]">{nameA}</span>
              <span className="text-xs text-[#bfa365]">
                {report.astroA.sunSign.symbol} {report.astroA.sunSign.name} · 月{report.astroA.moonSign.name}
              </span>
            </div>
            {report.baziA ? (
              <>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {report.baziA.pillars.map((p) => (
                    <div key={p.label} className="rounded-lg bg-white/[0.03] border border-white/10 py-2">
                      <div className="text-[10px] text-[#8d8371]">{p.label}</div>
                      <div className="font-seal font-bold text-base text-[#f2d98d] mt-0.5">{p.ganZhi}</div>
                      <div className="text-[10px] text-[#b5aa95]">{p.tenStar}</div>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-[#cfc5b2] flex flex-wrap gap-x-3 gap-y-1">
                  <span>日主：{report.baziA.dayMaster.stem}{report.baziA.dayMaster.element}（{report.baziA.dayMaster.strengthLevel}）</span>
                  <span className="text-[#f2d98d]">喜用：{report.baziA.dayMaster.favorableElements.join('、')}</span>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#b5aa95]">
                太阳{report.astroA.sunSign.name}（{report.astroA.sunSign.element}象·{report.astroA.sunSign.modality}宫）
              </p>
            )}
          </div>

          {/* Center Connector */}
          <div className="lg:col-span-1 flex lg:flex-col items-center justify-center gap-1.5 py-1">
            <div className="w-9 h-9 rounded-full border border-[#d4af37]/45 bg-[#d4af37]/12 flex items-center justify-center text-[#f2d98d]">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <span className="text-[11px] text-[#bfa365] font-seal">{report.baziHighlights.bridgeElement}通关</span>
          </div>

          {/* Person B Card */}
          <div className="lg:col-span-5 rounded-xl border border-[#d4af37]/25 bg-black/35 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-seal font-bold text-base text-[#f8e6b0]">{nameB}</span>
              <span className="text-xs text-[#bfa365]">
                {report.astroB.sunSign.symbol} {report.astroB.sunSign.name}
                {!report.astroB.isQuickZodiacOnly ? ` · 月${report.astroB.moonSign.name}` : '（速测）'}
              </span>
            </div>
            {report.baziB ? (
              <>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {report.baziB.pillars.map((p) => (
                    <div key={p.label} className="rounded-lg bg-white/[0.03] border border-white/10 py-2">
                      <div className="text-[10px] text-[#8d8371]">{p.label}</div>
                      <div className="font-seal font-bold text-base text-[#e68780] mt-0.5">{p.ganZhi}</div>
                      <div className="text-[10px] text-[#b5aa95]">{p.tenStar}</div>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-[#cfc5b2] flex flex-wrap gap-x-3 gap-y-1">
                  <span>日主：{report.baziB.dayMaster.stem}{report.baziB.dayMaster.element}（{report.baziB.dayMaster.strengthLevel}）</span>
                  <span className="text-[#f2d98d]">喜用：{report.baziB.dayMaster.favorableElements.join('、')}</span>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#b5aa95]">
                太阳{report.astroB.sunSign.name}（{report.astroB.sunSign.element}象·{report.astroB.sunSign.modality}宫·守护星{report.astroB.sunSign.ruler}）
              </p>
            )}
          </div>
        </div>

        {/* Dual Overlaid Five Elements Radar */}
        <div className="rounded-xl border border-[#d4af37]/20 bg-black/30 p-4">
          <SynastryRadarChart points={report.elementRadarComparison} nameA={nameA} nameB={nameB} />
        </div>

        {/* Mutual Ten-Gods & Ziwei Cross-Check */}
        {report.mutualTenGods && (
          <div className="rounded-xl border border-[#d4af37]/25 bg-gradient-to-br from-[#181622] to-[#101017] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-seal font-semibold text-[#f2d98d]">
                互为十神心性矩阵 & 紫微双盘照应
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#f8e6b0]">
                  {nameA}看{nameB}：{report.mutualTenGods.aToBTenStar}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-200">
                  {nameB}看{nameA}：{report.mutualTenGods.bToATenStar}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#ddd2be] leading-relaxed">
              <div className="rounded-lg bg-black/35 border border-white/5 p-3">
                • {report.mutualTenGods.aToBNote}
              </div>
              <div className="rounded-lg bg-black/35 border border-white/5 p-3">
                • {report.mutualTenGods.bToANote}
              </div>
            </div>
            <div className="text-xs text-[#c7b999] bg-black/30 rounded-lg px-3 py-2 border border-[#d4af37]/15">
              ✦ {report.mutualTenGods.ziweiCrossNote}
            </div>
          </div>
        )}

        {/* Highlights Badges */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl border border-[#d4af37]/18 bg-black/30 p-3.5 space-y-1.5 text-xs">
            <div className="font-semibold text-[#f2d98d]">八字五行互补与干支合冲</div>
            {[
              ...report.baziHighlights.elementComplementNotes,
              ...report.baziHighlights.stemInteractions,
              ...report.baziHighlights.branchInteractions,
              ...report.baziHighlights.nobleHelpNotes,
            ].map((item, i) => (
              <div key={i} className="text-[#d6cbb7] leading-relaxed">
                • {item}
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#d4af37]/18 bg-black/30 p-3.5 space-y-1.5 text-xs">
            <div className="font-semibold text-[#f2d98d]">西方跨盘星象相位</div>
            <div className="text-[#d6cbb7] leading-relaxed">• {report.astroHighlights.elementSyncNote}</div>
            {report.astroHighlights.crossAspects.length > 0 ? (
              report.astroHighlights.crossAspects.slice(0, 4).map((asp, i) => (
                <div key={i} className="text-[#c6baa4] leading-relaxed">
                  • {asp.meaning}
                </div>
              ))
            ) : (
              <div className="text-[#9c927d]">• 补充双方精确出生日期后可进一步计算太阳/月亮/金星跨盘度数相位。</div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Dual Feng Shui Harmony Zone */}
      <section id="syn-fengshui" className="scroll-mt-16 gold-border-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div>
          <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
            <Home className="w-5 h-5 text-[#d4af37]" />
            双人风水调和与空间旺运方案
          </h3>
          <p className="text-xs text-[#9c927d] mt-0.5">
            化解两人五行气场差异，给出居家同住与合作办公的最优折中方位
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-[#d4af37]/20 bg-black/35 p-3">
            <div className="text-[#8d8371]">{nameA}旺运方位</div>
            <div className="text-sm font-seal font-semibold text-[#f2d98d] mt-1">
              {report.fengShuiHarmony.personADirection}
            </div>
          </div>
          <div className="rounded-xl border border-[#d4af37]/20 bg-black/35 p-3">
            <div className="text-[#8d8371]">{nameB}旺运方位</div>
            <div className="text-sm font-seal font-semibold text-[#e68780] mt-1">
              {report.fengShuiHarmony.personBDirection}
            </div>
          </div>
          <div className="rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 p-3">
            <div className="text-[#bfa365]">双人通关调和位</div>
            <div className="text-sm font-seal font-semibold text-[#f8e6b0] mt-1">
              {report.fengShuiHarmony.sharedDirection}
            </div>
          </div>
          <div className="rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 p-3">
            <div className="text-[#bfa365]">共同开运色系</div>
            <div className="text-sm font-seal font-semibold text-[#f8e6b0] mt-1">
              {report.fengShuiHarmony.sharedColor}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-1.5">
            <div className="font-semibold text-[#f2d98d]">居家 / 卧室协同建议</div>
            <p className="text-[#d8cebb] leading-relaxed">{report.fengShuiHarmony.homeAdvice}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-1.5">
            <div className="font-semibold text-[#f2d98d]">合作 / 书房工位建议</div>
            <p className="text-[#d8cebb] leading-relaxed">{report.fengShuiHarmony.officeAdvice}</p>
          </div>
        </div>
      </section>

      {/* 3.5 Today's Interaction Temperature & Next 30-Day Auspicious Days */}
      <section className="gold-border-card rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
              <CalendarHeart className="w-5 h-5 text-[#d4af37]" />
              今日互动温度 & 未来 30 天双人良辰吉日
            </h3>
            <p className="text-xs text-[#9c927d] mt-0.5">
              依据今日干支十神感应与老黄历精筛，避开双方日支冲克日
            </p>
          </div>
        </div>

        {/* Today's Sync Card */}
        <div className="rounded-xl border border-[#d4af37]/25 bg-black/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#f8e6b0] flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-[#d4af37]" />
                {report.todaySync.dateText} · {report.todaySync.ganZhiDay}
              </span>
              <span className="px-2 py-0.5 rounded bg-white/5 text-[#d4c08f]">
                {nameA}引动「{report.todaySync.tenStarA}」
              </span>
              <span className="px-2 py-0.5 rounded bg-white/5 text-[#e69a94]">
                {nameB}引动「{report.todaySync.tenStarB}」
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#dfd5c3] leading-relaxed">{report.todaySync.summary}</p>
            <p className="text-xs text-[#bfa365]">✦ {report.todaySync.bestActionTip}</p>
          </div>

          <div className="shrink-0 w-20 h-20 rounded-full border-2 border-[#d4af37]/60 bg-[#d4af37]/10 flex flex-col items-center justify-center self-center sm:self-auto">
            <span className="text-2xl font-seal font-bold gold-text-gradient tabular-nums">
              {report.todaySync.moodScore}
            </span>
            <span className="text-[10px] text-[#b5aa95]">今日默契</span>
          </div>
        </div>

        {/* Top 5 Auspicious Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {report.auspiciousDays.map((day) => (
            <div
              key={day.solarDate}
              className="rounded-xl border border-[#d4af37]/22 bg-black/35 p-3 space-y-1.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-seal font-semibold text-sm text-[#f8e6b0] tabular-nums">
                    {day.solarDate.slice(5)}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#d4af37]/18 text-[#f2d98d] tabular-nums">
                    {day.score}分
                  </span>
                </div>
                <div className="text-[11px] text-[#9c927d] mt-0.5">
                  {day.lunarDate} · {day.weekName} · {day.ganZhi}
                </div>
                <div className="text-xs text-[#dfd5c3] mt-1.5 leading-snug">{day.reason}</div>
              </div>
              <div className="flex flex-wrap gap-1 pt-1">
                {day.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/25 text-emerald-300"
                  >
                    宜{t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Dual 15-Year Timeline */}
      <section id="syn-timeline" className="scroll-mt-16 gold-border-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div>
          <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#d4af37]" />
            双人 15 载流年走势叠加对比
          </h3>
          <p className="text-xs text-[#9c927d] mt-0.5">
            直观查看哪几年两人运势同升共振、哪几年适合一方托底另一方
          </p>
        </div>
        <SynastryLineChart points={report.dualTimeline} nameA={nameA} nameB={nameB} />
      </section>

      {/* 5. Six Synastry Deep Chapters */}
      <section className="space-y-4">
        <div>
          <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-[#d4af37]" />
            双人合盘六维精批长卷
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.dimensions.map((sec) => (
            <article key={sec.id} className="gold-border-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-seal font-bold text-base text-[#f8e6b0]">{sec.title}</h4>
                    <div className="text-[11px] text-[#8d8371]">{sec.subtitle}</div>
                  </div>
                  <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#f2d98d]">
                    {sec.badge}
                  </span>
                </div>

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

      {/* 6. Ask Synastry Master */}
      <section id="syn-ask" className="scroll-mt-16 gold-border-card-strong rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-seal font-bold text-[#f2d98d] flex items-center gap-2">
              <MessageCircleQuestion className="w-5 h-5 text-[#d4af37]" />
              问卜合盘大师 · 针对你们关系追问
            </h3>
            <p className="text-xs text-[#9c927d] mt-0.5">
              锁定上方双方排盘与跨盘对比硬证据推演
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowEvidence((v) => !v)}
            className="text-xs px-3 py-1.5 rounded-lg border border-[#d4af37]/30 bg-black/40 text-[#bfa365] hover:text-[#f2d98d] inline-flex items-center gap-1.5 cursor-pointer self-start"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>查看合盘硬证据 Prompt</span>
            {showEvidence ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showEvidence && (
          <pre className="rounded-xl bg-[#07070b] border border-[#d4af37]/20 p-4 text-xs text-[#bfb49f] whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto font-mono">
            {report.rawPromptEvidence}
          </pre>
        )}

        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-1 sm:pb-0">
          {QUICK_SYNASTRY_QUESTIONS.map((q) => (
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
                  {msg.role === 'user' ? '追问' : '玄机先生合盘批注'}
                </div>
                {msg.content}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSendChat} className="flex gap-2">
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="输入想追问的合盘问题（如：适合同居/创业吗？如何化解摩擦？）"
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
        aria-label="移动端合盘导航"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#d4af37]/25 bg-[#09090e]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          <button
            type="button"
            onClick={() => scrollToSection('syn-overview')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#e5dac6] active:text-[#f2d98d] cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#d4af37]" />
            <span>总览</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('syn-compare')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#e5dac6] active:text-[#f2d98d] cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#d4af37]" />
            <span>对比</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('syn-fengshui')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#e5dac6] active:text-[#f2d98d] cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#d4af37]" />
            <span>风水</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('syn-timeline')}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#e5dac6] active:text-[#f2d98d] cursor-pointer"
          >
            <Flame className="w-4 h-4 text-[#d4af37]" />
            <span>走势</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('syn-ask')}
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
