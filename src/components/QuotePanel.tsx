import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, trendColor } from '../theme';
import { fmtAmount, fmtLots, fmtPct, fmtPrice, fmtSigned } from '../core/format';
import type { Snapshot } from '../core/derive';
import type { Quote } from '../types';

export function QuotePanel({ snap, quote }: { snap: Snapshot; quote: Quote }) {
  const main = trendColor(snap.change);
  const vs = (v: number) => trendColor(v - quote.prevClose);

  const cells = [
    { label: '高', value: fmtPrice(snap.high), color: vs(snap.high) },
    { label: '开', value: fmtPrice(snap.open), color: vs(snap.open) },
    { label: '量', value: fmtLots(snap.volumeLots), color: C.text },
    { label: '总市值', value: snap.marketCap.toFixed(2) + '亿', color: C.text },
    { label: '低', value: fmtPrice(snap.low), color: vs(snap.low) },
    { label: '换', value: snap.turnover.toFixed(2) + '%', color: C.text },
    { label: '额', value: fmtAmount(snap.amount), color: C.text },
    { label: '市盈TTM', value: quote.pe, color: C.text },
  ];

  return (
    <View style={styles.root}>
      <View style={styles.priceRow}>
        <Text style={[styles.price, { color: main }]}>{fmtPrice(snap.price)}</Text>
        <View style={styles.changeWrap}>
          <Text style={[styles.change, { color: main }]}>{fmtSigned(snap.change)}</Text>
          <Text style={[styles.change, { color: main }]}>{fmtPct(snap.changePct)}</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {cells.map((c) => (
          <View key={c.label} style={styles.cell}>
            <Text style={styles.label}>{c.label}</Text>
            <Text style={[styles.value, { color: c.color }]} numberOfLines={1}>
              {c.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 10, backgroundColor: C.bg },
  priceRow: { flexDirection: 'row', alignItems: 'baseline' },
  price: {
    fontSize: 38,
    fontWeight: '500',
    lineHeight: 44,
    fontVariant: ['tabular-nums'],
  },
  changeWrap: { marginLeft: 10, flexDirection: 'row', gap: 8 },
  change: { fontSize: 14, fontVariant: ['tabular-nums'] },
  grid: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '25%', flexDirection: 'row', alignItems: 'baseline', paddingVertical: 2 },
  label: { fontSize: 13, color: C.textSub, marginRight: 6 },
  value: { fontSize: 13, fontVariant: ['tabular-nums'] },
});
