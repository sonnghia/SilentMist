# Silent Mist — Module Contracts & Architecture

All code is ES Modules (`"type": "module"` in `package.json`, native ESM in browser with importmap `"three": "/vendor/three/three.module.js"`).
All user-facing text MUST be 100% Vietnamese.

## Shared Constants
`public/engine/constants.js` — imported by both `server/` and `public/` modules.

---

## 1. Generator & Puzzles (`public/generator/`, `public/puzzles/`) — Owner: `generator`

### `public/generator/seededRandom.js`
- `export class SeededRandom { constructor(seed); next(); range(min, max); int(min, max); pick(arr); shuffle(arr); }`

### `public/puzzles/storyData.js`
- `export function getNotesForLevel(level)` -> array of `{ id, title, body, author }` (rich Vietnamese horror lore; Chapter 1 levels 1-10 tell the story of Minh, Linh, Khoa, An searching for missing friend Nam in Trường Trung Học Bỏ Hoang Sương Mù; chapters 2-5 have thematic notes).
- `export function getChapterIntro(level)` -> `{ title, subtitle, objectiveSummary }`.

### `public/puzzles/puzzleGenerator.js`
- `export function generatePuzzlesForMap(rng, levelConfig, rooms)` -> `{ puzzles, collectibles, clues }`:
  - `puzzles`: array of 3–4 puzzle objects (mixing `fuse`, `keypad`, `symbols`, `keycard`), chained or multi-stage so solving all unlocks the exit door:
    - Each puzzle: `{ id, type, title, hint, roomId, position: {x,y,z}, wallNormal: {x,z}, solved: false, data: {...} }`
    - `fuse`: `data: { requiredCount: 2|3, installedCount: 0, itemIds: [...] }`
    - `keypad`: `data: { code: "4827", digitsFound: [] }` (4 clue plaques/papers in other rooms showing e.g. `Số #1: 4`)
    - `symbols`: `data: { sequence: ['eye','moon','cross'], currentProgress: [], switches: [{ id, symbolId, position, wallNormal, pressed: false }] }` + hidden wall clues only visible when flashlight illuminates them (`clues` array with `{ id, type: 'uv_symbol', position, wallNormal, text, symbolOrder }`)
    - `keycard`: `data: { keycardItemId, keycardName: 'Thẻ Từ Hiệu Trưởng' }`
  - `collectibles`: array of `{ id, kind: 'coin'|'fuse'|'keycard'|'note', label, position: {x,y,z}, roomId, puzzleId?, noteData?, picked: false }`
  - `clues`: array of `{ id, kind: 'keypad_digit'|'uv_symbol', puzzleId, position: {x,y,z}, wallNormal: {x,z}, text, shortLabel, requiresFlashlight: boolean, digitIndex?, digitValue?, symbolOrder? }`

### `public/generator/mapGenerator.js` (PURE JS — NO THREE.JS IMPORT so Node.js server imports it directly!)
- `export function generateLevelMap(level)` -> `mapData`:
  - `level`, `config` (from `getLevelConfig(level)`)
  - `gridCols`, `gridRows`, `tileSize` (4.0), `wallHeight` (3.6)
  - `grid`: 2D array `[row][col]` where `0 = void/wall`, `1 = corridor`, `2 = room`
  - `rooms`: array of `{ id, name, type, col, row, w, h, center: {x,z}, isSpawn, isExit }`
  - `spawnPoints`: array of 4 `{ x, y, z, yaw }` in the spawn room
  - `monsterSpawn`: `{ x, y, z }` far from player spawn
  - `exitDoor`: `{ id: 'exit-door', position: {x,y,z}, yaw, unlocked: false, label }`
  - `walls`: array of AABB colliders `{ minX, maxX, minZ, maxZ, isDoorWall?: false }`
  - `doors`: array of `{ id, position: {x,y,z}, yaw, axis: 'x'|'z', width: 1.4, open: false, locked: false, roomName }`
  - `lockers`: array of `{ id, position: {x,y,z}, yaw, lookDir: {x,z}, occupantId: null }`
  - `lights`: array of `{ id, position: {x,y,z}, flicker: boolean, isHallway: boolean }`
  - `props`: array of decorative props `{ kind: 'desk'|'blackboard'|'shelf'|'bench'|'cabinet'|'debris', position: {x,y,z}, yaw, collider?: {minX,maxX,minZ,maxZ} }`
  - `waypoints`: array of `{ id, x, z, neighbors: [idx,...] }` for smooth server-side monster pathfinding across corridors & rooms
  - `puzzles`, `collectibles`, `clues` (from `generatePuzzlesForMap`)
