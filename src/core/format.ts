/** 价格，固定两位 */
export function fmtPrice(v: number): string {
  return v.toFixed(2);
}

/** 带符号的数值，如 +0.09 / -0.12 */
export function fmtSigned(v: number, digits = 2): string {
  return (v > 0 ? '+' : '') + v.toFixed(digits);
}

/** 带符号的百分比，如 +3.38% */
export function fmtPct(v: number): string {
  return (v > 0 ? '+' : '') + v.toFixed(2) + '%';
}

/**
 * 股数 → 中文单位。
 * 截图里的盘口/明细用的就是这个口径：27000 → 2.7万，9419 → 9419。
 */
export function fmtShares(shares: number): string {
  const v = Math.round(shares);
  if (v >= 1e8) return (v / 1e8).toFixed(2) + '亿';
  if (v >= 1e4) return trimZero(v / 1e4) + '万';
  return String(v);
}

/** 手 → 「339.93万手」 */
export function fmtLots(lots: number): string {
  if (lots >= 1e4) return trimZero(lots / 1e4) + '万手';
  return Math.round(lots) + '手';
}

/** 元 → 「9.34亿」 */
export function fmtAmount(yuan: number): string {
  if (yuan >= 1e8) return (yuan / 1e8).toFixed(2) + '亿';
  if (yuan >= 1e4) return trimZero(yuan / 1e4) + '万';
  return String(Math.round(yuan));
}

/** 去掉小数尾部的 0：2.70 → 2.7 */
function trimZero(v: number): string {
  const s = v.toFixed(2);
  return s.replace(/\.?0+$/, '');
}

/** mm:ss，用于回放控制条 */
export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? '0' + m : String(m)) + ':' + (r < 10 ? '0' + r : String(r));
}
