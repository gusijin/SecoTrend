/** 一天的分时数据点（1 分钟粒度） */
export interface MinutePoint {
  /** 距 9:30 的秒数，0..14400 */
  sec: number;
  price: number;
  /** 当日均价（累计成交额 / 累计成交量） */
  avg: number;
  /** 这一分钟的成交量（股） */
  vol: number;
  /** 这一分钟的成交额（元） */
  amt: number;
}

/** 盘口一档 */
export interface OrderLevel {
  price: number;
  /** 挂单量（股） */
  vol: number;
}

export interface OrderBook {
  /** 卖5 → 卖1 */
  asks: OrderLevel[];
  /** 买1 → 买5 */
  buys: OrderLevel[];
}

/** 逐笔成交 */
export interface Tick {
  /** 距 9:30 的秒数；> 14400 表示盘后固定价格交易（15:05–15:30） */
  sec: number;
  price: number;
  /** 成交量（股） */
  vol: number;
}

/** 股票基础行情 */
export interface Quote {
  code: string;
  name: string;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  last: number;
  /** 全天成交量（手） */
  volumeLots: number;
  /** 全天成交额（元） */
  amount: number;
  /** 换手率（%） */
  turnover: number;
  /** 总市值（亿元） */
  marketCap: number;
  pe: string;
  statusText: string;
  timeText: string;
}

/** 一个完整交易日的全部回放数据 */
export interface SessionData {
  quote: Quote;
  /** 241 个点：index 0 = 9:30，index 240 = 15:00 */
  minutes: MinutePoint[];
  /** 与 minutes 等长，按 index 取当日盘口 */
  books: OrderBook[];
  /** 全天逐笔，按时间升序 */
  ticks: Tick[];
}