- `export function resolveCircleWallCollision(x, z, radius, colliders)` -> `{ x, z, collided }` (smooth sliding collision, never tunnels or snags on corners).

### `public/generator/textures.js` (Browser only)
- Procedural canvas PBR-style textures (`THREE.CanvasTexture`) for school walls, tiled floor, stained ceiling, rusted metal lockers, wooden doors, blackboards, UV hidden symbols, keypad plaques.

### `public/generator/mapBuilder3D.js` (Browser only)
- `export function buildMap3D(scene, mapData)` -> `worldView`:
  - Builds floors, ceilings, textured walls, props, flickering ceiling lights (all OFF if `mapData.config.isBlackout`), interactive doors (animated pivot), interactive metal lockers (animated door + inside peek slots), puzzle stations (fuse box, keypad panel, symbol switches, keycard reader, UV hidden symbol decals whose opacity smoothly increases when flashlight cone hits them!), collectible meshes (spinning glowing Survival Coins, fuses, keycards, story notes), exit door with glowing status indicator (red locked -> green unlocked).
  - Returns `worldView`:
    - `group`: `THREE.Group`
    - `interactables`: array of `{ id, kind, label, position, radius, data }`
    - `update(dt, worldState, flashlightInfo)` (animates doors, coins, lights, UV symbol visibility when flashlight shines on them, puzzle indicator LEDs, exit status)
    - `setDoorOpen(doorId, isOpen)`
    - `setItemPicked(itemId)`
    - `updatePuzzleVisual(puzzle)`
    - `setExitUnlocked(unlocked)`
    - `dispose()`

---

## 2. 3D Character & Monster Models (`public/models/`) — Owner: `models`

### `public/models/playerModel.js`
- `export function createPlayerAvatar(characterId, playerName)` -> `{ group, setPose(state, dt), setFlashlightOn(on, batteryRatio), getFlashlightWorldPos(out), dispose() }`
  - `state`: `{ anim: 'idle'|'walk'|'run'|'downed'|'hiding', pitch: number, speed: number, flashlightOn: boolean, batteryRatio: number }`
  - Distinct detailed 3D meshes for `minh` (olive bomber + dark jeans + reflective backpack straps), `linh` (burgundy hoodie + baseball cap + headphones around neck), `khoa` (mustard windbreaker + glasses + crossbody bag), `an` (navy knit sweater + black vest + glowing green glowstick at hip).
  - Articulated joints (left/right shoulders, elbows, hips, knees, head). Right arm aims flashlight with pitch; includes `SpotLight` + translucent volumetric light cone mesh!
  - Downed animation: sits slumped on floor holding knee/chest with pulsing red SOS beacon ring overhead.
  - Floating subtle Vietnamese name tag sprite above head.

### `public/models/firstPersonRig.js`
- `export function createFirstPersonRig(camera, characterId)` -> `{ group, spotLight, beamMesh, update(dt, opts), setCharacter(characterId), dispose() }`
  - Attached to `camera`: right forearm/sleeve (colored to match chosen character!), hand, detailed flashlight cylinder with glowing lens, real `THREE.SpotLight` casting soft shadows (`castShadow = true`), subtle volumetric cone, smooth headbob & mouse-sway, low-battery (<25%) flicker, and intense glare pulse when stunning monster.

### `public/models/monsterModel.js`
- `export function createMonsterModel(chapter = 1)` -> `{ group, headMesh, eyeWorldPos(out), update(dt, monsterState), dispose() }`
  - Height **2.6m**, pitch-black gaunt silhouette, extra-long arms extending past the knees with elongated fingers, flat featureless head with **two dimly glowing white eyes** + subtle eerie aura.
  - `monsterState`: `{ state: 'patrol'|'chase'|'stunned'|'retreat'|'jumpscare', speed: number, stunProgress: number (0..1) }`
  - Smooth procedural animations: stalking sway, aggressive hunched sprint when chasing, **both arms raised covering face & trembling** when stunned (`stunned`/`retreat`), and terrifying lunging pose for Jumpscare.

---

## 3. Audio, Shop & Save System (`public/audio/`, `public/shop/`) — Owner: `audio`

