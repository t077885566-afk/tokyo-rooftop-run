# 東京屋頂逃亡 Tokyo Rooftop Run

在實景東京的屋頂上跑酷的網頁遊戲。從居酒屋街起跑，翻上屋頂，爬到 40 公尺高的頂樓，再搭滑索回到街上。

![居酒屋街](docs/images/street.webp)

| 攀岩牆 | 外牆鋼管 | 滑索 |
|---|---|---|
| ![](docs/images/wall.webp) | ![](docs/images/pipe.webp) | ![](docs/images/wire.webp) |

## 操作

| | 電腦 | 手機 |
|---|---|---|
| 移動 | W A S D，按住 Z 慢走 | 左側搖桿，輕推走、推到底跑 |
| 視角 | 滑鼠 | 右側滑動 |
| 衝刺 | Shift | 點「衝刺」鎖定，放開搖桿停止 |
| 跳、放手 | 空白鍵 | 跳 |
| 滑鏟 | C | 滑鏟 |
| 回檢查點／暫停 | R／P | 右上角暫停 |

碰到爬梯、鋼管、岩點會自動抓住，往前推就會爬。

## 路線

街道 → 排水管 → 跳板 → 抓牆 → 過巷鋼管 → 鋼樑 → 爬梯 → 風管滑鏟 → 攀岩牆 → 外牆鋼管 → 護籠爬梯 → 高空鋼樑 → 第二面攀岩牆 → 滑索

全部的位置寫在 `tools/map/course.mjs`。Blender 模型和遊戲碰撞讀同一份 `src/course.json`，改一處兩邊都會跟著變。

## 開發

```sh
npm ci
npm run dev      # 本機試玩
npm test         # 自動測試員跑完整條路線
npm run build    # 輸出到 dist/
```

重建素材（平常不需要）：

```sh
node tools/map/extract.mjs <tokyo-night-racing>/public/assets/c1 public/assets   # 裁切地圖
node tools/map/course.mjs && node tools/map/roofs.mjs                            # 路線與屋頂擺設
node tools/map/road.mjs                                                          # 路緣、側溝、標線與道路範圍圖
node tools/map/walls.mjs                                                         # 路線旁建築的立面（要在 extract 之後跑）
node tools/map/props.mjs                                                         # 設備與記號（要在 walls 之後跑）
node tools/map/light.mjs                                                         # 烘焙燈光（最後跑）
node tools/map/ground.mjs                                                        # 補滿地面與外圍（在 road 之後、light 之前跑）
node tools/signs/build.mjs                                                       # 招牌圖集
pip install bpy==5.1.2 numpy scipy scikit-image
python tools/textures/asphalt.py && python tools/textures/marks.py               # 柏油與路面文字
for f in course street road runner walls equipment; do python tools/blender/$f.py; done         # Blender 模型
node tools/pack.mjs                                                              # 壓縮
```

## 畫面

| 項目 | 做法 |
|---|---|
| PBR | 金屬度／粗糙度流程，混凝土、磚、木、金屬用 CC0 掃描材質 |
| 燈光 | 191 盞燈預先烘焙成立體光照格，含遮擋與反彈 |
| IBL | 在每個檢查點即時拍下周圍街景當環境光 |
| AO | 半解析度螢幕空間遮蔽，跨影格累積 |
| SSR | 只在濕的地面、屋頂和玻璃上計算（中、高畫質） |
| TAA | 子像素抖動、深度重投影、鄰域裁切 |
| 體積霧 | 高度霧，加上最近 12 盞燈的散射光暈（解析近似，沒有陰影光束） |
| 色調映射 | ACES 近似、泛光、暗部冷色調 |

解析度會依影格時間自動升降。選單可以手動選高、中、低。

選單的「效能測試」會自動跑一圈並列出 FPS、影格時間與記憶體估計。升級進度見 [docs/VISUAL_UPGRADE.md](docs/VISUAL_UPGRADE.md)。

## 目前的限制

- 只有一條單人計時路線，還沒有追兵、多人連線或大樓崩塌。
- 遠景大樓的窗戶是程式產生的圖樣，靠近看不是實際立面。
- 角色臉部細節少，動作為程式計算，沒有動作捕捉。

素材來源與授權見 [ATTRIBUTION.md](ATTRIBUTION.md)。
