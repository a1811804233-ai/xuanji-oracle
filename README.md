# 玄机阁 · XuanJi Oracle

东方新中式 · 暗金玄学风的**八字命理 × 紫微参断 × 西方星盘 × 人生 K 线**全景测算网页应用。

- 在线体验：https://a1811804233-ai.github.io/xuanji-oracle/

## 核心特性

1. **确定性排盘（零幻觉）**
   - 基于 [`6tail/tyme4ts`](https://github.com/6tail/tyme4ts) 实现公农历/闰月转换、经度与均时差真太阳时校正、四柱十神、藏干、纳音、十二长生、空亡、大运流年及实时老黄历。
   - 基于 [`SylarLong/iztro`](https://github.com/SylarLong/iztro) 同步排出紫微斗数命宫、财帛、官禄、夫妻主星与四化参断。
   - 基于 [`cosinekitty/astronomy`](https://github.com/cosinekitty/astronomy) 纯前端实算太阳、月亮、各大行星黄道度数、上升点、天顶及相位与今日行运天象。
2. **全景运势与可视化**
   - **近期运势罗盘**：今日运势、本周气运、本月运程、当年流年四维切换。
   - **85 载人生 K 线**：交互式查看十年大运与逐年流年走势及详细批注。
   - **八维人生长卷**：涵盖命局总断、性格天赋、事业仕途、财富聚财、感情桃花、婚姻伴侣、家庭六亲、居家风水与身心养生。
3. **证据链 Prompt 与自带 Key 接入**
   - 开箱即用本地排盘与规则解析；支持在右上角配置个人 API Key（DeepSeek / Google Gemini / Kimi / SiliconFlow / OpenAI 兼容协议，仅存当前浏览器 `localStorage`），解锁大模型深度批注与多轮追问。

## 本地开发

```bash
npm install
npm run dev
```

## 构建

```bash
npm run lint
npm run build
```
