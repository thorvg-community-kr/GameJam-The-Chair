# GameJam-The-Chair

[English](README.md) | [한국어](README-ko.md)

A physics action game about an office chair escaping the company—with an employee who refuses to stop working still sitting on it.
Roll, jump, and use fire-extinguisher recoil to escape through five stages: office, meeting rooms and corridors, rooftop, sky, and space.
**The chair wants to clock out. The employee keeps typing.**

<a href="https://thorvg-community-kr.github.io/GameJam-The-Chair/">
  <img width="1189" height="607" alt="KakaoTalk_Photo_2026-11-14-23-36-12 001" src="https://github.com/user-attachments/assets/9e7f1993-fd3c-46c6-b691-787d98c25030" />
</a>

<br/>
<br/>

## Controls

| Key | Action |
|---|---|
| ← / → | Move |
| ↑ | Jump in stages |
| ↓ | Enter or leave the meeting room |
| Space | Spray after collecting the fire extinguisher |
| P / Esc | Pause |
| R | Retry from the last checkpoint |

<br/>
<br/>

## Screenshots

<img width="402" height="205" alt="KakaoTalk_Photo_2026-11-14-23-36-13 006" src="https://github.com/user-attachments/assets/e1a2dfb7-c57d-4bf3-9a76-272c228b3c55" />
<img width="402" height="205" alt="KakaoTalk_Photo_2026-11-14-23-36-13 008" src="https://github.com/user-attachments/assets/d80b926f-e9ef-4b10-b14a-1888bcb86a44" />

<br/>
<br/>

## ThorVG Features

All in-game scenery, characters, objects, and visual effects are rendered as vectors with ThorVG WebCanvas.
- **Shape, paths, and gradients:** backgrounds, characters, and objects.
- **Masks, clipping, and blending:** clock transition and puddle reflections.
- **Gaussian and motion blur:** glowing graph lines and flying documents.
- **Scene transforms and reuse:** grouped background movement.
- **Text and TTF fonts:** dialogue and signs.
- **Vector-rendered 2.5D:** camera transitions and space scenes.

<br/>
<br/>

## Team

| Member | Main Contributions |
|---|---|
| [juyonLee00](https://github.com/juyonLee00) | Stage 1–3 design, 2.5D visual presentation, character and environment graphics |
| [leedonggyu1848](https://github.com/leedonggyu1848) | Opening sequence, overall story design, Stage 4–5 design, debugging tools |

Both members contributed across shared areas.

<br/>
<br/>

## Credits

- Rendering: [ThorVG](https://github.com/thorvg/thorvg) and ThorVG WebCanvas.
- Made by leedonggyu1848 and juyonLee00 (game design, programming, art and animation, sound design).
- Music: Cyberpunk Beauty (Tarush Singhal), Two Left Socks (congusbongus), Sunset Walk (KiluaBoy), Once Upon a Time (TAD) and Synthwave House Loop (Fupi), all CC0 from OpenGameArt; the end credits reprise Two Left Socks. The ending theme's source is unknown and still to be confirmed. See [music sources](assets/bgm/README.md).
- Sound effects: Noetech, LPA134, waterboy920, SpliceSound, Flem0527, sqeeeek and IENBA on Freesound, SFXMint, and Mildly Useless, all CC0. See [sound sources](assets/sound/README.md).
- Fonts: Black Han Sans, Do Hyeon, and Jua, licensed under SIL OFL 1.1. See [font licenses](src/assets/fonts/).
- Special thanks: ThorVG Community.
- Created for the OSSCA ThorVG Game Jam.
- Project license: [MIT](LICENSE).

## Development

Coding conventions and verification commands are in [Coding style](CODING_STYLE.md).
