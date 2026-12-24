<div align="center">

# BongoCat Todo

[BongoCat](https://github.com/ayangweb/BongoCat) 桌宠的 fork，新增手绘风格待办模块与邮件通知中心——右键桌宠管理待办，新邮件桌宠头顶气泡提醒。

</div>

<div align="center">
  <div>
    <a href="https://github.com/ChHsiching/bongocat-todo/releases"><img alt="Windows" src="https://img.shields.io/badge/-Windows-blue?style=flat-square&logo=data:image/svg+xml;base64,PHN2ZyB0PSIxNzI2MzA1OTcxMDA2IiBjbGFzcz0iaWNvbiIgdmlld0JveD0iMCAwIDEwMjQgMTAyNCIgdmVyc2lvbj0iMS4xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHAtaWQ9IjE1NDgiIHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4Ij48cGF0aCBkPSJNNTI3LjI3NTU1MTYxIDk2Ljk3MTAzMDEzdjM3My45OTIxMDY2N2g0OTQuNTEzNjE5NzVWMTUuMDI2NzU3NTN6TTUyNy4yNzU1NTE2MSA5MjguMzIzNTA4MTVsNDk0LjUxMzYxOTc1IDgwLjUyMDI4MDQ5di00NTUuNjc3NDcxNjFoLTQ5NC41MTM2MTk3NXpNNC42NzA0NTEzNiA0NzAuODMzNjgyOTdINDIyLjY3Njg1OTI1VjExMC41NjM2ODE5N2wtNDE4LjAwNjQwNzg5IDY5LjI1Nzc5NzVzek00LjY3MDQ1MTM2IDg0Ni43Njc1OTcwM0w0MjIuNjc2ODU5MjUgOTE0Ljg2MDMxMDEzVjU1My4xNjYzMTcwM0g0LjY3MDQ1MTM2eiIgcC1pZD0iMTU0OSIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPjwvc3ZnPg==" /></a>
    <a href="https://github.com/ChHsiching/bongocat-todo/releases"><img alt="MacOS" src="https://img.shields.io/badge/-MacOS-black?style=flat-square&logo=apple&logoColor=white" /></a>
    <a href="https://github.com/ChHsiching/bongocat-todo/releases"><img alt="Linux" src="https://img.shields.io/badge/-Linux-yellow?style=flat-square&logo=linux&logoColor=white" /></a>
  </div>

  <p>
    <a href="./LICENSE"><img src="https://img.shields.io/github/license/ChHsiching/bongocat-todo?style=flat-square" /></a>
    <a href="https://github.com/ChHsiching/bongocat-todo/releases/latest"><img src="https://img.shields.io/github/package-json/v/ChHsiching/bongocat-todo?style=flat-square"/></a>
    <a href="https://github.com/ChHsiching/bongocat-todo/releases"><img src="https://img.shields.io/github/downloads/ChHsiching/bongocat-todo/total?style=flat-square"/></a>
  </p>
</div>

| 待办面板                                     | 快速新建                                    |
| -------------------------------------------- | ------------------------------------------- |
| ![待办面板](docs/screenshots/todo-panel.png) | ![快速新建](docs/screenshots/quick-add.png) |

## 简介

BongoCat Todo 是 [BongoCat](https://github.com/ayangweb/BongoCat) 的 fork，在原版桌宠的基础上新增了手绘风格的待办模块和邮件通知中心。

原版 BongoCat 是一只会跟着你敲键盘、动鼠标的桌宠。BongoCat Todo 让它不只是看着你做事——右键桌宠呼出待办面板，记下接下来要干嘛，到点了桌宠当面提醒你；绑定邮箱后，新邮件来了桌宠头顶弹出气泡，不用时刻盯着收件箱。

### 待办模块功能

- **伴随面板**：贴在桌宠旁边的独立窗口，手绘纸张风格（851 手写字体 + SVG 图元）
- **待办管理**：新建、三态勾选（未开始 / 进行中 / 已完成）、删除，数据自动持久化，重启不丢
- **优先级**：低 / 中 / 高三档，手绘墨点配色区分（蓝 / 橙 / 红）
- **截止日期**：设定年月日时分，到期系统通知提醒
- **快速新建**：迷你输入窗跟随桌宠，不用打开主面板也能记一条
- **子待办**：支持四层嵌套，创建后默认折叠；展开可新建子待办，继承母待办的优先级和截止日期，也可单独调整
- **分区内排序**：顶层依次显示进行中、待办、已完成区块；子待办不另设区块，只在所属母待办下按状态（进行中 → 待办 → 已完成）、优先级和截止日期排列
- **母项联动**：默认在直接子待办全部完成时自动勾选母待办，逐级向上联动；可在「偏好设置 → 待办设置」关闭

### 邮件通知中心

- **新邮件气泡**：绑定邮箱后，IMAP IDLE 实时监听新邮件，桌宠头顶弹出气泡显示发件人和主题，常驻直到你手动关闭或点击
- **多账号支持**：同时绑定多个邮箱（Gmail / QQ / 163 / 126 / Outlook / iCloud / Proton / Yahoo 等），自动识别服务商并填好 IMAP 配置
- **邮件列表与归档**：被提醒过的邮件缓存在本地，右键桌宠打开「邮件列表」回看，已处理的自动归档，不碰邮箱服务端
- **todo 提醒双发**：待办到期时，系统通知和桌宠气泡同时触发，不错过也不漏看
- **凭证安全**：邮箱密码存入系统钥匙串（Windows Credential Manager / macOS Keychain），不落地明文
- **代理支持**：内置 HTTP CONNECT 代理，境外邮箱也能连

### 原版 BongoCat 功能

- 跟随键盘、鼠标或手柄操作同步动作
- 支持导入自定义 Live2D 模型
- 适配 macOS、Windows 和 Linux
- 完全开源，离线运行，不收集数据

## 下载

### macOS（Homebrew）

```bash
brew tap ChHsiching/tap
brew install --cask bongo-cat-todo
```

### Arch / Manjaro（AUR）

> ⚠️ AUR 目前因平台安全锁定暂不可用，恢复后即可使用。

```bash
yay -S bongo-cat-todo-bin
```

### 其他平台 / 手动下载

前往 [GitHub Releases](https://github.com/ChHsiching/bongocat-todo/releases) 下载 `.exe` / `.deb` / `.rpm` / `.AppImage`。

不确定下载哪个？参考[下载指南](.github/DOWNLOAD_GUIDE.md)。

## 开发

### 环境要求

- Node.js 20+ / pnpm
- Rust stable（`rustup`）
- 各平台 Tauri 2 依赖（macOS: Xcode CLT；Windows: WebView2 + MSVC；Linux: `libwebkit2gtk-4.1-dev` 等）

### 本地启动

```bash
pnpm install
pnpm tauri dev
```

### 测试与构建

```bash
pnpm test        # 单元测试
pnpm build       # 构建
pnpm lint        # 代码检查
```

## 更多模型

原版 BongoCat 社区维护了一个模型合集，可以下载更多猫咪形象：

📦 [Awesome-BongoCat](https://github.com/ayangweb/Awesome-BongoCat)

## 致谢

本项目基于 [ayangweb/BongoCat](https://github.com/ayangweb/BongoCat) 开发，感谢原作者的贡献。灵感来源于 [MMmmmoko](https://github.com/MMmmmoko) 的 [Bongo-Cat-Mver](https://github.com/MMmmmoko/Bongo-Cat-Mver)。

## License

继承上游 License，见 [LICENSE](./LICENSE)。
