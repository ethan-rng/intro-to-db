#!/usr/bin/env bash
# Downloads the case from CASE_URL and decides whether CASE_FILE needs updating.
#   ./case-sync.sh <url> <committed-file> <download-path>
# Prints "changed" or "unchanged" on the last line; exits non-zero on errors.
# Used by .github/workflows/case-sync.yml.
set -euo pipefail
url="$1" committed="$2" out="$3"

# Turn share links into direct PDF downloads.
#   Google Docs:  docs.google.com/document/d/<id>/edit...  -> /export?format=pdf
#   Google Slides / Sheets work the same way.
#   Google Drive: drive.google.com/file/d/<id>/view...     -> uc?export=download
if [[ "$url" =~ ^https://docs\.google\.com/(document|presentation|spreadsheets)/d/([A-Za-z0-9_-]+) ]]; then
  url="https://docs.google.com/${BASH_REMATCH[1]}/d/${BASH_REMATCH[2]}/export?format=pdf"
elif [[ "$url" =~ ^https://drive\.google\.com/file/d/([A-Za-z0-9_-]+) ]]; then
  url="https://drive.google.com/uc?export=download&id=${BASH_REMATCH[1]}"
elif [[ "$url" =~ ^https://drive\.google\.com/open\?id=([A-Za-z0-9_-]+) ]]; then
  url="https://drive.google.com/uc?export=download&id=${BASH_REMATCH[1]}"
fi
echo "Downloading $url"

curl -fsSL --retry 3 --max-filesize 52428800 -o "$out" "$url"
if [ "$(head -c 5 "$out")" != "%PDF-" ]; then
  echo "::error::The link didn't return a PDF. For Google Docs/Drive, share it as 'Anyone with the link: Viewer'."
  exit 1
fi
echo "Downloaded $(wc -c < "$out") bytes, $(pdfinfo "$out" | awk '/^Pages:/{print $2}') pages"

# Compare content, not bytes: exports (Google Docs especially) embed a fresh
# timestamp every time, so identical documents rarely match byte for byte.
if cmp -s "$out" "$committed"; then
  echo "unchanged"
elif [ -f "$committed" ] &&
  [ "$(pdftotext -layout "$out" - | sha256sum)" = "$(pdftotext -layout "$committed" - | sha256sum)" ] &&
  [ "$(pdfinfo "$out" | grep '^Pages:')" = "$(pdfinfo "$committed" | grep '^Pages:')" ]; then
  echo "unchanged"
else
  echo "changed"
fi
