# SecoTrend 项目长期记忆

## 定位
A 股分时图加速回顾 App（妙懂趋势）。核心功能：分时图按 1×–300× 倍速回放，
用手机系统录屏录制，不做应用内视频导出。

## 技术栈（已锁定，不要重新选型）
React Native + Skia + Reanimated，Expo 托管。
- Expo SDK 58.1.2 / RN 0.88.2 / React 19.3.0
- `@shopify/react-native-skia` 2.14.0（**注意：2.14 起 SkPath 不可变，必须用 `Skia.PathBuilder`**）
- `react-native-reanimated` 4.8.1 + `react-native-worklets` 0.14.1（版本必须配套）
- Skia 是原生模块，Expo Go 跑不了，必须 development build

## 架构铁律
**回放时钟必须在 UI 线程。** 三层分离：
- 动态层（价格线/均价线/成交量柱）→ Skia Picture + worklet，不过 JS 线程
- 静态层（网格/坐标轴）→ 普通 RN 组件，不重绘
- 同步层（五档/明细/价格区）→ `useAnimatedReaction` 节流 80ms 后 `runOnJS`

违反这条就会在高倍速下掉帧，而掉帧会被系统录屏原样录进去。

## 配色约定
A 股惯例：涨红跌绿（`src/theme.ts` 的 `C.up` / `C.down`），与欧美相反。

## 接入真实数据
只需替换 `src/data/mock.ts` 的 `buildSession()`，返回同样的 `SessionData` 结构
（`quote` / `minutes` 241 点 / `books` 等长 / `ticks` 升序），上层不用动。

## 本机环境缺口
无 Xcode（仅 Command Line Tools）、无 Android SDK。
JDK 已于 2026-12-10 从 Zulu 1.8 切到 Homebrew OpenJDK 21.0.12（`~/.zshrc` 的
`JAVA_HOME=$(/usr/libexec/java_home -v 21)`，备份 `~/.zshrc.bak-20261210`）。
Zulu 8 用户确认删除，但**本环境 sudo 被硬性拦截**，需用户自己在终端跑
`brew uninstall --cask zulu@8`；回滚 `brew install --cask zulu@8`。
注意 `~/www/hst/hzx-energy`（Spring Boot 2.3.2 + Lombok 1.18.24）锁死 1.8，
删后无法编译，迁移需 Spring Boot 3.x + Lombok 1.18.30+ + javax→jakarta。
真机运行仍需补齐 Xcode + Android SDK，或改用 EAS Build 云端编译。

## 环境限制
**`sudo` 在 WorkBuddy 环境里不可用**（setuid 二进制被拦，关沙箱也一样），
凡是 `/Library`、`/System` 等 root 权限路径的操作都得给命令让用户自己执行。

## npm 安装注意
本机 `~/.npm/_cacache` 有 root 权限残留，必须加 `--cache /tmp/...`；
skia 的 peer 依赖要加 `--legacy-peer-deps`。
