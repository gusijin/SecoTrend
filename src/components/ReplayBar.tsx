import React, { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { C } from '../theme';
import { MINUTE_COUNT, SESSION_SEC, fmtClock } from '../core/session';
import { SPEEDS, type ReplayClock } from '../core/replay';

const THUMB = 16;

/**
 * 回放控制条：播放/暂停、进度拖动、倍速档位。
 *
 * 进度条走 PanResponder（纯 RN，不占 JS→UI 的手势线程），
 * 拖动时直接写 SharedValue，Skia 层立刻跟着走。
 */
export function ReplayBar({
  clock,
  clean,
  onToggleClean,
}: {
  clock: ReplayClock;
  clean: boolean;
  onToggleClean: () => void;
}) {
  const [speed, setSpeed] = useState<number>(1);
  const [trackW, setTrackW] = useState(0);
  const trackX = useRef(0);
  const trackRef = useRef<ComponentRef<typeof View>>(null);

  const ratio = clock.uiIndex / (MINUTE_COUNT - 1);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          if (trackW <= 0) return;
          const r = (e.nativeEvent.pageX - trackX.current) / trackW;
          clock.seek(Math.round(r * (MINUTE_COUNT - 1)));
        },
        onPanResponderMove: (e) => {
          if (trackW <= 0) return;
          const r = (e.nativeEvent.pageX - trackX.current) / trackW;
          clock.seek(Math.round(r * (MINUTE_COUNT - 1)));
        },
      }),
    [trackW, clock]
  );

  const onTrackLayout = (_e: LayoutChangeEvent) => {
    trackRef.current?.measureInWindow((x: number, _y: number, w: number) => {
      trackX.current = x;
      setTrackW(w);
    });
  };

  return (
    <View style={styles.root}>
      <View style={styles.topRow}>
        <Pressable
          onPress={clock.toggle}
          style={styles.playBtn}
          hitSlop={8}
          accessibilityLabel={clock.uiPlaying ? '暂停' : '播放'}
        >
          <View style={clock.uiPlaying ? styles.pauseIcon : styles.playIcon}>
            {clock.uiPlaying ? (
              <>
                <View style={styles.pauseBar} />
                <View style={styles.pauseBar} />
              </>
            ) : (
              <View style={styles.playTri} />
            )}
          </View>
        </Pressable>

        <Text style={styles.clock}>
          {fmtClock(clock.uiIndex * 60)}
          <Text style={styles.clockTotal}> / {fmtClock(SESSION_SEC)}</Text>
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.speedScroll}
          contentContainerStyle={styles.speedRow}
        >
          {SPEEDS.map((s) => (
            <Pressable
              key={s}
              onPress={() => {
                clock.setSpeed(s);
                setSpeed(s);
              }}
              style={[styles.chip, s === speed && styles.chipActive]}
            >
              <Text style={[styles.chipText, s === speed && styles.chipTextActive]}>
                {s}×
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable
          onPress={onToggleClean}
          hitSlop={8}
          style={[styles.cleanBtn, clean && styles.cleanBtnOn]}
        >
          <Text style={[styles.cleanText, clean && styles.cleanTextOn]}>
            {clean ? '退出' : '沉浸'}
          </Text>
        </Pressable>
      </View>

      <View
        ref={trackRef}
        style={styles.trackHit}
        onLayout={onTrackLayout}
        {...pan.panHandlers}
      >
        <View style={styles.track}>
          <View style={[styles.trackFill, { width: `${ratio * 100}%` }]} />
        </View>
        <View
          style={[
            styles.thumb,
            { left: Math.max(0, Math.min(trackW - THUMB, ratio * trackW - THUMB / 2)) },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 8,
    backgroundColor: C.bgSub,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  topRow: { flexDirection: 'row', alignItems: 'center' },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  playTri: {
    width: 0,
    height: 0,
    marginLeft: 2,
    borderTopWidth: 7,
    borderBottomWidth: 7,
    borderLeftWidth: 11,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#FFFFFF',
  },
  pauseIcon: { flexDirection: 'row', gap: 4 },
  pauseBar: { width: 4, height: 13, borderRadius: 1, backgroundColor: '#FFFFFF' },
  clock: {
    marginLeft: 10,
    fontSize: 13,
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  clockTotal: { color: C.textSub },
  speedScroll: { flex: 1 },
  speedRow: { alignItems: 'center', paddingLeft: 12, gap: 6 },
  cleanBtn: {
    marginLeft: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
    backgroundColor: C.bg,
  },
  cleanBtnOn: { backgroundColor: C.text, borderColor: C.text },
  cleanText: { fontSize: 12, color: C.textSub },
  cleanTextOn: { color: '#FFFFFF' },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: C.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  chipActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { fontSize: 12, color: C.textSub, fontVariant: ['tabular-nums'] },
  chipTextActive: { color: '#FFFFFF', fontWeight: '500' },

  trackHit: { height: 28, justifyContent: 'center', marginTop: 2 },
  track: { height: 3, borderRadius: 2, backgroundColor: C.border, overflow: 'hidden' },
  trackFill: { height: 3, backgroundColor: C.accent },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: C.accent,
  },
});