### `public/audio/audioEngine.js`
- `export class HorrorAudioEngine`
  - `init()` (call on first user gesture to unlock AudioContext)
  - `updateListener(pos, forward, up)`
  - `setAmbientState({ active, isBlackout, isChase, monsterDist, exhausted })`
  - `playFootstep(pos, isRun, isLocal)` (3D PannerNode when remote, subtle stereo when local)
  - `playMonsterFootstep(pos)` (heavy 3D spatial thud)
  - `playMonsterGrowl(pos, intensity)` (3D spatial eerie rasp/whisper)
  - `playMonsterStun(pos)` (piercing recoil screech)
  - `playDoorSound(pos, opening)` (3D creak + latch click)
  - `playLockerSound(pos, entering)` (metallic clank)
  - `playPickupSound(kind)` (coin chime / paper rustle / item click)
  - `playPingSound(pos)` (soft clear 3D sonar chime)
  - `playPuzzleSound(success)` (electrical hum / keypad beep / unlock chime / error buzz)
  - `playItemUseSound(itemId)` (battery reload click / energy drink hiss)
  - `playReviveTick()` / `playReviveComplete()`
  - `playJumpscare()` (loud multi-layered terrifying shriek + bass slam)
  - `setMuted(muted)` / `stopAll()`

### `public/shop/saveSystem.js`
- `export function loadLocalProgress()` -> `{ maxUnlockedLevel, coins, flashlightLevel, staminaLevel, batteries, energyDrinks, playerName, characterId }`
- `export function saveLocalProgress(data)`
- `export function encodeSaveCode(progress)` -> string like `SM-XXXX-XXXX` (encodes maxUnlockedLevel, coins, flashlightLevel, staminaLevel + checksum)
- `export function decodeSaveCode(code)` -> `{ valid, data?, error? }` (Vietnamese error message if invalid)

### `public/shop/shopUI.js`
- `export class ShopUI`
  - Mounts inside `#shop-overlay` (or creates its DOM inside container).
  - `show({ levelCompleted, nextLevel, isCampaignComplete, playerState, roomState, isHost, onBuy, onReady, onNextLevel })`
  - `update(playerState, roomState)`
  - `hide()`
  - 100% Vietnamese UI displaying: Xu Sinh Tồn, Pin dự phòng (Phím 1), Nước tăng lực (Phím 2), Nâng cấp Đèn pin (Cấp 1-5), Nâng cấp Thể lực (Cấp 1-5), Save Code mới nhất (với nút Sao chép), trạng thái sẵn sàng của cả nhóm, nút "Tiếp tục sang Màn X" cho chủ phòng.

---

## 4. Authoritative Multiplayer Server (`server/`) — Owner: `server-dev`

### `server/index.js`
- Express HTTP server (default port `process.env.PORT || 3000`) + Socket.io.
- Serves `public/` at `/`, and `node_modules/three/build/` at `/vendor/three/`.
- Health endpoint `GET /api/health` returning `{ ok: true, game: 'Silent Mist' }`.

### `server/roomManager.js`, `server/gameSession.js`, `server/monsterAI.js`
- Manages rooms by 4-char uppercase alphanumeric code (`A-Z`, `2-9`, no ambiguous `0/O/1/I`).
- Supports 1–4 players, character selection (unique preferred, graceful fallback), host transfer if host disconnects.
- Save Code support: host can set `startLevel` up to unlocked level (or via Save Code).
- Imports `generateLevelMap` and `resolveCircleWallCollision` from `../public/generator/mapGenerator.js` and constants from `../public/engine/constants.js`!
- Server tick (20 Hz):
  - Broadcasts `players:snapshot` & `monster:snapshot`.
  - Runs `MonsterAI`: waypoint patrol across corridors/rooms, sight & noise investigation (running/exhausted breathing/doors/flashlight), **flashlight-on-face accumulator (1.5s -> stunned -> retreat)**, captures players not hiding in lockers -> marks `downed` (or `dead` on 3rd down), triggers `player:downed` (jumpscare event for that player!).
  - Handles `player:reviveProgress`: validates proximity to downed teammate, accumulates 3.0s -> revives player (increments `revivesUsed`, max 2).
  - Checks if all players are `downed` or `dead` -> emits `game:over`.
  - Handles door toggles, locker enter/exit, coin/fuse/keycard/note pickups, all 4 puzzle types (`fuse`, `keypad`, `symbols`, `keycard`) -> when all puzzles solved, unlocks exit door!
  - When all alive players reach the unlocked exit door -> awards `clearRewardCoins`, unlocks `level + 1`, emits `game:levelComplete` & opens Intermission Shop!
  - Handles `shop:buy`, `shop:ready`, `game:nextLevel`, `game:retryLevel`, `chat:send`, `ping:send`.

