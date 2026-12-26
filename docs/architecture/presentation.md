# 프레젠테이션

프레젠테이션은 코어 snapshot과 `GameEvent`를 입력으로 받습니다. 화면 효과는 게임 판정에 다시 들어가지 않습니다.

## 렌더링 경로

`createRenderer()`는 두 canvas를 사용합니다.

| 레이어 | 기술 | 내용 |
|---|---|---|
| base | Canvas2D | ThorVG를 사용할 수 없을 때 벡터 장면을 대신 그림 |
| tvg | ThorVG WebCanvas | 게임의 절차적 벡터 장면 |

DOM은 집중력, 메뉴, 터치 컨트롤, 종료 panel처럼 조작과 접근성이 필요한 HUD만 담당합니다. 플레이어 반응, 1스테이지 동료 대사, 스테이지 제목 카드는 `scene/shared/talk.ts`가 ThorVG 말풍선과 Text로 그립니다.

`renderer.draw()`는 snapshot과 effect를 mutable `RenderCtx`에 넣고 camera, scale, vertical offset을 계산합니다. 현재 스테이지에 따라 `drawWorld()`, `drawBuilding()`, `drawRooftop()`, `drawCloudStart()`, `drawOrbit()`를 호출합니다. 선택 기준은 `src/presentation/stages.ts`입니다.

장면 함수는 `RenderCtx`의 polygon, path, gradient, layer helper를 호출합니다. helper는 화면 좌표의 `DrawCommand[]`를 만듭니다. `paint()`는 명령을 ThorVG `Shape`와 `Scene`으로 변환하고 `Canvas.update().render()`를 실행합니다.

### ThorVG raster size

Camera positions, text layout and input remain in CSS pixels. The root ThorVG
`Scene` maps those coordinates to the backing buffer. WebCanvas DPR scaling is
disabled because the root already applies it. The F3 panel reports the actual
raster size and its ratio to the CSS width.

The resolution selector in Settings shows the current buffer dimensions.
Changes apply to the next frame and persist in
`the-chair-resolution`. The game, motion preview and replay tool read it on
startup. Original follows the uncapped WebCanvas scale, including its pixel
rounding. The 960, 1280, 1920 and 2560 px choices cap the width without
upscaling smaller displays. Only Auto (the default) adapts to the scene or
paint time.

- WebGL uses the WebCanvas DPR curve up to 1800 physical pixels wide. The title
  and opening share a 1440 pixel cap through all six iris transitions.
- Software rendering starts with an 800 pixel cap. Four consecutive paints over
  14 ms lower the cap one step. Ninety consecutive paints under 7 ms raise it
  one step. The available caps are 640, 800 and 1000 pixels. A size change takes
  effect before the next paint so resizing never clears a completed frame.

These limits trade some sharpness on large displays for less work in blur,
blend and mask buffers. Check both `?renderer=gl` and `?renderer=sw` when tuning
them. Measure browser frame intervals as well as CPU paint time because WebGL
submits work asynchronously.

## ThorVG 사용 범위

게임 장면은 다음 ThorVG 기능을 사용합니다.

- cubic path, fill, stroke, dash, linear·radial gradient
- trim path, opacity, blend
- scene grouping, clip path, alpha mask
- Gaussian blur와 motion blur
- shape와 scene pool을 통한 프레임 간 객체 재사용
- `Text`와 `Font.load()`: 장면 속 모든 글자. `DrawCommand`의 `text`로 들어가 앞뒤 도형과 그리기 순서가 맞습니다.

글꼴은 세 가지 OFL 글꼴의 subset입니다(`src/render/fonts.ts`). Black Han Sans는 간판과 복사기 외침, Do Hyeon은 표지와 안내(`ctx.label`), Jua는 말풍선에 씁니다. 어느 글꼴에도 없는 `…`, `·`는 `fitGlyphs()`가 바꾸고, `♪`는 말풍선이 벡터 음표로 그립니다. 문구를 바꾸면 `node scripts/subset-fonts.mjs`(fontTools 필요)로 subset을 다시 만들고, `tests/font-coverage.test.mjs`가 글리프 누락을 검사합니다. 글자 너비는 ThorVG가 로드된 뒤 `Text.bounds()`로 잽니다.

시작 화면은 별도 ThorVG `Animation`으로 `assets/powred.by.thorvg.1.json` Lottie 파일을 재생합니다.

