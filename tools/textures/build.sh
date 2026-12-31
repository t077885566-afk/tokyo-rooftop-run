#!/bin/sh
# Collects the CC0 scans (Poly Haven, ambientCG) named in ATTRIBUTION.md. $1: fitout-assets unpacked webp, $2: aframe-enviropacks/package/asset
O=public/assets/tex; mkdir -p $O
f(){ for i in 0 1 2; do s=$(echo "col nor orm" | cut -d' ' -f$((i+1))); convert "$1/$2_$i.webp" -resize $4x$4 -quality 86 $O/$3_$s.webp; done; }
f $1 wall.plaster-white concrete 1024; f $1 wall.concrete panel 512; f $1 wall.brick-red brick 512; f $1 floor.walnut darkwood 512; f $1 floor.tile tile 512; f $1 wall.plaster-clay clay 512
g(){ convert "$1" -resize 512x512 -quality 84 $O/$2; }
g $2/Metal009_2K-JPG/Metal009_2K_Color.jpg metal_col.webp; g $2/Metal009_2K-JPG/Metal009_2K_Normal.jpg metal_nor.webp
g $2/Metal035_2K-JPG/Metal035_2K_Color.jpg rust_col.webp; g $2/Metal035_2K-JPG/Metal035_2K_Normal.jpg rust_nor.webp
g $2/Fabric026_2K-JPG/Fabric026_2K_Normal.jpg fabric_nor.webp; g $2/brown_planks_04_2k_jpg/brown_planks_04_diff_2k.jpg wood_col.webp; g $2/brown_planks_04_2k_jpg/brown_planks_04_nor_2k.jpg wood_nor.webp
for m in metal:$2/Metal009_2K-JPG/Metal009_2K_Roughness.jpg rust:$2/Metal035_2K-JPG/Metal035_2K_Roughness.jpg wood:$2/brown_planks_04_2k_jpg/brown_planks_04_rough_2k.jpg; do convert -size 512x512 xc:white \( ${m#*:} -resize 512x512! -colorspace Gray \) xc:black -set colorspace sRGB -combine -quality 86 $O/${m%%:*}_orm.webp; done