---

## 5. Client Engine & UI (`public/index.html`, `public/style.css`, `public/ui/`, `public/engine/`) — Owner: `client-ui`

- `public/index.html`: `<title>Silent Mist</title>`, importmap for `three`, loads `/socket.io/socket.io.js` and `<script type="module" src="/engine/main.js"></script>`.
- `public/style.css`: Atmospheric dark horror styling, fog animations, readable crisp Vietnamese typography, responsive HUD, modals, lobby, jumpscare blood-flash overlay.
- `public/ui/titleScreen.js`: Animated slow-drifting mist canvas + ghostly `"SILENT MIST"` title + `"Vào Sảnh Chờ"` button + mute toggle.
- `public/ui/lobbyUI.js`: Create room (4-char code) / Join by code, character cards (Minh, Linh, Khoa, An), Solo/Co-op room view, Save Code display + copy + input to load progress, level selector (1..50 unlocked), Vietnamese controls guide, Start button.
- `public/ui/hudUI.js`: Stamina bar, Battery bar (warns when <25%), Coins counter, Hotbar (`[1] Pin`, `[2] Tăng lực`), Objective checklist (3–4 puzzles + exit), Teammate status cards (character, status, revives left `2/2`), Interaction prompt (`[E] ...`), Revive circular progress bar, Locker peek overlay (dark slatted vignette when hiding in locker), Jumpscare overlay (red flash + vignette), Pause/Controls overlay, Game Over screen with `"Chơi lại màn này"`, Chapter/Level intro banner, Monster stun progress bar when beaming flashlight at monster's face.
- `public/ui/puzzleModals.js`: Interactive Vietnamese Keypad modal (4-digit entry), Story Note reader modal, Journal modal (`Tab`/`J`) showing collected notes & discovered keypad digits / hints.
- `public/ui/chatAndPing.js`: In-game chat box (`Enter` to type/send) + 3D Ping markers (raycasted glowing pillar + screen-space distance indicator on `G`).
- `public/engine/networkClient.js`: Clean Socket.io wrapper with typed callbacks.
- `public/engine/playerController.js`: Pointer Lock FPS controls (`WASD`, `Shift`, `F`, `E` tap & hold, `G`, `1`, `2`), smooth sliding wall collision via `resolveCircleWallCollision`, stamina/exhaustion breathing, locker hiding camera, flashlight battery drain & flicker, raycasting for interactables and monster face shining!
- `public/engine/gameEngine.js`: Three.js Renderer (`PCFSoftShadowMap`, `ACESFilmicToneMapping`), `THREE.FogExp2`, `buildMap3D`, remote `playerModel` sync, `firstPersonRig`, `monsterModel`, Jumpscare camera lock + shake, 3D Ping meshes, AudioEngine updates.
- `public/engine/main.js`: Top-level state machine (`title` -> `lobby` -> `playing` -> `shop` / `gameover`) wiring everything together cleanly.


---

## 6. Chapter 2 & Chapter 3 Expansion Contract (Levels 11–30)

**RULE:** Keep ALL Chapter 1 (levels 1–10), 4 player models, Co-op, Shop, Save Code, and core 3D engine intact and unchanged in behavior for levels 1–10!

### New Puzzle Types (used in Chapter 2+, while Chapter 1 keeps its 4 original types)
1. **`PUZZLE_TYPES.STEAM_VALVES` (`'steam_valves'`) — Khóa van hơi nước chặn lối đi**
   - `puzzle.data`:
     ```js
     {
       valves: [
         { id: 'valve-1', label: 'Van Hơi #1', roomId, position: {x,y,z}, wallNormal: {x,z}, closed: false },
         // 3 valves in Ch2 (4 in later/climax levels)
       ],
       closedCount: 0,
       requiredCount: 3,
       steamZonePos: { x, y, z }, // optional steam jet position visual
     }
     ```
   - Interaction: Client sends `PUZZLE_ACTION` `{ puzzleId, action: 'turn_valve', valveId }`.
   - Server marks `valve.closed = true`, increments `closedCount`, **emits a loud noise (`steam_valve`, radius 24m)** to `monsterAI` (super dangerous around Kẻ Mù Băng Gạc!), solves puzzle when `closedCount >= requiredCount`.
   - 3D Visual (`mapBuilder3D.js`): Red rusted wheel valve mounted on pipe + animated rising white steam puff meshes while `!valve.closed`; wheel rotates 90°+ and steam stops when closed. Interactable kind: `'steam_valve'`, `data: { puzzleId, valveId }`.

