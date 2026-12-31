# 東京屋頂逃亡：給 Claude Code 的說明

- 這是與 PROJECT: ESCAPE 分開的專案。那邊的 Unity 規範不適用於這裡。
- `main` 會自動發布成網頁。改動開分支和 PR，由專案擁有者合併。
- 路線只改 `tools/map/course.mjs`，再重建 `src/course.json` 與 Blender 模型。不要手改 JSON 或 GLB。
- 改到移動、碰撞或路線，一定要跑 `npm test`；改到畫面，用 `tools/check/shots.mjs` 截圖看過再交。
- 店名與招牌必須虛構，不使用真實品牌的名稱、商標或配色組合。
- PLATEAU 的出處標示要留在選單與 `ATTRIBUTION.md`。
- `src/player.js` 不能依賴畫面程式，測試要能在 Node 直接執行。
- 立面只改 `tools/map/walls.mjs`（規則）或 `tools/blender/walls.py`（模組）。重裁地圖或改路線後要重跑 `walls.mjs`。
- 設備只改 `tools/map/props.mjs`（擺放）或 `tools/blender/equipment.py`（模型）；重跑順序是 course → roofs → walls → props → light。
- 實機基準：iPhone、低畫質、v0.3.0 平均 39 FPS，v0.4.0 平均 44.5 FPS，瓶頸在顯示卡。加東西前先看 `docs/pr3/README.md` 的成本。
- 跑步動作刻意誇張（手腳同時張到最開），不要改回照真人比例。
- 地面必須連續無洞：重裁地圖或重跑 `road.mjs` 後要跑 `ground.mjs`，`tests/ground.test.js` 會檢查。
- 操控的規則在 `src/control.js` 與 `src/player.js`，邊緣判斷在 `src/edge.js`，改了要跑 `tests/control.test.js` 與 `tests/edge.test.js`（用模擬手指操作，不是自動路線）。
- 步伐只改 `src/view/gait.js`，動作在 `src/view/character.js`。玩家的每個狀態都要有同名動作。改完跑 `node tools/check/moves.mjs`，看側拍圖和腳底滑動數字。
- 角色只改 `tools/blender/runner.py`（造型）與 `runner_bake.py`（烘焙，約 16 分鐘），之後跑 `node tools/textures/runner.mjs` 和 `node tools/pack.mjs runner`。骨架不能動，`tests/assets.test.js` 會檢查。
- 牆上與屋頂的管線在 `tools/map/trims.mjs`，只顯示、不碰撞；順序排在 props 之後。商店室內在 `src/view/inside.js`。
- 手機畫質的外牆著色器由 `src/view/walls.js` 的 `lean` 減少貼圖讀取；改外牆材質後，兩種畫質都要截圖。
