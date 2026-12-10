import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Canvas, PaintStyle, Picture, Skia } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { C } from '../theme';
import { fmtPct, fmtPrice, fmtShares } from '../core/format';
import { MINUTE_COUNT } from '../core/session';
import { GAP_RATIO, PRICE_RATIO, VOL_RATIO, priceAxis } from '../core/axis';
import type { MinutePoint, Quote } from '../types';

interface Props {
  minutes: MinutePoint[];
  quote: Quote;
  /** 回放位置（0..240），UI 线程共享值 */
  index: SharedValue<number>;
  width: number;
  height: number;
  /** 成交额信息条（画在价格区与成交量区之间） */
  amountText: string;
  afterHoursText: string;
}

const AXIS_FONT = 10;

/**
 * 分时图。
 *
 * 分两层：
 *  - 静态层（网格、坐标轴刻度）用普通 RN 组件，回放时完全不重绘；
 *  - 动态层（价格线、均价线、成交量柱、当前点）用 Skia Picture 在 worklet 里
 *    直接读 index.value 绘制，全程不经过 JS 线程，所以倍速再高也不掉帧。
 */
export function TimeShareChart({
  minutes,
  quote,
  index,
  width,
  height,
  amountText,
  afterHoursText,
}: Props) {
  const axis = useMemo(() => priceAxis(quote), [quote]);
  const prices = useMemo(() => minutes.map((m) => m.price), [minutes]);
  const avgs = useMemo(() => minutes.map((m) => m.avg), [minutes]);
  const vols = useMemo(() => minutes.map((m) => m.vol), [minutes]);
  const maxVol = useMemo(() => Math.max(...vols), [vols]);
  const prevClose = quote.prevClose;

  // Skia 原生对象只建一次。worklet 里 new 对象是掉帧的头号来源。
  const gfx = useMemo(() => {
    const stroke = (color: string, w: number) => {
      const p = Skia.Paint();
      p.setStyle(PaintStyle.Stroke);
      p.setStrokeWidth(w);
      p.setAntiAlias(true);
      p.setColor(Skia.Color(color));
      return p;
    };
    const fill = (color: string) => {
      const p = Skia.Paint();
      p.setStyle(PaintStyle.Fill);
      p.setAntiAlias(false);
      p.setColor(Skia.Color(color));
      return p;
    };
    return {
      recorder: Skia.PictureRecorder(),
      line: Skia.PathBuilder.Make(),
      upBars: Skia.PathBuilder.Make(),
      downBars: Skia.PathBuilder.Make(),
      pricePaint: stroke(C.priceLine, 1.4),
      avgPaint: stroke(C.avgLine, 1.2),
      upPaint: fill(C.up),
      downPaint: fill(C.down),
      dotPaint: fill(C.priceLine),
    };
  }, []);

  const picture = useDerivedValue(() => {
    'worklet';
    const idx = index.value;
    const { recorder, line, upBars, downBars } = gfx;

    const last = MINUTE_COUNT - 1;
    const stepX = width / last;
    const priceH = height * PRICE_RATIO;
    const volTop = height * (PRICE_RATIO + GAP_RATIO);
    const volH = height * VOL_RATIO;
    const span = axis.max - axis.min;
    const barW = Math.max(1, stepX * 0.7);

    const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, width, height));

    // 成交量柱：涨红跌绿，按方向分两条 path，各一次 drawPath
    upBars.reset();
    downBars.reset();
    for (let i = 0; i <= idx; i++) {
      const h = (vols[i] / maxVol) * volH;
      if (h <= 0) continue;
      const rect = Skia.XYWHRect(i * stepX - barW / 2, volTop + volH - h, barW, h);
      const rising = i === 0 ? prices[0] >= prevClose : prices[i] >= prices[i - 1];
      if (rising) upBars.addRect(rect);
      else downBars.addRect(rect);
    }
    canvas.drawPath(upBars.detach(), gfx.upPaint);
    canvas.drawPath(downBars.detach(), gfx.downPaint);

    // 均价线
    line.reset();
    for (let i = 0; i <= idx; i++) {
      const x = i * stepX;
      const y = priceH - ((avgs[i] - axis.min) / span) * priceH;
      if (i === 0) line.moveTo(x, y);
      else line.lineTo(x, y);
    }
    canvas.drawPath(line.detach(), gfx.avgPaint);

    // 价格线
    line.reset();
    for (let i = 0; i <= idx; i++) {
      const x = i * stepX;
      const y = priceH - ((prices[i] - axis.min) / span) * priceH;
      if (i === 0) line.moveTo(x, y);
      else line.lineTo(x, y);
    }
    canvas.drawPath(line.detach(), gfx.pricePaint);

    // 当前点
    canvas.drawCircle(
      idx * stepX,
      priceH - ((prices[idx] - axis.min) / span) * priceH,
      2.6,
      gfx.dotPaint
    );

    return recorder.finishRecordingAsPicture();
  }, [width, height, prices, avgs, vols, maxVol, axis, prevClose, gfx]);

  const priceH = height * PRICE_RATIO;
  const volTop = height * (PRICE_RATIO + GAP_RATIO);

  return (
    <View style={{ width, height }}>
      {/* 静态层：网格与刻度，回放时不重绘 */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {[0, 0.5, 1].map((k) => (
          <View key={`h${k}`} style={[styles.gridH, { top: priceH * k }]} />
        ))}
        {[0, 0.5, 1].map((k) => (
          <View key={`v${k}`} style={[styles.gridV, { left: width * k }]} />
        ))}
        {[0, 1].map((k) => (
          <View key={`vh${k}`} style={[styles.gridH, { top: volTop + height * VOL_RATIO * k }]} />
        ))}

        <Text style={[styles.axisLabel, { top: 0 }]}>{fmtPrice(axis.max)}</Text>
        <Text style={[styles.axisLabel, { top: priceH / 2 - AXIS_FONT }]}>
          {fmtPrice(prevClose)}
        </Text>
        <Text style={[styles.axisLabel, { top: priceH - AXIS_FONT * 2 }]}>
          {fmtPrice(axis.min)}
        </Text>

        <Text style={[styles.axisLabel, styles.right, { top: 0, color: C.up }]}>
          {fmtPct(axis.pct)}
        </Text>
        <Text style={[styles.axisLabel, styles.right, { top: priceH / 2 - AXIS_FONT }]}>
          0.00%
        </Text>
        <Text style={[styles.axisLabel, styles.right, { top: priceH - AXIS_FONT * 2, color: C.down }]}>
          {fmtPct(-axis.pct)}
        </Text>

        <Text style={[styles.axisLabel, { top: volTop }]}>{fmtShares(maxVol)}</Text>

        <View style={[styles.amountRow, { top: priceH, height: height * GAP_RATIO }]}>
          <Text style={styles.amountTag}>成交额</Text>
          <Text style={styles.amountText}>{amountText}</Text>
          <Text style={styles.afterHours}>{afterHoursText}</Text>
        </View>

        <Text style={[styles.xLabel, { left: 0 }]}>9:30</Text>
        <Text style={[styles.xLabel, { left: width / 2 - 32, width: 64, textAlign: 'center' }]}>
          11:30/13:00
        </Text>
        <Text style={[styles.xLabel, { right: 0 }]}>15:30</Text>
      </View>

      {/* 动态层：Skia 逐帧绘制 */}
      <Canvas style={StyleSheet.absoluteFill}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  gridH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.grid,
  },
  gridV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: C.grid,
  },
  axisLabel: {
    position: 'absolute',
    left: 0,
    fontSize: AXIS_FONT,
    lineHeight: AXIS_FONT * 2,
    color: C.textSub,
    fontVariant: ['tabular-nums'],
  },
  right: { left: undefined, right: 0, textAlign: 'right' },
  amountRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  amountTag: {
    fontSize: 11,
    color: C.textSub,
    backgroundColor: C.bgSub,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    overflow: 'hidden',
  },
  amountText: {
    marginLeft: 6,
    fontSize: 13,
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  afterHours: { marginLeft: 10, fontSize: 13, color: C.textSub },
  xLabel: {
    position: 'absolute',
    bottom: 0,
    fontSize: AXIS_FONT,
    color: C.textSub,
  },
});
