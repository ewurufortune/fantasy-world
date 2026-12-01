# Streamer Life audio

Sourced 2026-11-30 for Streamer Life only, to replace music and interface sounds that were byte-identical to Essential Popstar 2 Classic (a-faction-more-powerful) and Vice City. None of the files below are used by those games. Original source-page snapshots for the OpenGameArt tracks are in `license-pages/`; Kenney's licence files are in `ui/`. Machine-readable list: `sources.json`.

## Music (app-wide playlist, in play order)

The game plays these one after another from launch and keeps going across screens (see `src/audio-engine.mjs`). Re-encoded to 96 kbps stereo MP3 with loudness normalised to -16 LUFS; compositions unchanged.

| File | Title | Author | Licence | Source |
|---|---|---|---|---|
| music/track-chill-wave.mp3 | Chill Wave | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600048 |
| music/track-pixelland.mp3 | Pixelland | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500076 |
| music/track-funky-house.mp3 | Funky House | Of Far Different Nature | CC0 1.0 | https://opengameart.org/content/funky-house |
| music/track-local-forecast.mp3 | Local Forecast - Elevator | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1300012 |
| music/track-electrodoodle.mp3 | Electrodoodle | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200079 |
| music/track-hep-cats.mp3 | Hep Cats | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500022 |
| music/track-midnight-drive.mp3 | Midnight Drive | congusbongus | CC0 1.0 | https://opengameart.org/content/midnight-drive |
| music/track-funkorama.mp3 | Funkorama | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100474 |
| music/track-neon-laser-horizon.mp3 | Neon Laser Horizon | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2000023 |
| music/track-werq.mp3 | Werq | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1800005 |
| music/track-cipher.mp3 | Cipher | Kevin MacLeod (incompetech.com) | CC BY 4.0 | https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100844 |

CC BY 4.0 credit line (shown in Settings > Music credits): "<Title>" Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/

## Interface sounds

Kenney UI Audio (https://kenney.nl/assets/ui-audio) and Kenney Digital Audio (https://kenney.nl/assets/digital-audio), CC0 1.0. Converted from OGG to 16-bit mono WAV.

| File | Kenney file | Used for |
|---|---|---|
| ui/tap.wav | ui-audio/click1.ogg | ui-click, map-select, menu-close, ui-back, dialogue-next |
| ui/toggle.wav | ui-audio/switch2.ogg | toggle |
| ui/open.wav | ui-audio/rollover3.ogg | menu-open |
| ui/tick.wav | ui-audio/click4.ogg | task-progress-tick |
| ui/notification.wav | digital-audio/twoTone1.ogg | phone-notification |
| ui/error.wav | digital-audio/lowDown.ogg | locked-or-error |
| ui/reward.wav | digital-audio/powerUp2.ogg | reward |
| ui/new-release.wav | digital-audio/zapThreeToneUp.ogg | new-release |
| ui/quest-complete.wav | digital-audio/threeTone1.ogg | quest-complete |
| ui/confirm.wav | digital-audio/highUp.ogg | confirm |

## Scene sound

Ambience loops and scene one-shots (`scene/`) are CC0-1.0 or public domain and were already unique to Streamer Life. Sources, authors and processing: `scene/CREDITS.md` and `scene/sources.json`.