2. **`PUZZLE_TYPES.COLOR_BREAKER` (`'color_breaker'`) — Bật bảng công tắc điện theo sơ đồ màu vẽ trên bảng trắng**
   - `puzzle.data`:
     ```js
     {
       sequence: ['red', 'green', 'yellow', 'blue'], // shuffled 4 BREAKER_COLORS ids
       currentProgress: [], // colorIds toggled correctly so far
       diagramRoomId: '...',
     }
     ```
   - Clue in `clues` array:
     ```js
     {
       id: 'clue-color-...',
       kind: 'color_diagram',
       puzzleId: puzzle.id,
       position: {x,y,z},
       wallNormal: {x,z},
       requiresFlashlight: false,
       sequence: ['red', 'green', 'yellow', 'blue'],
       text: 'Sơ đồ bảng điện (Bảng Trắng): Đỏ → Xanh Lục → Vàng → Xanh Dương',
       shortLabel: 'Sơ đồ màu: Đỏ → Xanh Lục → Vàng → Xanh Dương',
     }
     ```
   - 3D Visual (`mapBuilder3D.js`):
     - Whiteboard mesh (`color_diagram` clue) in another room displaying hand-drawn colored circuit diagram (`1: Đỏ -> 2: Xanh Lục -> ...`) using procedural canvas texture!
     - Wall-mounted Breaker Panel (`puzzle_color_breaker` interactable) with 4 colored toggle levers + status LEDs.
   - Interaction: Pressing `E` on the breaker panel opens a sleek Vietnamese **Color Breaker Modal** in `puzzleModals.js` (4 colored switches matching `BREAKER_COLORS` showing progress & discovered whiteboard diagram). Clicking a color sends `PUZZLE_ACTION` `{ puzzleId, action: 'toggle_color', colorId }`. Server validates next color in `sequence`: right -> appends & solves at 4; wrong -> resets `currentProgress = []` and triggers loud electrical spark noise (`puzzle_noise`, radius 18m)!

### Chapter 2 (Levels 11–20): Tầng Hầm Bệnh Viện Cũ
- **Environment**: Damp moldy hospital brick/tile walls, dim sickly greenish-yellow lighting (`lightColor: 0xb8d982`), thicker fog (`fogDensity: 0.098`), hospital rooms (Phòng Cấp Cứu Ngầm, Phòng Phẫu Thuật Cũ, Nhà Xác Hầm B2, Phòng Nồi Hơi, Phòng Hồ Sơ 1994, Kho Dược Phẩm, Phòng Cách Ly, Trạm Điện Hầm, Sảnh Thang Máy), hospital props (hospital beds/gurneys, metal carts, IV/equipment cabinets, steam pipes, whiteboards), exit `"Thang Máy Thoát Lên Mặt Đất"`.
- **Story Notes (`storyData.js`)**: Brand-new Vietnamese lore notes for levels 11–20 detailing the sealed 1990s underground hospital beneath the school, the mist quarantine, clues about Nam, and warnings about **Kẻ Mù Băng Gạc** (stay quiet, walk slowly or stand still with flashlight off).
- **Monster (`monsterType: 'blind_bandaged'` — "Kẻ Mù Băng Gạc")**:
  - **3D (`monsterModel.js`)**: Hunched posture (~2.05m), tattered stained patient gown, head completely wrapped in yellowed/blood-stained bandages with **NO eyes**, procedural **head-tilting listening animation** (`listening` / `patrol`), twitching reaching hands.
  - **AI (`server/monsterAI.js`)**:
    - **100% blind**: Does NOT use sight/FOV (`detectBestTarget` skips visual detection!) and CANNOT be stunned by shining flashlight in its face (flashlight beam does not accumulate stun on `blind_bandaged`).
    - **Hyper-sensitive to sound**: Hears `run` (26m), `exhausted` (28m), `door` (24m), `steam_valve` (28m), `puzzle_noise` (22m), `walk` only if very close (<4.5m). Standing still with flashlight OFF produces zero noise so players can silently evade it! Still catches by touch if a player walks directly into it (<1.25m).
    - Periodically enters brief listening pose (`listening: true` in snapshot) tilting head toward sounds and emitting `MONSTER_AUDIO_CUE` (`kind: 'blind_listen'`).
