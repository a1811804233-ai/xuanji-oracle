import { useEffect, useState } from 'react';
import { ChevronLeft, History, KeyRound, Sparkles, Trash2, X } from 'lucide-react';
import { AiSettingsModal } from './components/AiSettingsModal';
import { BaguaCompassBg } from './components/BaguaCompassBg';
import { InputAltar } from './components/InputAltar';
import { ReportDashboard } from './components/ReportDashboard';
import { SynastryDashboard } from './components/SynastryDashboard';
import {
  askOracleMaster,
  askSynastryMaster,
  enhanceReportWithAI,
  enhanceSynastryWithAI,
  generateLocalMasterReport,
  generateLocalSynastryReport,
} from './services/oracleService';
import type {
  AiSettings,
  ChatMessage,
  OracleFullReport,
  OracleInput,
  SynastryRelationType,
  SynastryReport,
} from './types/oracle';

const STORAGE_SETTINGS_KEY = 'xuanji_ai_settings_v1';
const STORAGE_HISTORY_KEY = 'xuanji_saved_reports_v1';
const STORAGE_SYNASTRY_KEY = 'xuanji_saved_synastry_v1';

const DEFAULT_INPUT: OracleInput = {
  name: '',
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
};

const DEFAULT_PERSON_B: OracleInput = {
  name: '',
  mode: 'synastry',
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
};

const DEFAULT_AI_SETTINGS: AiSettings = {
  enabled: false,
  providerPreset: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
};

