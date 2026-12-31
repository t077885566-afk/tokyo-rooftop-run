# 素材來源與授權

## 地圖
出典：国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/)「3D都市モデル（東京都港区 2025年度）」，以 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 提供。

本作經同作者的 [tokyo-night-racing](https://github.com/t077885566-afk/tokyo-night-racing) 加工後再裁切：座標平移、簡化、量化壓縮。加工成果不代表国土交通省或東京都，也未經其認證，不得作為測量或導航用途。立面圖樣、屋頂設備、街道店面、招牌、電線桿、人行道、標線、人孔蓋與跑酷設施都是合理推估或遊戲設計，並非實際現況。

## 材質（CC0 1.0）
| 檔案 | 來源 |
|---|---|
| concrete | Poly Haven [white_plaster_02](https://polyhaven.com/a/white_plaster_02) |
| brick | Poly Haven [large_red_bricks](https://polyhaven.com/a/large_red_bricks) |
| darkwood | Poly Haven [dark_wooden_planks](https://polyhaven.com/a/dark_wooden_planks) |
| tile | Poly Haven [interior_tiles](https://polyhaven.com/a/interior_tiles) |
| clay | Poly Haven [clay_plaster](https://polyhaven.com/a/clay_plaster) |
| panel | Poly Haven [concrete_slab_wall](https://polyhaven.com/a/concrete_slab_wall) |
| wood | Poly Haven [brown_planks_04](https://polyhaven.com/a/brown_planks_04) |
| metal | ambientCG Metal009 |
| fabric | ambientCG Fabric026 |

柏油、道路磨損與路面文字由 `tools/textures/` 的腳本產生，為本專案原創。

透過 npm 套件 `fitout-assets` 與 `aframe-enviropacks` 取得，再縮小並轉為 WebP。

## 原創
店名、品牌、公車站名與招牌皆為虛構。角色、店面、跑酷設施與屋頂擺設由 `tools/blender/` 的腳本以 Blender 產生。商店貨架上的商品圖樣由 `tools/signs/goods.mjs` 繪製，品名與包裝皆為虛構。角色的顏色、法線與粗糙度貼圖由 `tools/blender/runner.py` 烘焙。招牌、商品與路面文字以 Noto Sans／Serif CJK JP（SIL OFL 1.1）繪製成圖片。

## 程式庫
Three.js、three-mesh-bvh、meshoptimizer（MIT）。
