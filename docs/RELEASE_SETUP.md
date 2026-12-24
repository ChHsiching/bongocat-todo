# 发版与 CI 配置（仓库所有者内部备忘）

> 这不是面向用户的文档，是**仓库所有者自己**做发版配置时的备忘。涉及签名密钥、第三方账号、GitHub Secrets——只有仓库所有者能做。

本仓库的两个 workflow（`release.yml` / `sync-to-codeberg.yml`）都改造自上游、指向自己，结构保留不变。以下是让它们真正跑起来要做的事。

## 1. 生成 Tauri 更新签名密钥（更新校验必需）✅ 已完成

Tauri 的 updater 需要一对签名密钥：**私钥**用于 release 构建时签名安装包，**公钥**（pubkey）内嵌进 `tauri.conf.json` 供客户端校验。

```bash
# 空密码：必须用 -p "" --ci 跳过交互（交互模式会反复问密码，无法留空）
pnpm tauri signer generate -w ~/.tauri/bongocat-todo.key -p "" --ci
# 公钥写进 ~/.tauri/bongocat-todo.key.pub，私钥写进 .key
```

- **公钥**：已填进 `src-tauri/tauri.conf.json` 的 `plugins.updater.pubkey`。
- **私钥**：`~/.tauri/bongocat-todo.key`（空密码），填进 GitHub Actions secret `TAURI_SIGNING_PRIVATE_KEY`（见第 4 步）。
- 密码空，`TAURI_SIGNING_PRIVATE_KEY_PASSWORD` 填空串即可。

> 上游的 pubkey 已被删除——那是上游私钥对应的公钥，fork 用它无法校验你自己签的包。

## 2. ~~注册 UpgradeLink~~ — ⏭️ 已跳过（服务不可用）

原计划的 UpgradeLink（更新统计/灰度）**已弃用**：
- 后台 `backend.upgrade.toolsetlink.com` SSL 故障（TLS 握手失败，无法注册/登录），已确认为平台侧问题。
- 官网更新记录页 404、`upgradelink-action` 文档版本混乱，停服信号明显。
- 对个人 fork 非必需：`release.yml` 构建发版不依赖它；`tauri.conf.json` 已只留 GitHub release 直链作为 updater endpoint，app 检查更新正常工作。

已删除 `.github/workflows/upgradelink.yml`，不再需要 `UPGRADE_LINK_*` 三个 secrets。未来若服务恢复且确需统计/灰度，可重新加回。

## 3. 注册 Codeberg 账号 + 生成镜像 token

Codeberg 是本仓库的代码镜像目标（替代上游的 Gitee）。

1. 注册 Codeberg 账号，创建同名仓库 `bongocat-todo`（或让 workflow 的 `create: true` 自动建）。
2. 到 https://codeberg.org/user/settings/applications 生成 access token，权限勾 `write:repository`（如需自动建仓再加 `write:organization` `write:user`）。
3. token 填进 GitHub Actions secret `CODEBERG_TOKEN`（见第 4 步）。
4. 如果 Codeberg 用户名 / 仓库名与 GitHub 不同，编辑 `.github/workflows/sync-to-codeberg.yml` 取消注释 `owner` / `repo` 并填值。

> **为什么不用 `cschlosser/forgejo-mirror-action`？** 那个 action 走 Forgejo action 解析（`uses: https://codeberg.org/...`），需要自建 runner 或配置 `DEFAULT_ACTIONS_URL`，标准 GitHub-hosted runner 跑不了。`cssnr/mirror-repository-action@v1` 明确「tested with Codeberg」、原生 `uses:` 格式、零额外配置，更适合 fork 的最小改动原则。

## 4. 配置 GitHub Actions Secrets

到 https://github.com/ChHsiching/bongocat-todo/settings/secrets/actions 添加以下 secrets：

| Secret | 用途 | 来源 |
|--------|------|------|
| `RELEASE_TOKEN` | release workflow 推 release / 上传产物 | 你自己的 GitHub PAT（需 `repo` 权限） |
| `TAURI_SIGNING_PRIVATE_KEY` | release 构建时给安装包签名 | 第 1 步生成的私钥文件内容 |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | 解锁私钥 | 第 1 步设的密码（空密码填空串） |
| `CODEBERG_TOKEN` | codeberg 镜像 workflow 推送 | 第 3 步 |

## 5. Release

Start on a clean, up-to-date module branch. Set `VERSION` to the new version without the leading `v`. Defer tagging and pushing until the version commit has passed CI.

```bash
git switch todo
pnpm release "$VERSION" --ci --no-git.tag --no-git.push
pnpm exec tsx scripts/release.ts --check
git push origin todo
```

After CI passes, merge the tested branch and tag the resulting commit.

```bash
git switch master
git merge --ff-only origin/master
git merge --no-ff todo -m "Merge v$VERSION release"
git tag -a "v$VERSION" -m "Release $VERSION"
git push --atomic origin master "refs/tags/v$VERSION"
```

The tag starts `release.yml`. Check all seven builds, installer signatures and `latest.json` before publishing the draft. A push to `master` triggers the Codeberg mirror. Publishing triggers the Homebrew and AUR updates. Refresh the WinGet manifests from the final Windows installer URLs and SHA-256 digests.
