/**
 * A 股交易时段
 *
 * 上午 9:30–11:30（120 分钟）+ 下午 13:00–15:00（120 分钟）= 240 分钟 = 14400 秒。
 * 回放时钟 t 就是「距 9:30 的秒数」，分时图横轴按 index 均匀分布（240 等分），
 * 所以 index = t / 60。
 */

/** 全天交易时长（秒） */
export const SESSION_SEC = 14400;

/** 分时点数量：241 个（含 9:30 起点与 15:00 终点） */
export const MINUTE_COUNT = 241;

/** 上午时长（秒） */
export const AM_SEC = 7200;

/** 盘后固定价格交易 15:05–15:30 */
export const AFTER_HOURS_START = SESSION_SEC + 5 * 60;
export const AFTER_HOURS_END = SESSION_SEC + 30 * 60;

const pad2 = (n: number) => (n < 10 ? '0' + n : String(n));

/** 把「距 9:30 的秒数」格式化成 HH:mm，跨过午休与盘后 */
export function fmtClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  let minuteOfDay: number;
  if (s <= AM_SEC) {
    minuteOfDay = 9 * 60 + 30 + Math.floor(s / 60);
  } else if (s <= SESSION_SEC) {
    minuteOfDay = 13 * 60 + Math.floor((s - AM_SEC) / 60);
  } else {
    minuteOfDay = 15 * 60 + Math.floor((s - SESSION_SEC) / 60);
  }
  return pad2(Math.floor(minuteOfDay / 60)) + ':' + pad2(minuteOfDay % 60);
}

/** 秒 → 分时 index（0..240） */
export function secToIndex(sec: number): number {
  const i = Math.floor(sec / 60);
  return i < 0 ? 0 : i > MINUTE_COUNT - 1 ? MINUTE_COUNT - 1 : i;
}