5스테이지 엔딩 크레딧(`scene/orbit/credits.ts`)은 에필로그 뒤 48초 동안 이어지는 "퇴근 처리" 컷 여섯 개입니다. 컷마다 `scene/orbit/credits/` 아래 모듈 하나가 있고(`badges`, `coworkers`, `playlist`, `fonts`, `thanks`, `clockout`), `credits/timeline.ts`의 `CREDIT_CUTS`가 시작 시각을 정합니다. 모든 컷은 엔딩 시간의 순수 함수입니다. 컷은 에필로그 초광각 샷의 지구 배경 위에 320 단위 너비의 무대(`credits/kit.ts`)를 화면에 맞춰 그리므로 휴대폰 폭에서도 배치가 같습니다. 의자와 사람은 `credits/figures.ts`가 에필로그와 같은 `endingChair` 3D 모델과 포즈(등받이 기울기, 가스 실린더 sink, 굴러가기)를 컷마다 다른 카메라로 그립니다. 사람은 위치만 바꾸는 `riderPose`로만 그려 항상 무표정입니다.

컷들은 ThorVG 기능을 직접 씁니다. CCTV 스캔은 gradient와 `add` blend, 사원증 위 스캔 줄은 사원증 모양 clip, 도장 잉크는 `multiply` blend, 체크 표시는 trim path로 그려집니다. ①의 야근 칸은 ✔ → ×3 → ×12 → ×99+로 빨라지는 카운터이고, 근무 기록 영수증이 사원증 아래로 한 줄씩 인쇄되어 화면 밖까지 이어집니다. 0.5초 멈춘 뒤 '의자 조립' 도장이 찍히며, 도장 잉크는 사원증 모양으로 clip됩니다. 오른쪽 사원증은 0.3초 늦게 같은 박자를 따릅니다. 간판은 불 켜진 글자 사본을 clip하고 clip 끝을 글자 경계로 옮겨 오른쪽부터 한 글자씩 꺼지게 하며, 노트북 불빛은 radial gradient와 `screen` blend입니다. ⑤의 ThorVG 로고는 시작 화면과 같은 Lottie를 `lottie` 명령으로 다시 씁니다. `holdsText`를 켠 layer에 넣어야 `screen` blend가 Lottie에도 적용되어 검은 배경이 빠집니다. Lottie JSON은 `render/thorvg.ts`가 글꼴과 함께 불러오며, 불러오기 전이나 Canvas2D fallback에서는 `Powered by ThorVG` 글자를 씁니다.

