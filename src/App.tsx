import { useEffect, useState } from 'react';
import { History, KeyRound, Sparkles, Trash2 } from 'lucide-react';
import { AiSettingsModal } from './components/AiSettingsModal';
import { BaguaCompassBg } from './components/BaguaCompassBg';
import { InputAltar } from './components/InputAltar';
import { ReportDashboard } from './components/ReportDashboard';
import {
  askOracleMaster,
  enhanceReportWithAI,
  generateLocalMasterReport,
} from './services/oracleService';
import type { AiSettings, ChatMessage, OracleFullReport, OracleInput } from './types/oracle';

const STORAGE_SETTINGS_KEY = 'xuanji_ai_settings_v1';
const STORAGE_HISTORY_KEY = 'xuanji_saved_reports_v1';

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

const DEFAULT_AI_SETTINGS: AiSettings = {
  enabled: false,
  providerPreset: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
};

export function App() {
  const [input, setInput] = useState<OracleInput>(DEFAULT_INPUT);
  const [report, setReport] = useState<OracleFullReport | null>(null);
  const [savedReports, setSavedReports] = useState<OracleFullReport[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      return raw ? (JSON.parse(raw) as OracleFullReport[]) : [];
    } catch {
      return [];
    }
  });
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

  const persistHistory = (nextList: OracleFullReport[]) => {
    setSavedReports(nextList);
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(nextList.slice(0, 8)));
    } catch {
      // Ignore
    }
  };

  const handleGenerateReport = async (overrideInput?: OracleInput) => {
    const activeInput = overrideInput ?? input;
    setAiError(null);
    setChatMessages([]);

    const localReport = generateLocalMasterReport(activeInput);
    setReport(localReport);
    persistHistory([localReport, ...savedReports.filter((r) => r.id !== localReport.id)].slice(0, 8));
    window.scrollTo({ top: 0, behavior: 'smooth' });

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
    if (!report) return;
    setAiError(null);
    setAiLoading(true);
    try {
      const upgraded = await enhanceReportWithAI(report, aiSettings);
      setReport(upgraded);
      persistHistory([upgraded, ...savedReports.filter((r) => r.id !== upgraded.id)].slice(0, 8));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : '大模型增强失败');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAskQuestion = async (q: string) => {
    if (!report) return;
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
      const reply = await askOracleMaster(q, report, chatMessages, aiSettings);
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

  return (
    <div className="min-h-screen bg-xuanji-canvas relative overflow-x-hidden">
      {/* Subtle Ambient Rotating Compass */}
      <BaguaCompassBg className="fixed -top-44 -right-44 w-[520px] h-[520px] z-0" />
      <BaguaCompassBg className="fixed -bottom-52 -left-48 w-[480px] h-[480px] z-0 opacity-60" />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#d4af37]/18 bg-[#08080c]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setReport(null)}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <span className="cinnabar-seal w-8 h-8 rounded-lg flex items-center justify-center font-seal font-bold text-sm">
              玄
            </span>
            <div className="text-left">
              <div className="font-seal font-bold text-base text-[#f8e6b0] leading-none group-hover:text-[#d4af37] transition">
                玄机阁
              </div>
              <div className="text-[10px] text-[#8d8371] tracking-widest mt-0.5">
                XUANJI ORACLE · 命理星盘
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {savedReports.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowHistoryDrawer((v) => !v)}
                  className="px-3 py-1.5 rounded-xl border border-[#d4af37]/25 bg-white/[0.03] text-xs text-[#dfd5c3] hover:border-[#d4af37]/50 flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>命盘档案 ({savedReports.length})</span>
                </button>

                {showHistoryDrawer && (
                  <div className="absolute right-0 mt-2 w-72 rounded-xl gold-border-card-strong p-2 space-y-1 z-40">
                    <div className="px-2 py-1 text-[11px] text-[#9c927d] flex items-center justify-between">
                      <span>最近测算档案</span>
                      <button
                        type="button"
                        onClick={() => {
                          persistHistory([]);
                          setShowHistoryDrawer(false);
                        }}
                        className="text-rose-300/80 hover:text-rose-300 inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> 清空
                      </button>
                    </div>
                    {savedReports.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setReport(item);
                          setInput(item.input);
                          setChatMessages([]);
                          setShowHistoryDrawer(false);
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#d4af37]/12 transition cursor-pointer"
                      >
                        <div className="text-xs font-medium text-[#f2d98d]">
                          {item.input.name || '缘主'} · {item.oracleSealTag}
                        </div>
                        <div className="text-[10px] text-[#8d8371] mt-0.5">
                          {new Date(item.createdAt).toLocaleString()}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition cursor-pointer ${
                aiSettings.enabled && aiSettings.apiKey.trim()
                  ? 'border-[#d4af37]/60 bg-[#d4af37]/16 text-[#f8e6b0]'
                  : 'border-[#d4af37]/25 bg-white/[0.03] text-[#cfc5b2] hover:border-[#d4af37]/50'
              }`}
            >
              {aiSettings.enabled && aiSettings.apiKey.trim() ? (
                <Sparkles className="w-3.5 h-3.5 text-[#f2d98d]" />
              ) : (
                <KeyRound className="w-3.5 h-3.5 text-[#d4af37]" />
              )}
              <span>
                {aiSettings.enabled && aiSettings.apiKey.trim()
                  ? `AI 已就绪 (${aiSettings.model})`
                  : '本地预置 AI 接口'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 pt-4">
        {!report ? (
          <InputAltar input={input} onChange={setInput} onSubmit={handleGenerateReport} />
        ) : (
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
            onReset={() => setReport(null)}
          />
        )}
      </main>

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
