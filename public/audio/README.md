# Ambient music

goshopp plays tracks listed in `tracks.json` from this folder, crossfading between them.
When the list is empty, the player generates a gentle lo-fi loop in the browser with Tone.js.

**Only add tracks you have the right to use**: royalty-free tracks whose licence allows
use on a commercial website, or tracks you have licensed. Keep the licence details in the manifest.

```json
[
  {
    "title": "Rue des Martyrs",
    "artist": "Artist Name",
    "src": "/audio/rue-des-martyrs.mp3",
    "license": "CC BY 4.0, https://example.com/track-page"
  }
]
```

Tips: 128–192 kbps MP3, normalised to around −16 LUFS, 2–4 minutes each.
