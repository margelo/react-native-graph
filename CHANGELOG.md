# Changelog

## [1.6.2](https://github.com/margelo/react-native-graph/compare/v1.6.1...v1.6.2) (2026-12-22)


### 📚 Documentation

* add an edition for each released minor version and serve 1.6 as the stable docs ([#216](https://github.com/margelo/react-native-graph/issues/216)) ([a874e3d](https://github.com/margelo/react-native-graph/commit/a874e3d90139b7f4d07a65cee25dae206433b823))
* add the concept pages ([#214](https://github.com/margelo/react-native-graph/issues/214)) ([00c1727](https://github.com/margelo/react-native-graph/commit/00c1727c95fb4f3a2630e4c653aa6ee74d0a2b03))
* add the documentation site ([#211](https://github.com/margelo/react-native-graph/issues/211)) ([85bf624](https://github.com/margelo/react-native-graph/commit/85bf624470f84715dce64e1d1279d07a89e679c1))
* add the getting started, platform and renderer pages ([#213](https://github.com/margelo/react-native-graph/issues/213)) ([381a0be](https://github.com/margelo/react-native-graph/commit/381a0be669b75d80d14e99d081f57937e6ddedc1))
* add the guides ([#215](https://github.com/margelo/react-native-graph/issues/215)) ([ba99a80](https://github.com/margelo/react-native-graph/commit/ba99a801d7688ec35026fdac13436b689cac7cca))
* fix the API sidebar width, a hidden home link and unclear sampling notes ([#241](https://github.com/margelo/react-native-graph/issues/241)) ([17b07ec](https://github.com/margelo/react-native-graph/commit/17b07ec0b618a98ba49edb1641aa0a1f5b18d565))
* generate the API reference with TypeDoc ([#212](https://github.com/margelo/react-native-graph/issues/212)) ([8829227](https://github.com/margelo/react-native-graph/commit/882922704c789307a33536190571938afb364df9))
* link the READMEs and package homepages to the documentation site ([#217](https://github.com/margelo/react-native-graph/issues/217)) ([1f6ce0a](https://github.com/margelo/react-native-graph/commit/1f6ce0a1c8c5ff24f4fe0f735f2a53779f457bde))
* remove Bamboo and Pink Panda references and update Skia links ([#232](https://github.com/margelo/react-native-graph/issues/232)) ([91fa59b](https://github.com/margelo/react-native-graph/commit/91fa59b74d4b918b7b8b3b871a3a11169b3fcb21))

## [1.6.1](https://github.com/margelo/react-native-graph/compare/v1.6.0...v1.6.1) (2026-12-21)


### 📚 Documentation

* add Margelo banners to the READMEs ([#229](https://github.com/margelo/react-native-graph/issues/229)) ([ecfce0a](https://github.com/margelo/react-native-graph/commit/ecfce0a5f8bd1cfd9d5a8b9569861e9675e0ea07))

## [1.6.0](https://github.com/margelo/react-native-graph/compare/v1.5.0...v1.6.0) (2026-12-18)


### 🐛 Bug Fixes

* clear empty graphs and ignore scrubs with no visible points ([#167](https://github.com/margelo/react-native-graph/issues/167)) ([8a0e183](https://github.com/margelo/react-native-graph/commit/8a0e183f3559e37b332d6c707730239cfbb4cc57))
* clear the previous fill when the gradient is removed ([#204](https://github.com/margelo/react-native-graph/issues/204)) ([629223c](https://github.com/margelo/react-native-graph/commit/629223ccbbf7036ceebbeeb99c49813260daa0c9))
* close gradient fills under the first plotted point ([#182](https://github.com/margelo/react-native-graph/issues/182)) ([ed19c96](https://github.com/margelo/react-native-graph/commit/ed19c96e1aca6acd13cce06f0b2d25119d5c9580))
* color the built-in selection dot halo with selectionDotShadowColor ([#202](https://github.com/margelo/react-native-graph/issues/202)) ([e2973dc](https://github.com/margelo/react-native-graph/commit/e2973dcaafe67ade0dba5d6956648cdb6c952d59))
* declare the Skia and Gesture Handler peers and support both builder APIs ([#179](https://github.com/margelo/react-native-graph/issues/179)) ([47432f0](https://github.com/margelo/react-native-graph/commit/47432f0962d33970ca3ad57e0da2f1128effbd80))
* draw constant data and single points at their actual values ([#184](https://github.com/margelo/react-native-graph/issues/184)) ([1b7fdc5](https://github.com/margelo/react-native-graph/commit/1b7fdc5add8fd59192bd810643cb2f82de1b79e8))
* **example:** load CanvasKit before the web graph mounts ([#181](https://github.com/margelo/react-native-graph/issues/181)) ([a4530e0](https://github.com/margelo/react-native-graph/commit/a4530e06b4fdca1b429f5b42bd08ed8cdfa0d52d))
* fire gesture callbacks only during a pan and stop hidden pulses ([#183](https://github.com/margelo/react-native-graph/issues/183)) ([35fc98d](https://github.com/margelo/react-native-graph/commit/35fc98d7bcb33e833b5b4cb7c1f97e0f354d7a33))
* forward static graph layout events and filter native view props ([#187](https://github.com/margelo/react-native-graph/issues/187)) ([afdf258](https://github.com/margelo/react-native-graph/commit/afdf258dc204fc1feb3c28d6ddf6fb235f9b5616))
* keep the selection dot and fade on the plotted line ([#206](https://github.com/margelo/react-native-graph/issues/206)) ([ba6d6b9](https://github.com/margelo/react-native-graph/commit/ba6d6b95b9aaa7487254523f15804e34e3507b1c))
* parse graph colors with React Native's color parser ([#186](https://github.com/margelo/react-native-graph/issues/186)) ([020ff85](https://github.com/margelo/react-native-graph/commit/020ff8515420c7d20ccd649cb108a5408ebbb468))
* skip an empty gradientFillColors and fill a single color solid ([#200](https://github.com/margelo/react-native-graph/issues/200)) ([2788445](https://github.com/margelo/react-native-graph/commit/27884457b2930e428d10a1bbb18577c93a71c2eb))
* use timestamps for graph sampling and scrubbing ([#166](https://github.com/margelo/react-native-graph/issues/166)) ([ea2489a](https://github.com/margelo/react-native-graph/commit/ea2489a72ab1d125f3d504f3577be488e6bb9469))
* wait for a nonzero graph size before mounting the Skia canvas ([#185](https://github.com/margelo/react-native-graph/issues/185)) ([d1edbbd](https://github.com/margelo/react-native-graph/commit/d1edbbd634ec47b673a63e611baea3041cd1437d))


### 🔄 Code Refactoring

* simplify graph math and share line and fill transitions ([#199](https://github.com/margelo/react-native-graph/issues/199)) ([ee03904](https://github.com/margelo/react-native-graph/commit/ee03904e54e73875f8ccffd7a9cdc55621c65822))


### 🏗️ Project configuration and build flow

* configure CodeRabbit reviews ([#161](https://github.com/margelo/react-native-graph/issues/161)) ([35d5150](https://github.com/margelo/react-native-graph/commit/35d5150e5165fab80691550d27af3b46b8cd11ea))

## [1.5.0](https://github.com/margelo/react-native-graph/compare/v1.4.0...v1.5.0) (2026-12-17)


### ✨ Features

* add opt-in full-point rendering with checkExactPoints ([#107](https://github.com/margelo/react-native-graph/issues/107)) ([dc060b7](https://github.com/margelo/react-native-graph/commit/dc060b7394ac36274cbda7d61e57a1e79e1f27d5))
* start the pan gesture on a horizontal drag with panGestureHorizontalSlop ([#147](https://github.com/margelo/react-native-graph/issues/147)) ([4ae125e](https://github.com/margelo/react-native-graph/commit/4ae125e8066dc45541306e8947be64e1d9d0822b))


### 🐛 Bug Fixes

* build paths with Skia.PathBuilder for react-native-skia v3 ([#144](https://github.com/margelo/react-native-graph/issues/144)) ([9e5f50c](https://github.com/margelo/react-native-graph/commit/9e5f50c7348a1b78e3f3186166d8fc6801ef97ad))
* **example:** adopt iOS scene lifecycle ([#138](https://github.com/margelo/react-native-graph/issues/138)) ([ba337b8](https://github.com/margelo/react-native-graph/commit/ba337b8a1794d6dde24472cafdcc5829d092120e))
* render points sharing one date ([#131](https://github.com/margelo/react-native-graph/issues/131)) ([64957b2](https://github.com/margelo/react-native-graph/commit/64957b26673802a431eb988e59c47792afa6ed74))


### 🔄 Code Refactoring

* move library into package workspace ([#142](https://github.com/margelo/react-native-graph/issues/142)) ([5415479](https://github.com/margelo/react-native-graph/commit/5415479cc24e6e2026903a3aab069174d29bdb17))


### 🏗️ Project configuration and build flow

* add TypeScript project references and upgrade compiler ([#140](https://github.com/margelo/react-native-graph/issues/140)) ([4d1a7db](https://github.com/margelo/react-native-graph/commit/4d1a7dba873f966d1fab80bfbb8b3df3561c99e0))
* **example:** upgrade to Expo SDK 57 and React Native 0.86 ([#141](https://github.com/margelo/react-native-graph/issues/141)) ([0180470](https://github.com/margelo/react-native-graph/commit/018047006a3c56f7100d26a67a4615bb5c35c0b7))
* fix the app name and link ([#104](https://github.com/margelo/react-native-graph/issues/104)) ([d68f97c](https://github.com/margelo/react-native-graph/commit/d68f97c5b2f3499a972ff2f374c6af52e86fb5f9))
* merge the v1.4.0 release into main ([4125e5f](https://github.com/margelo/react-native-graph/commit/4125e5fcc59029f7fcfd4fbdfd78f31831126cfa))
* switch workspace package manager to Bun ([#139](https://github.com/margelo/react-native-graph/issues/139)) ([3c6d1a1](https://github.com/margelo/react-native-graph/commit/3c6d1a17d22c17bd4cec0283a207134408236f18))


### 📚 Documentation

* clarify custom axis labels ([#137](https://github.com/margelo/react-native-graph/issues/137)) ([82e74a1](https://github.com/margelo/react-native-graph/commit/82e74a164cf5a8908e3413502322f41b2374ac95))
* make usage example self-contained ([#136](https://github.com/margelo/react-native-graph/issues/136)) ([f6dc662](https://github.com/margelo/react-native-graph/commit/f6dc6627e490dbaf35a15a057b74c27075d729dc))
