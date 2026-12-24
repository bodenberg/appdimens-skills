#!/usr/bin/env bash
# Runs the instrumented tests on the running emulator, on three screens. Arguments go to Gradle.
set -euo pipefail
cd "$(dirname "$0")"
: > results.log
for screen in "1080x2400 480" "1080x2400 420" "1600x2560 320"; do
  read -r size density <<< "$screen"
  adb shell wm size "$size"
  adb shell wm density "$density"
  sleep 5
  adb logcat -c
  gradle :app:connectedDebugAndroidTest --console=plain "$@"
  adb logcat -d -s ADRESULT:I >> results.log
done
adb shell wm size reset
adb shell wm density reset
node ../check.mjs results.log
