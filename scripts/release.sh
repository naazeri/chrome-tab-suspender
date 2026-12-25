#!/bin/bash
# Publishes a GitHub release with an installable zip.
#   scripts/release.sh          release the version already in manifest.json
#   scripts/release.sh 1.1.0    set that version first, then release it
#   scripts/release.sh --build  only make the zip in dist/ from the last commit
set -euo pipefail
cd "$(dirname "$0")/.."

REPO=naazeri/chrome-tab-suspender
EMAIL=10836577+naazeri@users.noreply.github.com
fail() { echo "Error: $*" >&2; exit 1; }
manifest_version() { node -p 'JSON.parse(fs.readFileSync("manifest.json", "utf8")).version'; }

build() {
  zip="dist/tab-suspender-$(manifest_version).zip"
  mkdir -p dist
  # Everything committed except development files; manifest.json stays at the top level.
  git archive --format=zip -o "$zip" HEAD -- . \
    ':(exclude)tests' ':(exclude)scripts' ':(exclude)package.json' \
    ':(exclude)CLAUDE.md' ':(exclude).gitignore'
  unzip -tq "$zip"
}

if [[ ${1:-} == --build ]]; then build; exit; fi

version=${1:-$(manifest_version)}
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "version must look like 1.2.3"
tag="v$version"

[[ $(git config user.email) == "$EMAIL" ]] || fail "commits here must use $EMAIL (see CLAUDE.md)"
[[ $(git branch --show-current) == main ]] || fail "switch to main first"
[[ -z $(git status --porcelain) ]] || fail "commit or stash your changes first"

# Everything below talks to GitHub, so continue as naazeri.
if [[ ${AS_NAAZERI:-} != 1 ]]; then
  AS_NAAZERI=1 exec scripts/as-naazeri.sh scripts/release.sh "$@"
fi

git fetch --quiet --tags origin main
git merge-base --is-ancestor origin/main HEAD || fail "main is behind GitHub, pull first"
! gh release view "$tag" --repo "$REPO" >/dev/null 2>&1 || fail "$tag is already released"
node --test

if [[ $version != $(manifest_version) ]]; then
  node -e '
    const text = fs.readFileSync("manifest.json", "utf8");
    fs.writeFileSync("manifest.json", text.replace(/("version": ")[^"]+/, `$1${process.argv[1]}`));
  ' "$version"
  git commit --quiet -m "Release $tag" manifest.json
fi

build
# A tag left by a run that stopped half-way is reused only if it is this same commit.
if git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then
  [[ $(git rev-parse "$tag^{commit}") == $(git rev-parse HEAD) ]] || fail "$tag exists on another commit"
else
  git tag -a "$tag" -m "$tag"
fi
git push --atomic origin main "$tag"
gh release create "$tag" "$zip" --repo "$REPO" --verify-tag --title "Tab Suspender $version" --generate-notes