크레딧 내용은 `scene/orbit/credits-data.ts`의 데이터(사람과 역할, 스테이지별 음악, 효과음 14개(물건, 의성어, 작가 또는 원제와 번호, 사이트, 라이선스, 등장 구간), 글꼴, 특별히 감사한 분들)만 고치면 됩니다. 플레이리스트의 END 줄(엔딩 테마)은 작가를 아직 모르므로 `author: null`이고 제목만 보입니다. 마지막 CREDITS 줄은 크레딧 동안 다시 트는 Two Left Socks이며 `note: 'credits.reprise'`가 붙고 재생 중 표시가 이 줄에 있습니다. 새 문구는 `src/i18n.ts`에 영어와 한국어로 넣고 글꼴 subset을 다시 만듭니다. 효과음은 `presentation/credits-audio.ts`가 컷 모듈이 내보내는 박자 시각에 맞춰 게임의 기존 샘플을 냅니다. 크레딧이 끝나면(`CREDITS_CLOSE`) `main.ts`가 `closeCredits` 명령을 보내고, 건너뛰기 버튼과 크레딧 중 `Esc`도 같은 명령을 보냅니다. 닫힌 뒤에는 마지막 컷 화면이 그대로 페이드아웃되고 타이틀로 돌아갑니다. 명령은 기록되므로 리플레이도 같은 시점에 타이틀로 돌아갑니다. ②에는 바닥이 없습니다. 지구의 밤 쪽 위에서 사무실이 무중력으로 흩어져 떠 있습니다(`credits/scenery.ts`). 지구는 게임의 `orbitEarth`(대륙, 밤 그늘, 대기 테두리)를 ①처럼 지구 위에서 보는 카메라로 그리며, 컷 시작에 수평선이 ①의 구도에서 천천히 자리를 잡습니다. 처음에는 보이는 도시가 모두 꺼져 있습니다. 효과음 출처 14개가 게임 순서대로 세 무리(사무실, 건물·옥상, 하늘·궤도)로 오른쪽에서 비스듬한 줄로 떠와 출입 단말기를 찍습니다. 새(마코앵무)와 흰 로봇 앵무새는 날아옵니다. 찍은 뒤에는 4스테이지의 떠다니는 문(`floatingDoorArt`)으로 나가 작아지며 지구로 내려가고, 각자 다른 게임 도시의 화면 위치에 닿으면 그 도시 불빛이 켜집니다. 불빛은 게임의 `orbitEarthLights` 그림 그대로이며, `orbitEarth`와 `orbitEarthCityLights`의 `cityGlow`(도시별 밝기)로 어떤 도시를 얼마나 켤지 정합니다. 이 옵션이 없으면 게임 화면은 이전과 같습니다. 물건은 모두 게임이 실제로 쓰는 renderer로 그립니다(`credits/commuters.ts`). 2D 소품은 `credits/game-art.ts`의 `withGameArt`가 `RenderCtx` 카메라를 credits frame에 맞춰 게임 함수를 그대로 호출하고, 3D CCTV와 위성은 `figures.ts`의 `drawModel`로 그립니다. 위에는 옥상의 형광등 3개(`ceilingLamp`, `ceilingLampBeam`), 18:00에 멈춘 채 초침만 가는 벽시계, 사무실 화분이 떠 있습니다. 사람은 문 옆에, 의자는 단말기 옆에 떠 있습니다. 한 무리가 모두 나가면 형광등 하나가 딸깍 꺼지고(게임의 click 샘플) 빛이 사라집니다. 세 무리가 끝나면 단말기 화면만 밝고, 단말기도 떠나면 사람과 의자만 어둑하게 남아 지구의 불빛이 화면에서 가장 밝습니다. 마지막에 의자가 인사합니다. 무리의 구분은 배경 뒤로 천천히 떠가는 그 스테이지의 게임 그림(사무실 책상과 서류, 회의실 문과 환풍구, 구름과 위성)으로 보여 줍니다. 읽는 곳은 화면 폭의 약 30%인 단말기 화면 하나이고 항상 세 줄입니다: 스피커 아이콘과 `소리 이름 · 의성어`(의성어는 주황), 크게 쓴 크레딧 대상(개인 작가가 있으면 작가, 사이트가 직접 만든 소리면 번호까지 포함한 페이지 제목, 예: `Loud Parrot Squawk 04`), 사이트 태그(제목에 번호가 없을 때만 `#번호`를 붙임). 긴 원제는 화면에 맞게 줄어들고 작은 두 줄도 함께 줄어듭니다. 첫 탭 전에는 `퇴근 카드를 대 주세요 ▸`가 깜박이고, 단말기가 스스로 찍기 직전에는 `오늘도 수고하셨습니다`가 뜹니다. 출구 표지판은 `↓ 집 (지구)`이고, 라이선스는 그 아래에 한 번(`전원 CC0`)만 씁니다. blur는 쓰지 않습니다. 미리보기는 `/preview.html`의 `orbit-ending-credits`이며 컷마다 marker가 있습니다. ②에는 대기 화면, 세 무리, 첫 형광등 꺼짐, 작별 인사, 단말기 퇴근, 14번째 도시 불빛, 의자 인사 marker가 따로 있습니다.

Canvas2D fallback은 기본 path, fill, stroke, gradient, blend를 그립니다. alpha mask, motion blur, trim path는 재현하지 않으며 group 효과도 ThorVG와 완전히 같지 않습니다. fallback은 게임 진행을 유지하기 위한 경로이지 시각적 동등성 검사가 아닙니다.

## 장면과 paint 객체

스테이지 장면은 `src/render/scene`에 있습니다. 공용 캐릭터와 물, 청소부, 소화기 분사 같은 요소는 별도 모듈로 분리되어 있습니다.

`RenderCtx`는 offset, rotation, scale, mirror, 현재 layer를 공유합니다. 장면 helper는 바꾼 값을 호출 범위 안에서 복구해야 합니다. layer는 중첩 stack이 아니므로 `beginLayer()`와 `endLayer()`를 겹쳐 사용하지 않습니다.

