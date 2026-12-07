#!/usr/bin/env bash
# Publish a resume PDF to monga.tech.
#
#   scripts/publish-resume.sh ~/Downloads/resume.pdf
#
# Copies the PDF to assets/docs/resume.pdf, stamps the resume links in index.html
# with ?v=<today> so browsers and Cloudflare fetch the new file, commits and pushes
# main. GitHub then notifies the server (monga-deploy.service on CT 100), which
# pulls the clone that nginx serves. The new PDF is live within seconds.
set -euo pipefail

pdf=${1:?usage: scripts/publish-resume.sh <resume.pdf>}
cd "$(dirname "$0")/.."

[ -f "$pdf" ] || { echo "no such file: $pdf" >&2; exit 1; }
case "$(file -b --mime-type "$pdf")" in
  application/pdf) ;;
  *) echo "not a PDF: $pdf" >&2; exit 1 ;;
esac

branch=$(git rev-parse --abbrev-ref HEAD)
[ "$branch" = main ] || { echo "on branch $branch; the site deploys from main (git checkout main)" >&2; exit 1; }
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "the working tree has other changes; commit or stash them first" >&2
  git status --short >&2
  exit 1
fi

git pull --ff-only --quiet origin main
cp "$pdf" assets/docs/resume.pdf
v=$(date +%Y%m%d)
sed -i '' -E "s#/assets/docs/resume\.pdf(\?v=[0-9]+)?#/assets/docs/resume.pdf?v=$v#g" index.html

if git diff --quiet; then
  echo "nothing changed: that PDF is already published" >&2
  exit 0
fi
git add assets/docs/resume.pdf index.html
git commit --quiet -m "Resume updated $(date +%Y-%m-%d)"
git push --quiet origin main
echo "pushed. Live in a few seconds at https://monga.tech/assets/docs/resume.pdf?v=$v"
