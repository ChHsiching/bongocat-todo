# Packaging

This directory holds the **source-of-truth** packaging recipes for the fork's
non-bundle distribution channels (Homebrew Cask + AUR). The CI workflow
`.github/workflows/update-packaging.yml` reads these templates on each published
release, rewrites version + checksums, and pushes the result to:

- `ChHsiching/homebrew-tap` → `Casks/bongo-cat-todo.rb`
- AUR `bongo-cat-todo` → `PKGBUILD` (source build)
- AUR `bongo-cat-todo-bin` → `PKGBUILD` (prebuilt .deb)

## Layout

```
packaging/
├── README.md                       # this file
├── aur/
│   ├── bongo-cat-todo/PKGBUILD     # source compile (cargo + pnpm + tauri build)
│   └── bongo-cat-todo-bin/PKGBUILD # prebuilt .deb extract
└── homebrew/
    └── bongo-cat-todo.rb           # Cask (dmg), arch-aware (on_arm / on_intel)
```

## Conventions

### Versioning

`package.json` owns the app version. CI uses the corresponding release tag
for both `pkgver` and the Cask version.

For an AUR-only fix, set the affected template's `pkgver` to the published
version and increment `pkgrel`. Run the packaging workflow on `master` with
the existing tag. Repeated runs preserve that revision. A different release
tag starts at `pkgrel=1`.

### Checksums

All `sha256sums` / `sha256` entries are **placeholders** (64 zero-hex chars).
CI reads asset digests from GitHub and hashes the tagged source archive and
its `LICENSE`. The binary package downloads the same license separately
because the Debian bundle omits it.

### Two AUR packages

Per AUR convention we ship two packages:

| Package | Strategy | Use when |
|---------|----------|----------|
| `bongo-cat-todo` | Compiles from GitHub source tarball (`pnpm tauri build`) | You want to audit the build or run a custom toolchain |
| `bongo-cat-todo-bin` | Unpacks the official `.deb` from GitHub Releases | You want fast install, trust the release artifacts |

The binary package provides `bongo-cat-todo`. The two packages conflict.
Both install the models and tray icon under `/usr/lib/BongoCat Todo/assets`,
where Tauri looks for resources using the product name.

### Homebrew Cask

GUI apps ship as a **Cask** (not a Formula). The Cask is arch-aware: on Apple
Silicon it pulls `BongoCat.Todo_<ver>_aarch64.dmg`, on Intel
`BongoCat.Todo_<ver>_x64.dmg`. The `.app` bundle name is `BongoCat Todo.app`
(from `productName` in `tauri.conf.json`).

## Local testing

These recipes are not exercised by the regular test suite. To validate
locally:

```bash
# PKGBUILD syntax (requires bash + namcap optional)
bash -n packaging/aur/bongo-cat-todo/PKGBUILD
bash -n packaging/aur/bongo-cat-todo-bin/PKGBUILD

# Cask style (if you have brew installed locally)
brew style packaging/homebrew/bongo-cat-todo.rb
```

On Arch, build each generated recipe with `makepkg` in a clean environment.
Run the following from a checkout with the release's assets and license.
The check requires `desktop-file-utils` and compares every model file with
the source tree.

```bash
bash scripts/qa/check-aur-package.sh /path/to/package.pkg.tar.zst
```

Install each package and upgrade from the previous revision with `pacman -U`.
Launch from the desktop entry, switch between all three built-in models and
open the todo list from the tray. Check that existing todos survive the upgrade.
