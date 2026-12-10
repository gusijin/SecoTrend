import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, trendColor } from '../theme';
import { fmtPct, fmtPrice, fmtSigned } from '../core/format';
import type { Snapshot } from '../core/derive';
import type { Quote } from '../types';

const TABS = ['分时', '五日', '日K', '周K', '月K', '季K', '年K', '分钟'];

/**
 * 周期切换栏。目前只有「分时」有数据，其余为占位。
 */
export function PeriodTabs() {
  return (
    <View style={styles.root}>
      {TABS.map((t, i) => (
        <View key={t} style={styles.tab}>
          <Text style={[styles.tabText, i === 0 && styles.active]}>{t}</Text>
          {i === 0 && <View style={styles.underline} />}
          {i === TABS.length - 1 && <Text style={styles.caret}>▾</Text>}
        </View>
      ))}
    </View>
  );
}

/** 均价 / 最新 / 涨跌 + 设置入口 */
export function AvgBar({ snap, quote }: { snap: Snapshot; quote: Quote }) {
  const main = trendColor(snap.change);
  return (
    <View style={styles.avgRoot}>
      <Text style={styles.avgLabel}>
        均价:<Text style={[styles.avgValue, { color: main }]}>{fmtPrice(snap.avg)}</Text>
      </Text>
      <Text style={[styles.avgLabel, { marginLeft: 12 }]}>
        最新:<Text style={[styles.avgValue, { color: main }]}>{fmtPrice(snap.price)}</Text>
      </Text>
      <Text style={[styles.avgValue, { color: main, marginLeft: 10 }]}>
        {fmtSigned(snap.change)} {fmtPct(snap.changePct)}
      </Text>
      <View style={styles.spacer} />
      <View style={styles.gear}>
        <View style={styles.gearRing} />
        <View style={styles.gearDot} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
    backgroundColor: C.bg,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9 },
  tabText: { fontSize: 15, color: C.textSub },
  active: { color: C.text, fontWeight: '500' },
  underline: {
    position: 'absolute',
    bottom: 3,
    width: 14,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: C.text,
  },
  caret: { position: 'absolute', right: 2, top: 9, fontSize: 9, color: C.textSub },

  avgRoot: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: C.bg,
  },
  avgLabel: { fontSize: 12, color: C.textSub },
  avgValue: { fontSize: 12, fontVariant: ['tabular-nums'] },
  spacer: { flex: 1 },
  gear: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  gearRing: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.6,
    borderColor: C.text,
  },
  gearDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.text },
});
