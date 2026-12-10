# SecoTrend 妙懂趋势

A 股分时图加速回顾 App。React Native + Skia，Android / iOS 一套代码。

## 核心设计

回放时钟 `t`（距 9:30 的秒数）驻留在 UI 线程的 SharedValue 里，绘制在 worklet 中
直接读它，**整条链路不经过 JS 线程**，所以 100× / 300× 倍速下也不会因为 React
重渲染而掉帧。

```
SharedValue t ──> useFrameCallback 推进（跟屏幕刷新同步）
       │
       ├──> useDerivedValue (worklet) ──> Skia Picture ──> GPU 合成      动态层
       │
       └──> useAnimatedReaction 节流 80ms ──> React state ──> 五档/明细  同步层
```

- **动态层**（价格线、均价线、成交量柱、当前点）：Skia Picture 逐帧录制。
- **静态层**（网格、坐标轴刻度）：普通 RN 组件，回放时不重绘。
- **同步层**（五档盘口、逐笔明细、价格区）：节流后走 React state，15Hz 足够。

## 目录

```
src/
  theme.ts                    配色（涨红跌绿，改这里全局生效）
  types.ts                    数据结构
  core/
    session.ts                交易时段与时钟换算
    replay.ts                 回放内核：时钟推进、倍速、JS 同步
    derive.ts                 任意一分钟的行情快照（累计量预计算，O(1) 查询）
    axis.ts                   分时图纵轴与画布分区
    format.ts                 数字格式化
  data/mock.ts                模拟一个完整交易日（数值对齐参考截图）
  components/
    TimeShareChart.tsx        Skia 分时图
    BookPanel.tsx             五档盘口 + 逐笔明细
    ReplayBar.tsx             播放 / 进度拖动 / 倍速档位 / 沉浸模式
    Header.tsx  QuotePanel.tsx  PeriodTabs.tsx
  screens/StockDetailScreen.tsx
```

## 运行

```bash
npm install --legacy-peer-deps
npx expo run:ios        # 需要 macOS + Xcode
npx expo run:android    # 需要 JDK 17+ 与 Android SDK
```

Skia 是原生模块，**Expo Go 里跑不了**，必须用 development build。

## 接入真实数据

把 `src/data/mock.ts` 的 `buildSession()` 换成接口拉取，返回同样的 `SessionData`
结构即可，上层回放与绘制代码不用动。

```ts
interface SessionData {
  quote: Quote;            // 基础行情
  minutes: MinutePoint[];  // 241 个点：index 0 = 9:30，index 240 = 15:00
  books: OrderBook[];      // 与 minutes 等长，按 index 取当日盘口
  ticks: Tick[];           // 全天逐笔，按时间升序
}
```

## 现状

- [x] 分时图（价格线 / 均价线 / 成交量柱 / 坐标轴）
- [x] 五档盘口 + 买卖力道条 + 逐笔明细
- [x] 回放：1× 2× 5× 10× 30× 100× 300×，支持拖动进度
- [x] 沉浸模式（隐藏状态栏与顶部信息，给系统录屏用）+ 禁止自动锁屏
- [ ] 五日 / K 线等其余周期（Tab 已占位）
- [ ] 真实数据源
- [ ] 多日切换
