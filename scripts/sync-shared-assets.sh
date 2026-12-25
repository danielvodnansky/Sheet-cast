#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

mkdir -p \
  "$ROOT/android/app/src/main/assets/abcjs" \
  "$ROOT/android/app/src/main/assets/preview" \
  "$ROOT/android/app/src/main/assets/scores/samples" \
  "$ROOT/android/app/src/main/assets/scores/vanoce" \
  "$ROOT/cast-receiver/vendor/abcjs" \
  "$ROOT/cast-receiver/js"

cp "$ROOT/shared/abcjs/abcjs-basic-min.js" "$ROOT/android/app/src/main/assets/abcjs/"
cp "$ROOT/shared/abcjs/abcjs-basic-min.js" "$ROOT/cast-receiver/vendor/abcjs/"
cp "$ROOT/shared/player/lyrics.js" "$ROOT/android/app/src/main/assets/preview/lyrics.js"
cp "$ROOT/shared/player/player.js" "$ROOT/android/app/src/main/assets/preview/player.js"
cp "$ROOT/shared/player/midi-engine.js" "$ROOT/android/app/src/main/assets/preview/midi-engine.js"
cp "$ROOT/shared/player/lyrics.js" "$ROOT/cast-receiver/js/lyrics.js"
cp "$ROOT/shared/player/player.js" "$ROOT/cast-receiver/js/player.js"
cp "$ROOT/shared/player/midi-engine.js" "$ROOT/cast-receiver/js/midi-engine.js"
cp -R "$ROOT/shared/scores/." "$ROOT/android/app/src/main/assets/scores/"
mkdir -p "$ROOT/cast-receiver/scores" "$ROOT/cast-receiver/soundfonts" "$ROOT/android/app/src/main/assets/soundfonts"
cp -R "$ROOT/shared/scores/midi" "$ROOT/cast-receiver/scores/"
cp "$ROOT/shared/soundfonts/"*.js "$ROOT/cast-receiver/soundfonts/"
cp "$ROOT/shared/soundfonts/"*.js "$ROOT/android/app/src/main/assets/soundfonts/"

echo "Synced shared abcjs, player, and scores."
