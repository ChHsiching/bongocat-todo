#!/usr/bin/env bash
# Run from a checkout of the release being packaged, once per makepkg archive.
set -euo pipefail

archive=${1:?usage: bash scripts/qa/check-aur-package.sh PACKAGE.pkg.tar.zst}
pkgdir=$(mktemp -d)
trap 'rm -rf -- "$pkgdir"' EXIT
bsdtar --no-same-owner -xpf "$archive" -C "$pkgdir"

assets="$pkgdir/usr/lib/BongoCat Todo/assets"
diff -qr src-tauri/assets/models "$assets/models"
cmp src-tauri/assets/tray.png "$assets/tray.png"
bad_mode=$(find "$assets" -type f ! -perm 644 -print -quit)
if [[ -n "$bad_mode" ]]; then
  echo "Expected mode 0644 for $bad_mode" >&2
  exit 1
fi

pkgname=$(sed -n 's/^pkgname = //p' "$pkgdir/.PKGINFO")
cmp LICENSE "$pkgdir/usr/share/licenses/$pkgname/LICENSE"
test -x "$pkgdir/usr/bin/bongo-cat-todo"
test -s "$pkgdir/usr/share/icons/hicolor/128x128/apps/bongo-cat-todo.png"
desktop-file-validate "$pkgdir"/usr/share/applications/*.desktop
