#!/usr/bin/env bash
# Runs the integration test on the running emulator, at 390 × 844 dp and on a tablet.
set -euo pipefail
cd "$(dirname "$0")"
: > results.log
for screen in "1170x2532 480" "1600x2560 320"; do
  read -r size density <<< "$screen"
  adb shell wm size "$size"
  adb shell wm density "$density"
  sleep 5
  flutter test integration_test -d emulator-5554 | tee -a results.log
done
adb shell wm size reset
adb shell wm density reset
node ../check.mjs results.log