- **Màn 20 (`climaxMode: 'hospital_alarm'`)**:
  - Periodic loud hospital alarm siren (`MONSTER_AUDIO_CUE` `kind: 'hospital_alarm'`) + pulsing red emergency strobe lights in 3D (`mapBuilder3D.js`).
  - Alarm continuously agitates Kẻ Mù Băng Gạc, drawing it rapidly across corridors toward alarm pulses/player areas until the team unlocks & activates **Thang Máy Thoát Lên Mặt Đất**.

### Chapter 3 (Levels 21–30): Chung Cư Hoang Sương Mù
- **Environment**: Isolated abandoned apartment / hotel in thick mist (`fogDensity: 0.095`), long corridors, many numbered bedrooms & hotel rooms (Phòng 201, Phòng 202, Phòng 203, Phòng 204, Phòng 301, Sảnh Lễ Tân, Phòng Giặt Là, Phòng Quản Lý, Kho Chăn Ga...), lots of openable wooden room doors, bedroom props (beds, nightstands, wardrobes, reception desks), warm decayed lighting (`lightColor: 0xe8c48e`), exit `"Lối Hầm Ngầm Sang Chương 4"`.
- **Story Notes (`storyData.js`)**: Brand-new Vietnamese lore notes for levels 21–30 about missing tenants lured by familiar voices in the hallway, Nam's footprints heading to the basement exit, and warning that **Kẻ Giả Dạng** never displays a Ping `G` icon.
- **Monster (`monsterType: 'mimic'` — "Kẻ Giả Dạng")**:
  - **3D (`monsterModel.js`)**: Human-sized silhouette (~1.78m) resembling a dark-clad player wearing a dark jacket & pants, **holding NO flashlight**, face completely shrouded in pitch-black shadow, **arms/elbows/wrists subtly twitching and contorting unnaturally when approaching closely or chasing** (`mimicDistortion` 0..1)! No name tag overhead!
  - **AI (`server/monsterAI.js`)**:
    - Actively opens closed room doors while patrolling/stalking (`MONSTER_AUDIO_CUE` `kind: 'mimic_door'`).
    - Periodically emits **fake teammate footsteps** (`MONSTER_AUDIO_CUE` `kind: 'mimic_footstep'`) and **eerie whispered Vietnamese lure voices** (`MONSTER_AUDIO_CUE` `kind: 'mimic_voice'`, e.g., `"Ở đây này..."`, `"Nhanh lên, qua bên này..."`, `"Ê, lại đây xem..."`) from its 3D world position — **WITHOUT ever broadcasting any `ping:broadcast` or Ping `G` marker!**
    - Stalks closer quietly, then bursts into a fast chase with twisted limbs when within ~8m or spotted up close. (Flashlight stun works weakly / briefly only if aimed continuously, or takes 1.8s with shorter retreat so hiding/closing doors/sprinting matters!)
- **Màn 30 (`climaxMode: 'trailing_blackout'`)**:
  - High-speed relentless chase by Kẻ Giả Dạng.
  - **Hallway lights extinguish progressively behind players** (`mapBuilder3D.js` + `gameEngine.js` track lights players pass; once a player moves past a lit corridor fixture in Màn 30, it flickers violently, pops with a spark sound `audio.playLightPop(pos)`, and dies permanently!). Continues until escaping down **Lối Hầm Ngầm Sang Chương 4**.


---

## 7. Chapter 4, Chapter 5 & Campaign Ending Contract (Levels 31–50)

**RULE:** Preserve ALL Chapters 1–3 (levels 1–30), 4 characters, Co-op, Shop, Save Code, and existing puzzles intact!

