/**
 * 模拟一个完整交易日的数据，数值对齐参考截图（000560 我爱我家 12-10）。
 *
 * 真实数据接入时，只需要把 buildSession() 换成拉取接口 + 落到同样的 SessionData 结构，
 * 上层回放与绘制代码不用动。
 */
import {
  MinutePoint,
  OrderBook,
  OrderLevel,
  Quote,
  SessionData,
  Tick,
} from '../types';
import {
  AFTER_HOURS_START,
  MINUTE_COUNT,
  SESSION_SEC,
} from '../core/session';

const PREV_CLOSE = 2.66;
const OPEN = 2.67;
const HIGH = 2.81;
const LOW = 2.67;
const LAST = 2.75;

/** 339.93 万手 */
const TOTAL_SHARES = 339_930_000;
/** 开盘第一分钟 4084.17 万股 */
const FIRST_BAR_SHARES = 40_841_700;
/** 9.34 亿 */
const AMOUNT = 934_000_000;

const PEAK_INDEX = 103;

/** 分时线骨架：[index, price]，中间线性插值再叠噪声 */
const ANCHORS: [number, number][] = [
  [0, 2.67],
  [6, 2.672],
  [18, 2.7],
  [32, 2.688],
  [55, 2.735],
  [80, 2.775],
  [PEAK_INDEX, 2.81],
  [120, 2.792],
  [144, 2.782],
  [163, 2.756],
  [180, 2.75],
  [240, 2.75],
];

/** 可复现的伪随机，避免每次热重载数据都变 */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number) =>
  v < lo ? lo : v > hi ? hi : v;

