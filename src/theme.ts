/**
 * 妙懂趋势 · 配色
 *
 * A 股惯例：涨红跌绿（与欧美相反），改这里即可全局生效。
 */
export const C = {
  /** 上涨 */
  up: '#E8392B',
  /** 下跌 */
  down: '#12A05C',
  /** 平盘 */
  flat: '#8A9099',

  /** 分时价格线 */
  priceLine: '#3B8CE8',
  /** 均价线 */
  avgLine: '#E9A23B',

  grid: '#EEF0F3',
  axis: '#9AA0A6',
  border: '#E9ECEF',

  text: '#1B1F24',
  textSub: '#8A9099',
  bg: '#FFFFFF',
  bgSub: '#F6F7F9',

  accent: '#3B8CE8',
} as const;

/** 按涨跌取色，0 视为平盘 */
export function trendColor(v: number): string {
  if (v > 0) return C.up;
  if (v < 0) return C.down;
  return C.flat;
}
