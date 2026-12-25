# Cast setup

1. Host `cast-receiver/` on HTTPS. GitHub Pages is the supported path.
2. Register a Custom Receiver in the Cast Console with that URL.
3. Paste the App ID into `cast_app_id` in `strings.xml`.
4. The sender and receiver talk on `urn:x-cast:com.abccast.score`.

The receiver starts with idle timeout disabled so the score stays on screen while singers use it.

Phone audio uses abcjs inside a local WebView. TV audio uses the same player in the Cast receiver. Choose the output on the player or in Settings.

Casting is optional. Local playback does not need a Cast account. A Custom Receiver requires a Google Cast developer account, which currently has a one-time $5 registration fee. There is no free Custom Receiver registration. The free Default Media Receiver cannot display this karaoke score.