### New Puzzle Types (used in Chapter 4 & Chapter 5)
1. **`PUZZLE_TYPES.BACKUP_GENERATORS` (`'backup_generators'`) — Kích hoạt chuỗi trạm phát điện dự phòng (Ch4)**
   - `puzzle.data`:
     ```js
     {
       generators: [
         { id: 'gen-1', order: 1, label: 'Trạm Phát Điện #1', roomId, position: {x,y,z}, wallNormal: {x,z}, activated: false },
         // 3 generators (4 on Màn 40) that MUST be activated in sequential order 1 -> 2 -> 3 (-> 4)!
       ],
       activatedCount: 0,
       requiredCount: 3,
     }
     ```
   - Interaction: Client sends `PUZZLE_ACTION` `{ puzzleId, action: 'activate_generator', generatorId }`.
   - Server verifies next generator in sequence (`gen.order === activatedCount + 1`); if out-of-order returns friendly Vietnamese error (`"Cần kích hoạt Trạm Phát Điện #X trước!"`); if right, sets `activated = true`, increments `activatedCount`, triggers loud `generator_start` noise (radius `26m`) to monsters, and solves when `activatedCount >= requiredCount` (powering the hydraulic iron gate!).
   - 3D Visual (`mapBuilder3D.js`): Industrial diesel backup generator unit with numbered glowing sign (`#1`, `#2`, `#3`), red->amber->green indicator beacon, subtle running vibration when activated. Interactable kind `'backup_generator'`, `data: { puzzleId, generatorId, order }`.

2. **`PUZZLE_TYPES.RELIC_ALTAR` (`'relic_altar'`) — Thu thập mảnh cổ vật phát sáng mờ & đặt lên bệ thờ đúng ký hiệu (Ch5)**
   - `collectibles` includes 3–4 items of `kind: 'relic'`, with `symbolId` from `SYMBOL_DEFS` (`eye`, `cross`, `moon`, `triangle`), `relicName` (e.g., `'Mảnh Cổ Vật Con Mắt'`), `puzzleId`, emitting a faint mystical glow in the old house / misty forest!
   - `puzzle.data`:
     ```js
     {
       slots: [
         { symbolId: 'eye', symbolName: 'Con Mắt', glyph: '◉', placed: false, relicItemId: 'relic-...' },
         // 3 slots (4 on Màn 45–50)
       ],
       placedCount: 0,
       requiredCount: 3,
     }
     ```
   - Interaction: Pressing `E` on the stone Altar (`kind: 'puzzle_relic_altar'`) opens a Vietnamese **Relic Altar Modal** (`puzzleModals.js`) showing the altar symbol sockets and the player's collected relics (`inventory.relics`, array of `{ id, symbolId, label }`). Player selects a relic and clicks a matching socket -> sends `PUZZLE_ACTION` `{ puzzleId, action: 'place_relic', slotSymbolId, relicSymbolId }`.
   - Server validates player holds a relic with `relicSymbolId`; if `relicSymbolId === slotSymbolId` and not yet placed -> consumes relic, sets `slot.placed = true`, increments `placedCount`, solves when `placedCount >= requiredCount`! If wrong symbol -> eerie feedback + noise!
   - 3D Visual (`mapBuilder3D.js`): Ancient mossy stone altar (`puzzle_relic_altar`) with glowing carved sigil sockets that light up crimson/gold as relics are placed, plus faintly glowing floating relic shards scattered through house & forest rooms.

### Multi-Monster Snapshot & Rendering (Màn 40 & Màn 50)
- `MONSTER_SNAPSHOT` payload preserves ALL existing single-monster fields of the primary monster AND includes:
  ```js
  {
    ...primarySnap,
    monsters: [primarySnap, ...(secondarySnap ? [secondarySnap] : [])]
  }
  ```
- Each monster snapshot includes: `{ id, monsterType, x, y, z, yaw, state, speed, stunProgress, listening, mimicDistortion, isolatedRage, blinking, blinkAlpha }`.
- `createMonsterModel(chapterOrType)` accepts EITHER a chapter number (`1..5`) OR an explicit `monsterType` string (`'shadow'`, `'blind_bandaged'`, `'mimic'`, `'mine_stalker'`, `'mist_entity'`) so Màn 40 can render both `'mine_stalker'` + `'blind_bandaged'`, and Màn 50 Đêm Tận can render both `'mist_entity'` + `'shadow'`!

