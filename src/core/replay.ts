import React, { useCallback, useState } from 'react';
import {
  runOnJS,
  useAnimatedReaction,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { MINUTE_COUNT, SESSION_SEC } from './session';

/** 倍速档位。300 倍下一天约 48 秒播完，实际最常用的是 5×–30× */
export const SPEEDS = [1, 2, 5, 10, 30, 100, 300] as const;
export type Speed = (typeof SPEEDS)[number];

/** JS 线程同步节流间隔（毫秒）。太高会拖慢列表渲染，太低会跟不上倍速 */
const UI_SYNC_MS = 80;

export interface ReplayClock {
  /** 回放时钟（距 9:30 的秒数），驻留 UI 线程 */
  t: SharedValue<number>;
  /** 当前分时 index（0..240），驻留 UI 线程，Skia 绘制直接读它 */
  index: SharedValue<number>;
  /** 0 = 暂停，1 = 播放 */
  playing: SharedValue<number>;
  speed: SharedValue<number>;
  /** 同步到 JS 线程的 index，供普通 RN 组件渲染 */
  uiIndex: number;
  uiPlaying: boolean;
  toggle: () => void;
  restart: () => void;
  seek: (index: number) => void;
  setSpeed: (speed: number) => void;
}

/**
 * 回放时钟。
 *
 * 时间推进挂在 useFrameCallback 上（跟屏幕刷新同步），Skia 绘制在 worklet 里
 * 直接读 index.value —— 整条链路不经过 JS 线程，所以倍速再高也不会因为
 * React 重渲染而掉帧。
 */
export function useReplayClock(): ReplayClock {
  const t = useSharedValue(SESSION_SEC); // 默认停在收盘，完整显示全天
  const playing = useSharedValue(0);
  const speed = useSharedValue(1);

  const [uiIndex, setUiIndex] = useState(MINUTE_COUNT - 1);
  const [uiPlaying, setUiPlaying] = useState(false);
  const lastPush = useSharedValue(0);

  const index = useDerivedValue(() => {
    const i = Math.floor(t.value / 60);
    return i < 0 ? 0 : i > MINUTE_COUNT - 1 ? MINUTE_COUNT - 1 : i;
  });

  useFrameCallback((frame) => {
    'worklet';
    if (playing.value !== 1) return;
    const dt = (frame.timeSincePreviousFrame ?? 0) / 1000;
    const next = t.value + dt * speed.value;
    if (next >= SESSION_SEC) {
      t.value = SESSION_SEC;
      playing.value = 0;
    } else {
      t.value = next;
    }
  });

  // index 节流同步到 JS 线程；收盘那一帧必须推，否则会漏掉最终状态
  useAnimatedReaction(
    () => index.value,
    (cur, prev) => {
      'worklet';
      if (cur === prev) return;
      if (cur !== MINUTE_COUNT - 1) {
        const now = Date.now();
        if (now - lastPush.value < UI_SYNC_MS) return;
        lastPush.value = now;
      }
      runOnJS(setUiIndex)(cur);
    }
  );

  useAnimatedReaction(
    () => playing.value,
    (cur, prev) => {
      'worklet';
      if (cur !== prev) runOnJS(setUiPlaying)(cur === 1);
    }
  );

  const toggle = useCallback(() => {
    if (playing.value === 1) {
      playing.value = 0;
      return;
    }
    if (t.value >= SESSION_SEC - 1) t.value = 0; // 播完再点播放 = 从头开始
    playing.value = 1;
  }, [playing, t]);

  const restart = useCallback(() => {
    t.value = 0;
    playing.value = 1;
  }, [playing, t]);

  const seek = useCallback(
    (i: number) => {
      const c = i < 0 ? 0 : i > MINUTE_COUNT - 1 ? MINUTE_COUNT - 1 : i;
      t.value = c * 60;
    },
    [t]
  );

  const setSpeed = useCallback(
    (s: number) => {
      speed.value = s;
    },
    [speed]
  );

  return { t, index, playing, speed, uiIndex, uiPlaying, toggle, restart, seek, setSpeed };
}