export function App() {
  const [input, setInput] = useState<OracleInput>(DEFAULT_INPUT);
  const [personB, setPersonB] = useState<OracleInput>(DEFAULT_PERSON_B);
  const [relationType, setRelationType] = useState<SynastryRelationType>('love');

  const [report, setReport] = useState<OracleFullReport | null>(null);
  const [synastryReport, setSynastryReport] = useState<SynastryReport | null>(null);
  const [savedReports, setSavedReports] = useState<OracleFullReport[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      return raw ? (JSON.parse(raw) as OracleFullReport[]) : [];
    } catch {
      return [];
    }
  });
  const [savedSynastryReports, setSavedSynastryReports] = useState<SynastryReport[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SYNASTRY_KEY);
      return raw ? (JSON.parse(raw) as SynastryReport[]) : [];
    } catch {
      return [];
    }
  });
  const [historyTab, setHistoryTab] = useState<'single' | 'synastry'>('single');
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);

  const [aiSettings, setAiSettings] = useState<AiSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
      return raw ? { ...DEFAULT_AI_SETTINGS, ...(JSON.parse(raw) as Partial<AiSettings>) } : DEFAULT_AI_SETTINGS;
    } catch {
      return DEFAULT_AI_SETTINGS;
    }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(aiSettings));
    } catch {
      // Ignore storage quota errors
    }
  }, [aiSettings]);

  const hasActiveResult = Boolean(report || synastryReport);

  // Support mobile swipe-back / browser Back button to return cleanly from any Report view to Input
  useEffect(() => {
    const handlePopState = () => {
      setReport(null);
      setSynastryReport(null);
      setShowHistoryDrawer(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const pushReportHistory = () => {
    if (!hasActiveResult) {
      try {
        window.history.pushState({ view: 'report' }, '');
      } catch {
        // Ignore
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReportView = (nextReport: OracleFullReport) => {
    pushReportHistory();
    setSynastryReport(null);
    setReport(nextReport);
  };

  const openSynastryView = (nextSynastry: SynastryReport) => {
    pushReportHistory();
    setReport(null);
    setSynastryReport(nextSynastry);
  };

  const handleReturnToInput = () => {
    setShowHistoryDrawer(false);
    if (report || synastryReport) {
      setReport(null);
      setSynastryReport(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (window.history.state?.view === 'report') {
        try {
          window.history.back();
        } catch {
          // Ignore
        }
      }
    }
  };

  const persistHistory = (nextList: OracleFullReport[]) => {
    setSavedReports(nextList);
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(nextList.slice(0, 8)));
    } catch {
      // Ignore
    }
  };

  const persistSynastryHistory = (nextList: SynastryReport[]) => {
    setSavedSynastryReports(nextList);
    try {
      localStorage.setItem(STORAGE_SYNASTRY_KEY, JSON.stringify(nextList.slice(0, 8)));
    } catch {
      // Ignore
    }
  };

  const handleGenerate = async (
    overrideInput?: OracleInput,
    overridePersonB?: OracleInput,
    overrideRel?: SynastryRelationType,
  ) => {
    const activeInput = overrideInput ?? input;
    const activePersonB = overridePersonB ?? personB;
    const activeRel = overrideRel ?? relationType;
    setAiError(null);
    setChatMessages([]);

    if (activeInput.mode === 'synastry') {
      const localSyn = generateLocalSynastryReport(activeInput, activePersonB, activeRel);
      openSynastryView(localSyn);
      persistSynastryHistory(
        [localSyn, ...savedSynastryReports.filter((r) => r.id !== localSyn.id)].slice(0, 8),
      );

      if (aiSettings.enabled && aiSettings.apiKey.trim()) {
        setAiLoading(true);
        try {
          const upgraded = await enhanceSynastryWithAI(localSyn, aiSettings);
          setSynastryReport(upgraded);
          persistSynastryHistory(
            [upgraded, ...savedSynastryReports.filter((r) => r.id !== upgraded.id)].slice(0, 8),
          );
        } catch (err) {
          setAiError(err instanceof Error ? err.message : '大模型生成异常');
        } finally {
          setAiLoading(false);
        }
      }
      return;
    }

    const localReport = generateLocalMasterReport(activeInput);
    openReportView(localReport);
    persistHistory([localReport, ...savedReports.filter((r) => r.id !== localReport.id)].slice(0, 8));

    if (aiSettings.enabled && aiSettings.apiKey.trim()) {
      setAiLoading(true);
      try {
        const upgraded = await enhanceReportWithAI(localReport, aiSettings);
        setReport(upgraded);
        persistHistory([upgraded, ...savedReports.filter((r) => r.id !== upgraded.id)].slice(0, 8));
      } catch (err) {
        setAiError(err instanceof Error ? err.message : '大模型生成异常');
      } finally {
        setAiLoading(false);
      }
    }
  };

  const handleEnhanceCurrent = async () => {
    if (!report && !synastryReport) return;
    setAiError(null);
    setAiLoading(true);
    try {
      if (synastryReport) {
        const upgraded = await enhanceSynastryWithAI(synastryReport, aiSettings);
        setSynastryReport(upgraded);
        persistSynastryHistory(
          [upgraded, ...savedSynastryReports.filter((r) => r.id !== upgraded.id)].slice(0, 8),
        );
      } else if (report) {
        const upgraded = await enhanceReportWithAI(report, aiSettings);
        setReport(upgraded);
        persistHistory([upgraded, ...savedReports.filter((r) => r.id !== upgraded.id)].slice(0, 8));
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : '大模型增强失败');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAskQuestion = async (q: string) => {
    if (!report && !synastryReport) return;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatLoading(true);

    try {
      const reply = synastryReport
        ? await askSynastryMaster(q, synastryReport, chatMessages, aiSettings)
        : await askOracleMaster(q, report!, chatMessages, aiSettings);
      const botMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
      };
      setChatMessages([...nextHistory, botMsg]);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `e_${Date.now()}`,
        role: 'assistant',
        content: `抱歉，当前模型追问接口出现异常：${err instanceof Error ? err.message : '未知错误'}`,
        timestamp: new Date().toISOString(),
      };
      setChatMessages([...nextHistory, errMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  const isAiReady = aiSettings.enabled && aiSettings.apiKey.trim().length > 0;
  const mobileTitle = synastryReport
    ? `${synastryReport.personA.name || '甲方'} × ${synastryReport.personB.name || '乙方'}`
    : report
      ? `${report.input.name || '缘主'} · 命理全书`
      : '';

  const historyDrawerHeader = (
    <div className="flex items-center justify-between gap-2 px-1 shrink-0">
      <div className="inline-flex rounded-lg bg-black/45 p-0.5 border border-[#d4af37]/20 text-[11px]">
        <button
          type="button"
          onClick={() => setHistoryTab('single')}
          className={`px-2.5 py-1 rounded-md cursor-pointer ${
            historyTab === 'single' ? 'bg-[#d4af37]/22 text-[#f8e6b0]' : 'text-[#9c927d]'
          }`}
        >
          单人 ({savedReports.length})
        </button>
        <button
          type="button"
          onClick={() => setHistoryTab('synastry')}
          className={`px-2.5 py-1 rounded-md cursor-pointer ${
            historyTab === 'synastry' ? 'bg-[#d4af37]/22 text-[#f8e6b0]' : 'text-[#9c927d]'
          }`}
        >
          合盘 ({savedSynastryReports.length})
        </button>
      </div>

      <div className="flex items-center gap-3 text-xs">
        <button
          type="button"
          onClick={() => {
            if (historyTab === 'single') persistHistory([]);
            else persistSynastryHistory([]);
            setShowHistoryDrawer(false);
          }}
          className="text-rose-300/80 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" /> 清空
        </button>
        <button
          type="button"
          onClick={() => setShowHistoryDrawer(false)}
          className="sm:hidden text-[#9c927d] hover:text-[#f2d98d] p-1"
          aria-label="关闭档案"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  const historyDrawerList =
    historyTab === 'single' ? (
      savedReports.length > 0 ? (
        savedReports.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              openReportView(item);
              setInput(item.input);
              setChatMessages([]);
              setShowHistoryDrawer(false);
            }}
            className="w-full text-left px-3 py-2.5 rounded-xl bg-white/[0.02] hover:bg-[#d4af37]/12 transition cursor-pointer border border-white/5"
          >
            <div className="text-xs font-medium text-[#f2d98d]">
              {item.input.name || '缘主'} · {item.oracleSealTag}
            </div>
            <div className="text-[11px] text-[#8d8371] mt-0.5">
              {new Date(item.createdAt).toLocaleString()}
            </div>
          </button>
        ))
      ) : (
        <div className="text-xs text-[#8d8371] text-center py-4">暂无单人测算档案</div>
      )
    ) : savedSynastryReports.length > 0 ? (
      savedSynastryReports.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => {
            openSynastryView(item);
            setInput({ ...item.personA, mode: 'synastry' });
            setPersonB({ ...item.personB, mode: 'synastry' });
            setRelationType(item.relationType);
            setChatMessages([]);
            setShowHistoryDrawer(false);
          }}
          className="w-full text-left px-3 py-2.5 rounded-xl bg-white/[0.02] hover:bg-[#d4af37]/12 transition cursor-pointer border border-white/5"
        >
          <div className="text-xs font-medium text-[#f2d98d]">
            {item.personA.name || '甲方'} × {item.personB.name || '乙方'} · {item.overallScore}分
          </div>
          <div className="text-[11px] text-[#8d8371] mt-0.5">
            {item.sealTag} · {new Date(item.createdAt).toLocaleString()}
          </div>
        </button>
      ))
    ) : (
      <div className="text-xs text-[#8d8371] text-center py-4">暂无双人合盘档案</div>
    );

  return (
    <div className="min-h-screen bg-xuanji-canvas relative overflow-x-hidden">
      {/* Subtle Ambient Rotating Compass */}
      <BaguaCompassBg className="fixed -top-28 -right-28 w-[320px] h-[320px] sm:-top-44 sm:-right-44 sm:w-[520px] sm:h-[520px] z-0" />
      <BaguaCompassBg className="fixed -bottom-36 -left-32 w-[300px] h-[300px] sm:-bottom-52 sm:-left-48 sm:w-[480px] sm:h-[480px] z-0 opacity-60" />

      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-[#d4af37]/18 bg-[#08080c]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {hasActiveResult && (
              <button
                type="button"
                onClick={handleReturnToInput}
                aria-label="返回重新起盘"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 -ml-1 rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#f8e6b0] text-xs font-medium hover:bg-[#d4af37]/20 active:scale-95 transition cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>返回</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReturnToInput}
              className={`flex items-center gap-2 cursor-pointer group min-w-0 ${hasActiveResult ? 'hidden sm:flex' : 'flex'}`}
            >
              <span className="cinnabar-seal w-8 h-8 rounded-lg flex items-center justify-center font-seal font-bold text-sm shrink-0">
                玄
              </span>
              <div className="text-left min-w-0">
                <div className="font-seal font-bold text-base text-[#f8e6b0] leading-none group-hover:text-[#d4af37] transition">
                  玄机阁
                </div>
                <div className="text-[10px] text-[#8d8371] tracking-widest mt-0.5 truncate">
                  XUANJI ORACLE · 命理星盘
                </div>
              </div>
            </button>

            {hasActiveResult && (
              <div className="sm:hidden text-sm font-seal font-semibold text-[#f8e6b0] truncate">
                {mobileTitle}
              </div>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {(savedReports.length > 0 || savedSynastryReports.length > 0) && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowHistoryDrawer((v) => !v)}
                  className="px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-xl border border-[#d4af37]/25 bg-white/[0.03] text-xs text-[#dfd5c3] hover:border-[#d4af37]/50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <History className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span className="hidden sm:inline">
                    命盘档案 ({savedReports.length + savedSynastryReports.length})
                  </span>
                  <span className="sm:hidden">
                    {savedReports.length + savedSynastryReports.length}
                  </span>
                </button>

                {showHistoryDrawer && (
                  <div
                    role="dialog"
                    aria-label="命盘档案"
                    className="hidden sm:flex sm:flex-col absolute right-0 mt-2 w-80 rounded-xl gold-border-card-strong p-3 z-50 max-h-[70vh]"
                  >
                    {historyDrawerHeader}
                    <div className="mt-2 space-y-2 overflow-y-auto flex-1 pr-0.5">
                      {historyDrawerList}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                isAiReady
                  ? 'border-[#d4af37]/60 bg-[#d4af37]/16 text-[#f8e6b0]'
                  : 'border-[#d4af37]/25 bg-white/[0.03] text-[#cfc5b2] hover:border-[#d4af37]/50'
              }`}
            >
              {isAiReady ? (
                <Sparkles className="w-3.5 h-3.5 text-[#f2d98d] shrink-0" />
              ) : (
                <KeyRound className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
              )}
              <span className="hidden sm:inline">
                {isAiReady ? `AI 已就绪 (${aiSettings.model})` : '本地预置 AI 接口'}
              </span>
              <span className="sm:hidden">{isAiReady ? 'AI 已就绪' : 'AI 接口'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 pt-2 sm:pt-4">
        {synastryReport ? (
          <SynastryDashboard
            report={synastryReport}
            aiSettings={aiSettings}
            aiLoading={aiLoading}
            aiError={aiError}
            chatMessages={chatMessages}
            chatLoading={chatLoading}
            onEnhanceWithAi={handleEnhanceCurrent}
            onOpenAiSettings={() => setSettingsOpen(true)}
            onAskQuestion={handleAskQuestion}
            onReset={handleReturnToInput}
          />
        ) : report ? (
          <ReportDashboard
            report={report}
            aiSettings={aiSettings}
            aiLoading={aiLoading}
            aiError={aiError}
            chatMessages={chatMessages}
            chatLoading={chatLoading}
            onEnhanceWithAi={handleEnhanceCurrent}
            onOpenAiSettings={() => setSettingsOpen(true)}
            onAskQuestion={handleAskQuestion}
            onReset={handleReturnToInput}
          />
        ) : (
          <InputAltar
            input={input}
            personB={personB}
            relationType={relationType}
            savedProfiles={savedReports}
            onChange={setInput}
            onChangePersonB={setPersonB}
            onChangeRelationType={setRelationType}
            onSubmit={handleGenerate}
          />
        )}
      </main>

      {/* Mobile Bottom Sheet & Desktop Backdrop outside backdrop-blur header */}
      {showHistoryDrawer && (
        <>
          <div
            className="hidden sm:block fixed inset-0 z-20 bg-transparent"
            onClick={() => setShowHistoryDrawer(false)}
          />
          <div className="sm:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <div
              className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
              onClick={() => setShowHistoryDrawer(false)}
            />
            <div
              role="dialog"
              aria-label="命盘档案"
              className="relative z-10 w-full rounded-t-2xl gold-border-card-strong p-3.5 pb-safe flex flex-col max-h-[78vh] shadow-2xl"
            >
              <div className="w-10 h-1 rounded-full bg-[#d4af37]/35 mx-auto mb-2.5 shrink-0" />
              {historyDrawerHeader}
              <div className="mt-2.5 space-y-2 overflow-y-auto flex-1 pr-0.5">
                {historyDrawerList}
              </div>
            </div>
          </div>
        </>
      )}

      {settingsOpen && (
        <AiSettingsModal
          open={settingsOpen}
          settings={aiSettings}
          onClose={() => setSettingsOpen(false)}
          onSave={setAiSettings}
        />
      )}
    </div>
  );
}

export default App;
