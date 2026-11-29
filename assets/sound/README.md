# Game sound effects

Run `python3 scripts/prepare-sfx.py` from the repository root with Python 3 and FFmpeg installed. This regenerates recorded edits and original synthesized effects as mono 44.1 kHz, 16-bit WAV files.

`edits.json` records full source filenames, extraction ranges, frequency filters, optional denoising, fades, target peaks, and loop crossfades. Digital notification sounds bypass denoising. Peak normalization happens in floating point before PCM conversion. `generated.json` describes deterministic tone and filtered-noise layers; `scripts/sfx_synthesis.py` renders them without external sound libraries. Loop crossfades join the tail to the head rather than inserting silence between repeats.

## Sources

All 14 recordings in `source/` are CC0. The in-game end credits list the same authors, or the page title where the site made the sound (`src/render/scene/orbit/credits-data.ts`).

| Source file | Used for | Author and source |
|---|---|---|
| `copier.mp3` | Copier | [Noetech, Freesound](https://freesound.org/people/Noetech/sounds/551186/) |
| `paper.mp3` | Paper | [waterboy920, Freesound](https://freesound.org/people/waterboy920/sounds/67034/) |
| `water.mp3` | Water spill | [LPA134, Freesound](https://freesound.org/people/LPA134/sounds/329513/) |
| `keyboard.mp3` | Typing | [Laptop Soft Keyboard Typing 63, SFXMint](https://sfxmint.com/sounds/office-keyboard-63) |
| `chair.mp3` | Chair wheels | [SpliceSound, Freesound](https://freesound.org/people/SpliceSound/sounds/369871/) |
| `ringing.mp3` | Chime | [Positive Notification Chime 75, SFXMint](https://sfxmint.com/sounds/ui-chime-75) |
| `click.mp3` | Click, shutter | [Flem0527, Freesound](https://freesound.org/people/Flem0527/sounds/629979/) |
| `wind.mp3` | Wind | [sqeeeek, Freesound](https://freesound.org/people/sqeeeek/sounds/381853/) |
| `bird.mp3` | Bird wings | [IENBA, Freesound](https://freesound.org/people/IENBA/sounds/832945/) |
| `parrot.mp3` | Parrot squawk | [Loud Parrot Squawk 04, SFXMint](https://sfxmint.com/sounds/parrot-squawk-04) |
| `door-close.mp3` | Door | [Soft Latch Door Closing 15, SFXMint](https://sfxmint.com/sounds/door-close-15) |
| `impact.mp3` | Thud | [Dull Wall Thud 82, SFXMint](https://sfxmint.com/sounds/impact-thud-82) |
| `access.mp3` | Checkpoint | [Keycard Swipe Access Granted 01, SFXMint](https://sfxmint.com/sounds/access-granted-01) |
| `ui-error.wav` | Fail buzz | [Error Buzz, Mildly Useless](https://mildlyuseless.com/res/ui-error-buzz) |

Licences: [Freesound CC0](https://creativecommons.org/publicdomain/zero/1.0/), [SFXMint license](https://sfxmint.com/license), [Mildly Useless license](https://mildlyuseless.com/res/license).

## Playback coverage

| Interaction | Audio |
|---|---|
| Copier, paper impact, spill, landing, slipping, pickup, docking | Existing edited recordings |
| Opening and nearby office typing | Edited keyboard recording |
| Head and bundle impact | Edited thud recording |
| Checkpoint and failure | Edited access and error recordings |
| Rooftop, meeting and dispatch doors | Edited latch and synthesized sliding door |
| Lift arrival and travel | Edited bell and synthesized motor loop |
| Extinguisher | Edited lever click and synthesized gas loop |
| Chair and convoy motion | Crossfaded chair recording; horn at express transition |
| Vent and duct warning, blast | Synthesized motor loop and edited wind |
| Employee-of-the-month portrait drop | Quiet synthesized paper flutter |
| Rooftop takeoff | Synthesized windup, kick and edited wind |
| Sky desks, signs, floating gear | Synthesized wood creak and metal rattle |
| Approaching bird and bird collision | Edited squawk and existing impact recording |
| Satellite tracking, lock and capture | Synthesized scan until the shot, lock warning; dedicated edited shutter |
| Orbit speed steps | Synthesized motor rise |
| Bin fall | Synthesized hollow knocks and paper-like noise |
| Menu buttons and volume confirmation | Synthesized tap and confirmation |
| Stage 5 attendance check | Synthesized badge-reader beep |
| Ending network loss | Synthesized falling two-note chime |

`src/presentation/scene-audio.ts` observes snapshots without changing gameplay. Its stage modules produce one-shot and persistent-loop requests. `src/ui/game-audio.ts` shares routing between the game and motion preview. The Web Audio loop mixer reuses sources, fades changes, limits simultaneous loops, and retires voices when an emitter stops or moves out of range. Pause, restart, replay viewing, seeking and hidden tabs clear playback. The stage 4→5 camera turn mutes music and effects; stage 5 restarts its music and sounds the attendance beep as the bubble pops. The sky release and parked ending otherwise remain quiet apart from the one network-loss chime and the epilogue beats; the shutter fires as each satellite damage zone opens. The clock-out credits (`src/presentation/credits-audio.ts`) reuse these samples at fixed seconds of ending time: accelerating stamps, the chair squeak and gas-lift sigh, card-reader beeps followed by each coworker's own sound, and the punch-clock bang.

## Verification

Use Play in `/preview.html`; seeking is silent. Relevant scenes include `office-typing`, `rooftop-entrance`, `lift-arrival-audio`, `extinguisher-spray`, `rooftop-shaft-low`, `rooftop-takeoff`, `sky-surface-audio`, `orbit-route`, `orbit-photo`, `sky-to-orbit`, `orbit-ending` and `orbit-ending-credits`. The photograph marker identifies its real capture frame; the shutter itself follows the zone opening. Rewinding or looping a scene resets sound history.

`tests/scene-audio.test.mjs` covers transition timing, distance, cancellation, the photograph, preview collision events and gameplay isolation. `tests/sound-assets.test.mjs` checks PCM formats, durations, headroom and sample boundaries. Final timbre and music balance should also be checked by listening in the game.
