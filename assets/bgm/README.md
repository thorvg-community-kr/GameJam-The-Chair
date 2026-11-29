# Background music

Every track is encoded as 80 kbps AAC (`.m4a`) so it plays in every browser. `src/presentation/music.ts` picks the track for each screen, and the end credits list the same entries (`src/render/scene/orbit/credits-data.ts`).

| File | Plays during | Title | Author | Source | Licence |
|---|---|---|---|---|---|
| `start.m4a` | Title | Cyberpunk Beauty | Tarush Singhal | [OpenGameArt](https://opengameart.org/content/cyberpunk-beauty) | CC0 |
| `stage1-2.m4a` | Stages 1 and 2, and the credits reprise | Two Left Socks | congusbongus | [OpenGameArt](https://opengameart.org/content/two-left-socks) | CC0 |
| `stage3.m4a` | Stage 3 | Sunset Walk | KiluaBoy | [OpenGameArt](https://opengameart.org/content/sunset-walk-ambient-quiet-sweet-loop) | CC0 |
| `stage4.m4a` | Stage 4 | Once Upon a Time | TAD | [OpenGameArt](https://opengameart.org/content/once-upon-a-time-loop) | CC0 |
| `stage5.m4a` | Stage 5 | Synthwave House Loop | Fupi | [OpenGameArt](https://opengameart.org/content/synthwave-house-loop) | CC0 |
| `ending.m4a` | Stage 5 ending and epilogue | Ending theme | Source unknown, to be confirmed | Source unknown, to be confirmed | To be confirmed |

The end credits play `stage1-2.m4a` (Two Left Socks) again from its start, as a separate `credits` track. When the ending theme's source is confirmed, fill in its `author` in `CREDITS.music` and update this table.
