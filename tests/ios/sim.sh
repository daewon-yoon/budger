#!/bin/bash
# 실제 iOS 시뮬레이터의 Mobile Safari로 주요 화면을 열어 찍는다 (탭은 못 하므로 ?try=1 둘러보기 주소로 화면을 연다)
set -x
mkdir -p out
U=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; xs=[x for k,v in d.items() if 'iOS' in k for x in v if x['name'].startswith('iPhone 16') or x['name'].startswith('iPhone 15')]; print(xs[0]['udid'] if xs else '')")
[ -z "$U" ] && U=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; xs=[x for k,v in d.items() if 'iOS' in k for x in v if x['name'].startswith('iPhone')]; print(xs[0]['udid'])")
xcrun simctl list devices | grep "$U"
xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b
xcrun simctl status_bar "$U" override --time "9:41" --batteryState charged --batteryLevel 100 || true
B=https://mybudger.vercel.app
shot() { xcrun simctl openurl "$U" "$2"; sleep ${3:-10}; xcrun simctl io "$U" screenshot "out/$1.png"; }
shot ios-01-landing "$B/" 14
shot ios-02-ledger "$B/?try=1" 12
shot ios-03-fin "$B/?try=1&tab=fin"
shot ios-04-us "$B/?try=1&tab=us"
shot ios-05-pay "$B/?try=1&act=pay"
shot ios-06-paste "$B/?try=1&act=paste"
shot ios-07-shot "$B/?try=1&act=shot"
shot ios-08-auto "$B/?try=1&act=auto"
shot ios-09-todo "$B/?try=1&act=todo"
shot ios-10-day "$B/?try=1&day=$(date +%Y-%m-%d)"
shot ios-11-srch "$B/?try=1&act=srch"
xcrun simctl shutdown "$U" || true
