import type { OrderBook, SessionData, Tick } from '../types';
import { MINUTE_COUNT, SESSION_SEC } from './session';

/** 回放到某一分钟时，页面上所有随时间变化的字段 */
export interface Snapshot {
  price: number;
  change: number;
  changePct: number;
  avg: number;
  high: number;
  low: number;
  open: number;
  /** 累计成交量（手） */
  volumeLots: number;
  /** 累计成交额（元） */
  amount: number;
  /** 换手率（%） */
  turnover: number;
  /** 总市值（亿元） */
  marketCap: number;
  book: OrderBook;
  /** 截至当前时间最近的若干笔成交，新的在前 */
  ticks: Tick[];
}

const TICK_ROWS = 8;

/** 总股本 / 流通股：由截图上的总市值与换手率反推，收盘时能精确对上 */
const TOTAL_SHARES = (64.78 * 1e8) / 2.75;
const FLOAT_SHARES = 339_930_000 / 0.1451;

/** 预计算累计量，让快照查询降到 O(1) */
export function buildDeriver(session: SessionData) {
  const { minutes, books, ticks, quote } = session;
  const n = minutes.length;

  const cumVol = new Array<number>(n);
  const cumAmt = new Array<number>(n);
  const runHigh = new Array<number>(n);
  const runLow = new Array<number>(n);

  let v = 0;
  let a = 0;
  let hi = -Infinity;
  let lo = Infinity;
  for (let i = 0; i < n; i++) {
    v += minutes[i].vol;
    a += minutes[i].amt;
    if (minutes[i].price > hi) hi = minutes[i].price;
    if (minutes[i].price < lo) lo = minutes[i].price;
    cumVol[i] = v;
    cumAmt[i] = a;
    runHigh[i] = hi;
    runLow[i] = lo;
  }

  /** 二分找最后一个 sec <= cutoff 的下标，没有则返回 -1 */
  const lastTickAt = (cutoff: number) => {
    let lo2 = 0;
    let hi2 = ticks.length - 1;
    let ans = -1;
    while (lo2 <= hi2) {
      const mid = (lo2 + hi2) >> 1;
      if (ticks[mid].sec <= cutoff) {
        ans = mid;
        lo2 = mid + 1;
      } else {
        hi2 = mid - 1;
      }
    }
    return ans;
  };

  return function snapshotAt(index: number): Snapshot {
    const i = index < 0 ? 0 : index > n - 1 ? n - 1 : index;
    const price = minutes[i].price;
    const change = price - quote.prevClose;
    const shares = cumVol[i];

    // 收盘时把盘后固定价格交易的逐笔也一并显示
    const cutoff = i >= MINUTE_COUNT - 1 ? Infinity : i * 60 + 59;
    const end = lastTickAt(cutoff);
    const start = Math.max(0, end - TICK_ROWS + 1);
    const visible: Tick[] = [];
    for (let k = end; k >= start; k--) visible.push(ticks[k]);

    return {
      price,
      change,
      changePct: (change / quote.prevClose) * 100,
      avg: minutes[i].avg,
      high: runHigh[i],
      low: runLow[i],
      open: minutes[0].price,
      volumeLots: shares / 100,
      amount: cumAmt[i],
      turnover: (shares / FLOAT_SHARES) * 100,
      marketCap: (price * TOTAL_SHARES) / 1e8,
      book: books[i],
      ticks: visible,
    };
  };
}

export const CLOSED_AT = SESSION_SEC;
