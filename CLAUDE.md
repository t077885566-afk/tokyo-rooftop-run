# 東京屋頂逃亡：給 Claude Code 的說明

- 這是與 PROJECT: ESCAPE 分開的專案。那邊的 Unity 規範不適用於這裡。
- `main` 會自動發布成網頁。改動開分支和 PR，由專案擁有者合併。
- 路線只改 `tools/map/course.mjs`，再重建 `src/course.json` 與 Blender 模型。不要手改 JSON 或 GLB。
- 改到移動、碰撞或路線，一定要跑 `npm test`；改到畫面，用 `tools/check/shots.mjs` 截圖看過再交。
- 店名與招牌必須虛構，不使用真實品牌的名稱、商標或配色組合。
- PLATEAU 的出處標示要留在選單與 `ATTRIBUTION.md`。
- `src/player.js` 不能依賴畫面程式，測試要能在 Node 直接執行。
- 立面只改 `tools/map/walls.mjs`（規則）或 `tools/blender/walls.py`（模組）。重裁地圖或改路線後要重跑 `walls.mjs`。