A `kind: 'group'` command wraps every command, text and layer up to its closing
marker (`group: null`) in a ThorVG `Scene`. A group prefix keeps pooled child
Scenes separate from copies outside the group.

The opening draws the clock first and reveals the office through a circular
iris. A small aperture with at most 100 commands uses a path clip. As the
circle and child count grow, a shared alpha mask avoids repeating the clip
for every child on GL. Each approach has its own pool key. Blend layers stay
outside the group with the iris as their clip because ThorVG 1.1.3 SW drops
their blend inside a masked group. The renderer skips covered clock commands
and removes the entire clock and mask once the iris covers the viewport.

### Light and glow costs

- The title and opening apply a uniform tint to freshly generated office
  colours. The light beams screen over the tinted surfaces, using a colour
  calibrated for mid-grey. Text, HUD and effects drawn afterwards keep their
  own colours.
- A soft beam uses a gradient at the near edge and a one-axis ThorVG blur
  across the shaft. A change to `blurAxis` invalidates the cached filter even
  when the blur radius stays constant.
- The rooftop graph draws concentric strokes with shared geometry and trim
  inside each additive Scene. This keeps the glow on the rail without
  filtering the empty space in its bounding box.

`paint/commands.ts`는 순서를 유지하며 인접한 호환 layer를 묶습니다. `paint/thorvg.ts`는 shape, text, scene 풀을 재사용합니다. 새 paint 속성을 추가하면 다음 프레임에 이전 값이 남지 않도록 reset 처리도 추가해야 합니다. 카메라와 바퀴 회전은 이전 draw 결과를 사용하며, 스테이지 변경이나 시간 역행에서 초기화됩니다.

### Geometry and path updates

The office skips props whose full width falls outside the camera, keeping
three screen pixels of margin. Expand the bounds in `scene/office/world.ts`
when adding details that extend past a prop. The window cache stores world
coordinates by window index, seed and position. Camera transforms, dusk colors
and flickering lights still follow the current frame, including replay seeks.

The opening iris and the paint culler use `pathBounds` to include every
Bézier control point before adding their own margins. ThorVG receives straight
paths with at least three vertices in one `Shape.appendPath` call. Paths of the
same length and closure can share the command sequence. Each call passes the
current coordinates. Curves still use `cubicTo`.

### Incremental cutscene updates

The title, opening and parked orbit ending opt into incremental ThorVG updates.
The paint pool keeps each Scene and compares path coordinates, paint, text,
Lottie properties, filters, clipping, and masks with its last applied values.
Only changed properties cross into ThorVG. Coordinate snapshots store numbers
directly, including copies of nested coordinates, so in-place edits and backwards
seeks are detected without serializing path numbers.

Leaving these cutscenes clears the comparison cache. Ordinary gameplay and the
Canvas2D fallback keep their existing update paths. Removing a clip or mask still
replaces its Scene because ThorVG cannot detach them. Commands are still built
each frame, and camera-dependent projected geometry still updates when it moves;
this does not cache an entire cutscene as a bitmap.

## 효과, 피드백, 다국어

`createEffects()`는 copier flash, 물, 입자, glare 같은 시각 상태를 관리합니다. 효과는 코어 상태 관찰, `GameEvent`, 프레임 시간 진행으로 갱신되며 물 효과도 자체 결정적 RNG를 사용합니다. 효과의 물 위치를 충돌이나 집중력 판정에 사용하지 않습니다.

`createFeedback()`은 cue 이벤트를 대사, 상태 알림, 종료 panel로 바꿉니다. 메시지 key를 저장하고 snapshot을 만들 때 현재 locale로 번역합니다. `createHud()`는 game, feedback, effect snapshot을 DOM에 반영합니다.

정적 DOM 문구는 `main.ts`의 `applyLocale()`이 `[data-i18n]`과 `[data-i18n-aria]`에 적용합니다. 새 문구는 `src/i18n.ts`에 영어와 한국어를 함께 추가합니다.

## 배경음악

