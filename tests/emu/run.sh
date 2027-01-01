#!/bin/bash
# 에뮬레이터 점검 (GitHub Actions android-emulator-runner 안에서): 설치 → 권한 → 합성 알림·문자·공유 → 장부 확인·화면 저장
set -x
PKG=io.github.daewonyoon.budger
adb install -r -g "$APK" || exit 1
adb shell dumpsys package io.github.daewonyoon.budger | grep -m2 -E "versionCode|versionName" > out_ver.txt; cat out_ver.txt
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true
adb shell pm grant $PKG android.permission.READ_SMS || true
adb shell pm grant $PKG android.permission.RECEIVE_SMS || true
adb shell cmd notification allow_listener $PKG/$PKG.NotiListener
adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0
mkdir -p out; mv out_ver.txt out/ 2>/dev/null
# 에뮬레이터가 도중에 죽는 일이 있어(run 34·35) 메모리와 살아 있는지를 5초마다 남긴다
( set +x; while sleep 5; do echo "$(date +%T) $(free -m | awk '/Mem/{print "avail " $7 "MB"}') $(ps -eo rss,comm | awk '/qemu/{print "qemu " int($1/1024) "MB"}')"; done ) > out/host.txt 2>&1 & MON=$!
node tests/emu/run.js; echo "exit $?" > out/exit.txt
kill $MON 2>/dev/null
# 기기가 사라졌으면 이유를 남기고 끝낸다(그대로 두면 adb가 40분을 기다림)
if ! timeout 20 adb shell true; then
  echo "에뮬레이터가 도중에 꺼짐: 아래는 앱 실패가 아님"; tail -25 out/host.txt; sudo dmesg -T | tail -25 | tee out/dmesg.txt; exit 1
fi
# 홈 화면 위젯: 디버그 빌드의 WidgetShot이 실제 위젯 그리기를 예시 숫자로 세 크기에 그림 → out/widget.png
adb shell am start -W -n $PKG/.WidgetShot && sleep 3 && adb exec-out screencap -p > out/widget.png || true
W=$(adb shell wm size | grep -o "[0-9]*x[0-9]*" | tail -1); X=${W%x*}; Y=${W#*x}; adb shell input swipe $((X/2)) $((Y*85/100)) $((X/2)) $((Y*15/100)) 400 && sleep 2 && adb exec-out screencap -p > out/widget2.png || true
adb logcat -d -t 400 | grep -iE "budger|chromium|AndroidRuntime" > out/logcat.txt || true
exit 0
