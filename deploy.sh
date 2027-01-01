#!/usr/bin/env sh

set -e

if [ -z "$DEPLOY_REPO" ]; then
  echo "请先通过环境变量设置目标部署仓库，例如："
  echo "  DEPLOY_REPO=git@github.com:<your-user>/<your-repo>.git ./deploy.sh"
  exit 1
fi

DEPLOY_BRANCH="${DEPLOY_BRANCH:-gh-pages}"

pnpm build
cd build

git init
git add -A
git commit -m "chore: deploy ResumeCraft"
git push -f "$DEPLOY_REPO" "HEAD:$DEPLOY_BRANCH"

cd -