### Chapter 4 (Màn 31–40): Hầm Mỏ & Cống Ngầm
- **Environment**: Dark wet stone tunnels & sewer channels, damp rock/brick textures, puddles, mine support timbers, industrial barrels, extremely limited visibility (`fogDensity: 0.118`), echoing 3D water drips (`audioEngine.js` `isMine`), exit `"Lối Lên Mặt Đất (Cổng Sắt Thủy Lực)"`.
- **Monster (`'mine_stalker'` — "Bóng Đêm Hầm Mỏ")**:
  - **3D (`monsterModel.js`)**: Hulking heavy build (~2.35m), tattered dark miner coveralls/harness, mining helmet with **blinking red headlamp** (emissive + red `PointLight`), dragging a long heavy rusted iron bar on the ground with right hand!
  - **AI (`monsterAI.js`)**: Periodically emits scraping iron sound (`MONSTER_AUDIO_CUE` `kind: 'mine_scrape'`). **Extinguishes lights around it**: `mapBuilder3D.js` dims/suppresses ceiling lights within `8.5m` of any `mine_stalker` position! **Lone-wolf frenzy**: if tracking an alive player who is > `11m` away from all other living teammates (or during solo tunnel ambush), sets `isolatedRage: true` and surges speed by `1.42x`!
- **Màn 40 (`hasDualMineBlind`)**: Spawns BOTH `'mine_stalker'` AND `'blind_bandaged'` simultaneously from the start in tight mine/sewer tunnels!

### Chapter 5 (Màn 41–50): Nhà Cổ & Rừng Sương Mù + Màn 50 "Đêm Tận" + Ending
- **Environment**: Multi-room decaying traditional wooden old house blended with misty forest clearings (dead gnarled 3D trees, mossy stone tablets, wooden porch/walls, hanging lanterns, thick swirling fog), exit `"Cánh Cổng Chính Thoát Khỏi Rừng Sương"`.
- **Monster (`'mist_entity'` — "Thực Thể Rừng Sương")**:
  - **3D (`monsterModel.js`)**: Floats **30cm above ground** (`yHover = 0.30 + bob`), long tattered dark hooded cloak, orbiting **black mist particles**, glowing **dark crimson sigil on its chest**, and smoke-dissolve scale/opacity pulse when `blinking`.
  - **AI (`monsterAI.js`)**:
    - **Short-range Blink**: when outside direct player LOS/FOV while stalking/chasing (cooldown ~6–8s), teleports `6–10m` closer along waypoints, emitting `MONSTER_AUDIO_CUE` `kind: 'mist_blink'` at both origin and destination (for smoke puff + eerie whoosh)!
    - **Flashlight Interference**: client (`gameEngine.js` + `firstPersonRig.js`) computes proximity to any `'mist_entity'` (< `11m`) and applies erratic electromagnetic/supernatural flashlight flicker/cutouts!
- **Màn 50 (`isFinalNight`) — "ĐÊM TẬN"**:
  - When `solvedCount >= Math.ceil(totalPuzzles / 2)` (or relic progress + solved puzzles crosses 50%), `gameSession.js` triggers **Đêm Tận** (`this.doomsdayActive = true`):
    - Emits `SOCKET_EVENTS.DOOMSDAY_TRIGGER` `{ active: true, message }` and spawns secondary monster `'shadow'` (**Bóng Đen Hành Lang**) alongside `'mist_entity'` (**Thực Thể Rừng Sương**)!
    - Client smoothly shifts scene fog & background to deep blood-red (`0x220406`), cranks `audioEngine` to `isDoomsday: true` climax chase music, and displays red `"☠️ ĐÊM TẬN ĐÃ BẮT ĐẦU"` alert banner!
- **Campaign Victory Ending (`SOCKET_EVENTS.CAMPAIGN_VICTORY`)**:
  - Completing Màn 50 emits `CAMPAIGN_VICTORY` with `{ totalDurationSec, teamStats, playerStats: [{ id, name, characterId, coinsCollected, puzzlesSolved, revivesGiven, timesDowned, monsterStuns, rank }], finalSaveCodeData }` instead of Shop!
  - Client shows a dedicated full-screen Vietnamese **EndingUI** (`public/ui/endingUI.js`): dramatic story epilogue (saving Nam, dawn breaking over the clearing mist), team achievement scoreboard table with ranks (`S`, `A`, `B`, `C`), final Save Code with Copy button, and `"Về Sảnh Chờ"` / `"Chơi Lại Chiến Dịch"` button!
