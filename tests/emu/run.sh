#!/bin/bash
# 에뮬레이터 점검 (GitHub Actions android-emulator-runner 안에서): 설치 → 권한 → 합성 알림·문자·공유 → 장부 확인·화면 저장
set -x
PKG=io.github.daewonyoon.budger
adb install -r -g "$APK" || exit 1
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true
adb shell pm grant $PKG android.permission.READ_SMS || true
adb shell pm grant $PKG android.permission.RECEIVE_SMS || true
adb shell cmd notification allow_listener $PKG/$PKG.NotiListener
adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0
mkdir -p out
node tests/emu/run.js; echo "exit $?" > out/exit.txt
adb logcat -d -t 400 | grep -iE "budger|chromium|AndroidRuntime" > out/logcat.txt || true
exit 0
