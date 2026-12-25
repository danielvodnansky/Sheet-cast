# ABC Cast Score

Karaoke-style ABC playback on the phone or on a TV through Chromecast. The Android app shows the score, lyrics, and transport controls. The Cast receiver draws a large high-contrast score on the TV, highlights the current note, and scrolls by staff lines.

Czech is the default UI language. English is used when the device language is English.

## What you need

- Android Studio or a JDK 17+ command-line Android SDK
- A Google Cast developer account if you want TV playback
- GitHub Pages for the receiver

Phone playback is free and works without Chromecast. Casting the score to a TV needs a Custom Receiver. Google charges a one-time $5 fee to register a Cast developer account; after that the App ID itself is free. The Default Media Receiver is free but cannot show this score UI, so it is not a substitute.

## 1. Deploy the Cast receiver

The receiver is the static site in `cast-receiver/`.

1. Push this repository to GitHub.
2. In the repository settings, open **Pages** and set the source to **GitHub Actions**.
3. The workflow `.github/workflows/deploy-cast-receiver.yml` copies `shared/` assets into the receiver and publishes `cast-receiver/`.
4. After the workflow succeeds, note the Pages URL, for example `https://danielvodnansky.github.io/Sheet-cast/`.

You can also preview locally:

```bash
bash scripts/sync-shared-assets.sh
python3 -m http.server 8080 --directory cast-receiver
```

## 2. Register the Cast app

1. Open the [Google Cast SDK Developer Console](https://cast.google.com/publish/).
2. Create a **Custom Receiver**.
3. Set the receiver URL to the GitHub Pages URL from step 1.
4. Copy the generated **App ID**.
5. Put that ID in `android/app/src/main/res/values/strings.xml`:

```xml
<string name="cast_app_id">YOUR_CAST_APP_ID</string>
```

Replace `YOUR_CAST_APP_ID` with the real ID. Until then the phone player still works; Cast discovery will not find a receiver.

The custom message namespace is `urn:x-cast:com.abccast.score`.

Sender commands: `LOAD_SCORE`, `PLAY`, `PAUSE`, `SEEK`, `SET_TEMPO`, `SET_LOOP`, `RESET`, plus `STOP`, `SET_LYRIC_LANG`, `SET_THEME`, `SET_CLARINET`, and `NUDGE_BAR`.

Receiver replies: `POSITION_UPDATE`, `PLAYBACK_STATE`.

## 3. Build and run the Android app

```bash
bash scripts/sync-shared-assets.sh
cd android
./gradlew :app:assembleDebug
./gradlew :app:installDebug
```

Or open the `android/` folder in Android Studio and run the `app` configuration.

- minSdk 26
- compileSdk / targetSdk 35
- Package `com.abccast.score`

## Using the app

- Open the preinstalled **Tichá noc** sample written for B clarinet.
- Browse **Vánoce** for traditional Czech and American Christmas carols.
- Select **Jen MIDI aranžmá** (MIDI arrangements only) to show the 17 entries with backing voices from source MIDI files. These entries and the clarinet sample carry a **MIDI aranžmá** badge.
- Import a `.abc` file with the system file picker, or paste ABC text.
- Rename or delete saved songs.
- Choose lyric language when a score has more than one, for example Silent Night / Tichá noc / Stille Nacht.
- Toggle B clarinet to show written pitch (+2 semitones) and keep the backing track at sounding pitch.
- Set speed from 50% to 150% and transpose by −6 to +6 semitones.
- Play on the phone without Chromecast. Current notes light up while the MIDI accompaniment plays melody, bass, and chords.
- Leaving the song stops playback.
- Use the full-screen button to follow the current staff and lyrics.
- Connect with the Cast button only when you want the TV.
- Transport: Play/Pause, Stop, seek bar, −1/+1 bar, Loop, and a one-bar metronome count-in.

## Library

ABC files live in `shared/scores/`. `scripts/sync-shared-assets.sh` copies them, plus vendored abcjs, into the Android assets and the receiver.

See [the library guide](docs/abc-library.md) for sources, edition choices and regeneration tests.

## License

Application code is MIT. abcjs is MIT; see `shared/abcjs/LICENSE-abcjs`.
