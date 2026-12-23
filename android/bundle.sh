#!/usr/bin/env bash
# Copies the web app (as it was at a given commit) into the APK, with the list of files and their git ids that the updater compares with GitHub.
# Usage, from the repo root: android/bundle.sh [commit]
set -euo pipefail
REF=$(git rev-parse "${1:-HEAD}^{commit}"); OUT=android/app/src/main/assets
rm -rf "$OUT"; mkdir -p "$OUT/site"
git archive "$REF" index.html img mp3 videos | tar -x -C "$OUT/site"
git ls-tree -r "$REF" index.html img mp3 videos | python3 -c '
import sys,json
files={}
for line in sys.stdin:
    meta,path=line.rstrip("\n").split("\t",1); files[path]=meta.split()[2]
print(json.dumps({"commit":sys.argv[1],"files":files},indent=0))' "$REF" > "$OUT/site.json"
du -sh "$OUT/site"
