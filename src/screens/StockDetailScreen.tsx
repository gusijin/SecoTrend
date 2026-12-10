import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import { C } from '../theme';
import { buildSession } from '../data/mock';
import { buildDeriver } from '../core/derive';
import { useReplayClock } from '../core/replay';
import { fmtAmount } from '../core/format';
import { Header } from '../components/Header';
import { QuotePanel } from '../components/QuotePanel';
import { AvgBar, PeriodTabs } from '../components/PeriodTabs';
import { TimeShareChart } from '../components/TimeShareChart';
import { BookPanel } from '../components/BookPanel';
import { ReplayBar } from '../components/ReplayBar';

/** 右侧盘口列宽 */
const BOOK_WIDTH = 128;

export function StockDetailScreen() {
  // 回放期间禁止自动锁屏，否则熄屏会中断系统录屏
  useKeepAwake();

  const session = useMemo(() => buildSession(), []);
  const snapshotAt = useMemo(() => buildDeriver(session), [session]);
  const clock = useReplayClock();
  const snap = snapshotAt(clock.uiIndex);

  /** 沉浸模式：只留图表与回放条，给系统录屏用 */
  const [clean, setClean] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });

  const onChartLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height });
  };

  return (
    <View style={styles.root}>
      <StatusBar hidden={clean} />

      {!clean && (
        <>
          <Header quote={session.quote} />
          <QuotePanel snap={snap} quote={session.quote} />
          <PeriodTabs />
          <AvgBar snap={snap} quote={session.quote} />
        </>
      )}

      <View style={styles.body}>
        <View style={styles.chartCol} onLayout={onChartLayout}>
          {box.w > 0 && box.h > 0 && (
            <TimeShareChart
              minutes={session.minutes}
              quote={session.quote}
              index={clock.index}
              width={box.w}
              height={box.h}
              amountText={fmtAmount(snap.amount)}
              afterHoursText="盘后:95.54万"
            />
          )}
        </View>

        <View style={styles.bookCol}>
          <BookPanel
            book={snap.book}
            ticks={snap.ticks}
            prevClose={session.quote.prevClose}
          />
        </View>
      </View>

      <ReplayBar clock={clock} clean={clean} onToggleClean={() => setClean((v) => !v)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  body: { flex: 1, flexDirection: 'row' },
  chartCol: { flex: 1, paddingLeft: 8, paddingRight: 4 },
  bookCol: { width: BOOK_WIDTH, borderLeftWidth: StyleSheet.hairlineWidth, borderColor: C.border },
});
