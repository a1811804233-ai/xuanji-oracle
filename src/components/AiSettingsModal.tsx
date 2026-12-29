import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { fetchAvailableModels, testAiConnection } from '../services/oracleService';
import type { AiSettings } from '../types/oracle';

interface Props {
  open: boolean;
  settings: AiSettings;
  onClose: () => void;
  onSave: (next: AiSettings) => void;
}

const PRESETS: Array<{
  id: AiSettings['providerPreset'];
  label: string;
  baseUrl: string;
  model: string;
}> = [
  { id: 'deepseek', label: 'DeepSeek 官方', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  {
    id: 'gemini',
    label: 'Google Gemini (AI Studio)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-flash-latest',
  },
  { id: 'moonshot', label: 'Kimi / Moonshot', baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
  { id: 'siliconflow', label: '硅基流动 SiliconFlow', baseUrl: 'https://api.siliconflow.cn/v1', model: 'deepseek-ai/DeepSeek-V3' },
  { id: 'openai', label: 'OpenAI 兼容', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { id: 'custom', label: '自定义接口', baseUrl: '', model: '' },
];

const GEMINI_MODELS = [
  'gemini-flash-latest',
  'gemini-3-flash-preview',
  'gemini-3.8-flash',
  'gemini-4-neon',
];

export const AiSettingsModal: React.FC<Props> = ({ open, settings, onClose, onSave }) => {
  const [draft, setDraft] = useState<AiSettings>(settings);
  const [testing, setTesting] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

  const handlePreset = (presetId: AiSettings['providerPreset']) => {
    const p = PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setStatusMsg(null);
    setFetchedModels([]);
    setDraft((prev) => ({
      ...prev,
      providerPreset: presetId,
      baseUrl: p.baseUrl || prev.baseUrl,
      model: p.model || prev.model,
    }));
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    setStatusMsg(null);
    try {
      const models = await fetchAvailableModels(draft);
      setFetchedModels(models);
      if (models.length === 0) {
        setStatusMsg({ ok: false, text: '接口返回成功，但未发现可用的对话模型' });
      } else {
        setStatusMsg({ ok: true, text: `已获取 ${models.length} 个当前 Key 可用模型，点击下方标签即可选用` });
        if (!models.includes(draft.model)) {
          const preferred =
            models.find((m) => m.includes('flash') && !m.includes('2.5')) ??
            models.find((m) => m.includes('gemini-3') || m.includes('gemini-4')) ??
            models[0];
          setDraft((prev) => ({ ...prev, model: preferred }));
        }
      }
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? `拉取模型列表失败：${err.message}` : '拉取模型列表失败',
      });
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setStatusMsg(null);
    try {
      const reply = await testAiConnection(draft);
      setStatusMsg({ ok: true, text: `连通成功：${reply}` });
    } catch (err) {
      const raw = err instanceof Error ? err.message : '连接失败，请核对 Endpoint 与 Key';
      const hint = raw.includes('404')
        ? '（提示：该模型名可能已下线或无权限，可点模型输入框右侧「拉取可用模型」查看当前 Key 支持的模型）'
        : '';
      setStatusMsg({
        ok: false,
        text: `${raw}${hint}`,
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="gold-border-card-strong rounded-t-2xl sm:rounded-2xl w-full max-w-lg p-5 sm:p-6 pb-safe space-y-4 relative max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[#d4af37]/35 mx-auto -mt-1 mb-1 sm:hidden" />
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 text-[#9c927d] hover:text-[#f2d98d] cursor-pointer"
          aria-label="关闭设置"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/35 flex items-center justify-center text-[#f2d98d]">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-seal font-semibold text-lg text-[#f8e6b0]">本地预置 AI 宗师接口</h3>
            <p className="text-xs text-[#9c927d]">不填 Key 也可完整使用本地排盘与规则引擎；填入后可解锁大模型深度批断</p>
          </div>
        </div>

        {/* Enable switch */}
        <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/25 bg-black/35 px-4 py-3 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[#efe6d5]">启用外部大模型深度解读与追问</div>
            <div className="text-xs text-[#8d8371]">开启后点击「AI 宗师深解」或底部追问将直连你配置的模型</div>
          </div>
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
            className="w-4 h-4 accent-[#d4af37]"
          />
        </label>

        {/* Provider Presets */}
        <div className="space-y-1.5">
          <label className="text-xs text-[#b5aa95] block">接口预设模板（OpenAI 兼容协议）</label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePreset(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                  draft.providerPreset === p.id
                    ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f8e6b0]'
                    : 'border-[#d4af37]/20 bg-white/[0.02] text-[#a99e8a] hover:text-[#efe6d5]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Gemini quick guide */}
        {draft.providerPreset === 'gemini' && (
          <div className="rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/8 p-3 text-xs text-[#ddd2be] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#f2d98d]">Google Gemini OpenAI 兼容模式</span>
              <a
                href="https://aistudio.google.com/app/api-keys"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#f2d98d] underline underline-offset-2 hover:brightness-110"
              >
                前往 AI Studio 获取 Key <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <p className="text-[11px] text-[#b5aa95]">
              旧版 2.5 系列已对新用户下线，推荐选用下方现役模型，或填好 Key 后点「拉取可用模型」自动匹配：
            </p>
            <div className="flex flex-wrap gap-1.5">
              {GEMINI_MODELS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDraft({ ...draft, model: m })}
                  className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                    draft.model === m
                      ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f8e6b0]'
                      : 'border-white/15 bg-black/30 text-[#b5aa95] hover:text-[#efe6d5]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Fields */}
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[#b5aa95] block mb-1">API Base URL</label>
            <input
              type="text"
              value={draft.baseUrl}
              onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
              placeholder="https://api.deepseek.com/v1"
              className="w-full min-h-[42px] rounded-xl bg-black/45 border border-[#d4af37]/25 px-3.5 py-2 text-base sm:text-sm text-[#efe6d5] focus:outline-none focus:border-[#d4af37]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-[#b5aa95]">模型名称 (Model)</label>
              <button
                type="button"
                disabled={fetchingModels || !draft.apiKey.trim() || !draft.baseUrl.trim()}
                onClick={handleFetchModels}
                className="inline-flex items-center gap-1 text-[11px] text-[#f2d98d] hover:underline disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${fetchingModels ? 'animate-spin' : ''}`} />
                {fetchingModels ? '拉取中…' : '拉取当前 Key 可用模型'}
              </button>
            </div>
            <input
              type="text"
              value={draft.model}
              onChange={(e) => setDraft({ ...draft, model: e.target.value })}
              placeholder="deepseek-chat"
              className="w-full min-h-[42px] rounded-xl bg-black/45 border border-[#d4af37]/25 px-3.5 py-2 text-base sm:text-sm text-[#efe6d5] focus:outline-none focus:border-[#d4af37]"
            />
            {fetchedModels.length > 0 && (
              <div className="mt-2 max-h-24 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-lg bg-black/35 border border-[#d4af37]/15">
                {fetchedModels.slice(0, 24).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDraft({ ...draft, model: m })}
                    className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                      draft.model === m
                        ? 'border-[#d4af37] bg-[#d4af37]/22 text-[#f8e6b0]'
                        : 'border-white/10 bg-white/[0.03] text-[#c7bba5] hover:text-[#f2d98d]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-xs text-[#b5aa95] block mb-1">API Key</label>
            <input
              type="password"
              value={draft.apiKey}
              onChange={(e) => {
                const val = e.target.value;
                setDraft((prev) => ({
                  ...prev,
                  apiKey: val,
                  enabled: !prev.apiKey && val.trim().length > 0 ? true : prev.enabled,
                }));
              }}
              placeholder={draft.providerPreset === 'gemini' ? 'AIza...' : 'sk-...'}
              className="w-full min-h-[42px] rounded-xl bg-black/45 border border-[#d4af37]/25 px-3.5 py-2 text-base sm:text-sm text-[#efe6d5] focus:outline-none focus:border-[#d4af37]"
            />
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-[#d4af37]/8 border border-[#d4af37]/20 p-3 text-xs text-[#c6baa4]">
          <ShieldCheck className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
          <span>你的 API Key 仅存储在当前浏览器的 localStorage 中，由浏览器直接请求你指定的接口地址，不经过任何后端中转。</span>
        </div>

        {statusMsg && (
          <div
            className={`text-xs rounded-lg px-3 py-2 border break-words ${
              statusMsg.ok
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={testing || !draft.apiKey.trim() || !draft.baseUrl.trim()}
            onClick={handleTest}
            className="px-4 py-2 rounded-xl border border-[#d4af37]/35 text-xs text-[#f2d98d] hover:bg-[#d4af37]/12 disabled:opacity-45 cursor-pointer"
          >
            {testing ? '测试连通中…' : '测试接口连通性'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs text-[#9c927d] hover:text-[#efe6d5] cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c4962c] text-[#110e08] font-medium text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              保存配置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