function interp(x: number): number {
  if (x <= ANCHORS[0][0]) return ANCHORS[0][1];
  for (let i = 1; i < ANCHORS.length; i++) {
    const [x0, y0] = ANCHORS[i - 1];
    const [x1, y1] = ANCHORS[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return ANCHORS[ANCHORS.length - 1][1];
}

/** 挂单量：多数在几百到几千股，偶有大单 */
function bookVol(rnd: () => number): number {
  const r = rnd();
  if (r < 0.12) return 12_000 + Math.round(rnd() * 26_000);
  return 400 + Math.round(rnd() * 9_000);
}

/** 逐笔成交量（股） */
function tickVol(rnd: () => number): number {
  const r = rnd();
  if (r < 0.08) return 3_000 + Math.round(rnd() * 18_000);
  if (r < 0.3) return 300 + Math.round(rnd() * 2_600);
  return 1 + Math.round(rnd() * 280);
}

export function buildSession(seed = 20261210): SessionData {
  const rnd = mulberry32(seed);

  // ── 价格 ────────────────────────────────────────────────
  const price: number[] = [];
  for (let i = 0; i < MINUTE_COUNT; i++) {
    const damp = i > 165 ? 0.12 : 1;
    const noise = (rnd() - 0.5) * 0.032 * damp;
    price.push(clamp(round2(interp(i) + noise), LOW, HIGH));
  }
  price[0] = OPEN;
  price[PEAK_INDEX] = HIGH;
  price[MINUTE_COUNT - 1] = LAST;

  // ── 成交量：开盘放量 → 盘中萎缩 → 尾盘小幅放大 ────────────
  const raw: number[] = [];
  for (let i = 0; i < MINUTE_COUNT; i++) {
    const x = i / (MINUTE_COUNT - 1);
    const shape =
      1.7 * Math.exp(-x * 10) + 0.32 + 0.85 * Math.exp(-(1 - x) * 16);
    const burst = rnd() < 0.05 ? 2.3 : 1;
    raw.push(shape * (0.5 + rnd()) * burst);
  }
  const rawRest = raw.slice(1).reduce((a, b) => a + b, 0);
  const restTarget = TOTAL_SHARES - FIRST_BAR_SHARES;
  const vol = raw.map((v, i) =>
    i === 0 ? FIRST_BAR_SHARES : Math.round((v / rawRest) * restTarget)
  );
  // 修掉取整误差，保证全天总量精确
  const sum = vol.reduce((a, b) => a + b, 0);
  vol[MINUTE_COUNT - 1] += TOTAL_SHARES - sum;

  // ── 均价：累计成交额 / 累计成交量 ─────────────────────────
  // 成交额整体归一到目标值，保证收盘时「均价 × 成交量 = 成交额」三者自洽
  let rawAmt = 0;
  for (let i = 0; i < MINUTE_COUNT; i++) rawAmt += price[i] * vol[i];
  const amtScale = AMOUNT / rawAmt;

  const amt: number[] = [];
  const avg: number[] = [];
  let cumAmt = 0;
  let cumVol = 0;
  for (let i = 0; i < MINUTE_COUNT; i++) {
    const a = price[i] * vol[i] * amtScale;
    amt.push(a);
    cumAmt += a;
    cumVol += vol[i];
    avg.push(round2(cumVol > 0 ? cumAmt / cumVol : price[i]));
  }
  avg[0] = OPEN;

  const minutes: MinutePoint[] = price.map((p, i) => ({
    sec: i * 60,
    price: p,
    avg: avg[i],
    vol: vol[i],
    amt: amt[i],
  }));

  // ── 五档盘口：卖1 = 现价 + 0.01，买1 = 现价 ───────────────
  const books: OrderBook[] = [];
  for (let i = 0; i < MINUTE_COUNT; i++) {
    const p = price[i];
    const asks: OrderLevel[] = [];
    const buys: OrderLevel[] = [];
    for (let k = 5; k >= 1; k--) {
      asks.push({ price: round2(p + k * 0.01), vol: bookVol(rnd) });
    }
    for (let k = 1; k <= 5; k++) {
      buys.push({ price: round2(p - (k - 1) * 0.01), vol: bookVol(rnd) });
    }
    books.push({ asks, buys });
  }
  // 收盘盘口对齐参考截图
  books[MINUTE_COUNT - 1] = {
    asks: [
      { price: 2.8, vol: 27_000 },
      { price: 2.79, vol: 14_000 },
      { price: 2.78, vol: 9_419 },
      { price: 2.77, vol: 19_000 },
      { price: 2.76, vol: 30_000 },
    ],
    buys: [
      { price: 2.75, vol: 1_772 },
      { price: 2.74, vol: 24_000 },
      { price: 2.73, vol: 17_000 },
      { price: 2.72, vol: 8_247 },
      { price: 2.71, vol: 7_522 },
    ],
  };

  // ── 逐笔成交 ────────────────────────────────────────────
  const ticks: Tick[] = [];
  for (let i = 0; i < MINUTE_COUNT - 1; i++) {
    const n = 6 + Math.floor(rnd() * 13);
    for (let k = 0; k < n; k++) {
      const jitter = rnd() < 0.25 ? (rnd() < 0.5 ? 0.01 : -0.01) : 0;
      ticks.push({
        sec: i * 60 + Math.floor(rnd() * 60),
        price: clamp(round2(price[i] + jitter), LOW, HIGH),
        vol: tickVol(rnd),
      });
    }
  }
  // 盘后固定价格交易（15:05 起，按收盘价成交），留出尾部给截图那 5 笔
  for (let sec = AFTER_HOURS_START; sec <= SESSION_SEC + 26 * 60; sec += 37) {
    ticks.push({ sec, price: LAST, vol: tickVol(rnd) });
  }
  ticks.sort((a, b) => a.sec - b.sec);
  ticks.push(
    { sec: SESSION_SEC + 27 * 60, price: LAST, vol: 70 },
    { sec: SESSION_SEC + 28 * 60, price: LAST, vol: 2 },
    { sec: SESSION_SEC + 28 * 60, price: LAST, vol: 162 },
    { sec: SESSION_SEC + 28 * 60, price: LAST, vol: 20 },
    { sec: SESSION_SEC + 29 * 60, price: LAST, vol: 10 }
  );

  const quote: Quote = {
    code: '000560',
    name: '我爱我家',
    prevClose: PREV_CLOSE,
    open: OPEN,
    high: HIGH,
    low: LOW,
    last: LAST,
    volumeLots: TOTAL_SHARES / 100,
    amount: AMOUNT,
    turnover: 14.51,
    marketCap: 64.78,
    pe: '亏损',
    statusText: '已收盘',
    timeText: '12-10 15:34:39 北京',
  };

  return { quote, minutes, books, ticks };
}