`src/presentation/music.ts`의 `musicTrack`이 화면 상태로 곡을 고릅니다. 시작 화면은 `start`, 오프닝(프롤로그) 컷신 동안에는 `null`을 돌려주어 음악 없이 연출만 보여 줍니다. 1·2 스테이지는 `stage1-2`, 3은 `stage3`, 4는 `stage4`, 5는 `stage5`, 궤도 문에 도착한 엔딩과 에필로그는 `ending`, 크레딧이 시작되면 `credits`(`stage1-2.m4a`를 별도 voice로 처음부터 다시 재생)이며, 크레딧이 끝나는 순간 소리가 사라지도록 그보다 페이드 시간(1.2초)만큼 먼저 `null`로 바뀝니다. 타이틀로 돌아오면 `start`가 다시 재생됩니다. `src/ui/music.ts`는 곡을 반복 재생하고 1.2초 동안 크로스페이드하며, 일시정지 중에는 볼륨을 낮춥니다. 곡이 `null`이면 재생 중인 곡을 모두 페이드 아웃하고, 컷신이 끝나거나 건너뛰면 그 화면의 곡이 다시 페이드 인됩니다. 스플래시(`src/ui/splash.ts`)가 보이는 동안에는 어떤 곡도 요청하지 않습니다. 로고가 끝나면 바로 타이틀로 넘어가며 `main.ts`가 `music.play('start')`를 호출합니다. 브라우저는 사용자 입력 전의 소리 재생을 막으므로, 입력이 한 번도 없었다면 곡은 막힌 채 볼륨 0으로 기다리다가 첫 클릭·탭·키 입력에서 설정 음량(전체 × 배경음)까지 페이드 인됩니다(막힌 동안 `advance()`가 볼륨을 미리 올리지 않음). 로고 도중 클릭·탭·키로 건너뛰면 그 입력 이벤트 안에서 `sfx.unlock()`으로 효과음 `AudioContext`를 깨우고 `start` 곡을 재생하므로 타이틀이 나타나는 순간 음악이 들립니다. 건너뛰기 입력은 `window`에서 받으므로 화면 어디를 눌러도, 포커스가 다른 곳에 있어도 동작하며, 스플래시 동안에는 루트의 `splashing` 클래스로 모바일 가로 조작 버튼을 숨깁니다. `?stage=N`으로 바로 들어가면 스플래시가 없으므로 첫 입력 뒤에 소리가 납니다. 음원은 모든 브라우저에서 재생되는 AAC `assets/bgm/*.m4a`(80 kbps)입니다.

## 모션 확인

`src/preview-scenes.ts`의 등록 항목은 id, label, 지연 생성 함수 `create()`를 제공합니다. `preview/registration.ts`는 선택한 장면을 처음 한 번 만들고 캐시합니다. 생성된 각 `PreviewScene`은 시간에 따른 `{ state, effects }`를 반환합니다. 실제 코어를 기록하는 장면은 화면 한 프레임마다 120 Hz 틱 두 번을 실행해 60 Hz frame을 만듭니다. 직접 만든 장면도 같은 시간에 항상 같은 snapshot을 반환해야 합니다.

모션을 추가하거나 바꾸면 preview registry에 장면을 등록하고 `/preview.html`에서 재생, 역방향 seek, 주요 marker를 확인합니다. `motion`과 `t` query parameter로 같은 장면과 시간을 공유할 수 있습니다.

## 현재 장면 폴더와 백엔드

`render/scene`은 `office`, `building`, `rooftop`, `sky`, `orbit`, `opening`, `player`, `personal-box`, `effects`, `shared`로 나뉩니다. 스테이지의 `index.ts`는 실제 장면 구현을 포함합니다. 사무실은 `office/world.ts`, 구름 장면은 `sky/clouds.ts`에서 시작합니다.

`render/thorvg.ts`는 WASM과 글꼴을 로드합니다. 자동 선택은 하드웨어 WebGL2를 사용하고 알려진 소프트웨어 GL 구현을 제외합니다. `?renderer=gl` 또는 `?renderer=sw`로 ThorVG 백엔드를 지정할 수 있습니다. ThorVG 소프트웨어 렌더링과 Canvas2D 대체 경로는 서로 다릅니다.

유지되는 도형의 geometry 식별자와 scene transform을 이용해 도형을 재사용합니다. clip이나 mask를 안전하게 해제할 수 없는 경우 scene을 교체합니다. 화면 밖 도형 제거와 effect budget은 layer 처리 범위를 제한합니다. 성능 정보와 layer 제어는 `render/perf.ts`, `ui/perf-overlay.ts`에서 확인합니다.
