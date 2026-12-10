import type { Quote } from '../types';

/**
 * 分时图纵轴：围绕昨收对称，取「高/低偏离昨收较大的一侧」作为上下限。
 * 参考截图里 2.81 / 2.66 / 2.51 对应 ±5.64%，就是这个算法。
 */
export function priceAxis(q: Quote) {
  const dev = Math.max(
    Math.abs(q.high - q.prevClose),
    Math.abs(q.low - q.prevClose)
  );
  return {
    max: q.prevClose + dev,
    min: q.prevClose - dev,
    /** 上下限对应的涨跌幅，如 5.64 */
    pct: Math.round((dev / q.prevClose) * 10000) / 100,
  };
}

/**
 * 画布内分区比例，合计 1.00：
 *   0.00–0.68  价格线 / 均价线
 *   0.68–0.76  成交额信息条
 *   0.76–0.95  成交量柱
 *   0.95–1.00  时间轴刻度
 */
export const PRICE_RATIO = 0.68;
export const GAP_RATIO = 0.08;
export const VOL_RATIO = 0.19;
