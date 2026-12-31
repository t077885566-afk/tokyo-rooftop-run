#!/bin/sh
# usage: sheet.sh <quality> <cols> <shots...>
q=$1; c=$2; shift 2; npx vite build 2>&1 | grep -iE "error" ; rm -f shots/*.png; timeout 590 node tools/check/shots.mjs shots $q 960 540 "$@" 2>&1 | grep -vE "GL Driver" | cut -c1-600
l=""; for a in "$@"; do l="$l shots/$(echo $a | tr ':' '_').png"; done; montage $l -tile ${c}x -geometry 800x450+3+3 shots/a.jpg
