import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, trendColor } from '../theme';
import { fmtPrice, fmtShares } from '../core/format';
import { fmtClock } from '../core/session';
import type { OrderBook as Book, OrderLevel, Tick } from '../types';

function LevelRow({
  label,
  level,
  prevClose,
}: {
  label: string;
  level: OrderLevel;
  prevClose: number;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.price, { color: trendColor(level.price - prevClose) }]}>
        {fmtPrice(level.price)}
      </Text>
      <Text style={styles.vol}>{fmtShares(level.vol)}</Text>
    </View>
  );
}

function TickRow({ tick, prevClose }: { tick: Tick; prevClose: number }) {
  return (
    <View style={styles.row}>
      <Text style={styles.time}>{fmtClock(tick.sec)}</Text>
      <Text style={[styles.price, { color: trendColor(tick.price - prevClose) }]}>
        {fmtPrice(tick.price)}
      </Text>
      <Text style={styles.vol}>{fmtShares(tick.vol)}</Text>
    </View>
  );
}

/**
 * 右侧盘口：五档 + 买卖力道条 + 逐笔明细 + 底部切换。
 */
export function BookPanel({
  book,
  ticks,
  prevClose,
}: {
  book: Book;
  ticks: Tick[];
  prevClose: number;
}) {
  const askTotal = book.asks.reduce((a, b) => a + b.vol, 0);
  const buyTotal = book.buys.reduce((a, b) => a + b.vol, 0);
  const total = askTotal + buyTotal || 1;

  return (
    <View style={styles.root}>
      {book.asks.map((l, i) => (
        <LevelRow key={`a${i}`} label={`卖${5 - i}`} level={l} prevClose={prevClose} />
      ))}

      <View style={styles.ratioBar}>
        <View style={[styles.ratioAsk, { flex: askTotal / total }]} />
        <View style={[styles.ratioBuy, { flex: buyTotal / total }]} />
      </View>

      {book.buys.map((l, i) => (
        <LevelRow key={`b${i}`} label={`买${i + 1}`} level={l} prevClose={prevClose} />
      ))}

      <View style={styles.detailHead}>
        <View style={{ flex: 1 }} />
        <Text style={styles.detailTitle}>明细</Text>
        <Text style={styles.detailCaret}>▲</Text>
        <View style={{ flex: 1 }} />
      </View>

      <View style={styles.tickList}>
        {ticks.map((t, i) => (
          <TickRow key={`${t.sec}-${i}`} tick={t} prevClose={prevClose} />
        ))}
      </View>

      <View style={styles.footTabs}>
        {['五档', '大单', '分价'].map((t, i) => (
          <Text key={t} style={[styles.footTab, i === 0 && styles.footTabActive]}>
            {t}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingLeft: 6, backgroundColor: C.bg },
  row: { flexDirection: 'row', alignItems: 'center', height: 22 },
  label: { width: 26, fontSize: 12, color: C.textSub },
  time: { width: 38, fontSize: 12, color: C.textSub, fontVariant: ['tabular-nums'] },
  price: {
    flex: 1,
    textAlign: 'center',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  vol: {
    width: 50,
    textAlign: 'right',
    fontSize: 12,
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  ratioBar: { flexDirection: 'row', height: 4, borderRadius: 2, overflow: 'hidden', marginVertical: 4 },
  ratioAsk: { backgroundColor: C.down },
  ratioBuy: { backgroundColor: C.up },
  detailHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    paddingVertical: 3,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  detailTitle: { fontSize: 12, color: C.text },
  detailCaret: { fontSize: 8, color: C.text, marginLeft: 3 },
  tickList: { flex: 1 },
  footTabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  footTab: { fontSize: 13, color: C.textSub },
  footTabActive: { color: C.text, fontWeight: '500' },
});
