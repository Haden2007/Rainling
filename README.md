# Rainling

Rainling 是一款 AI 桌宠，支持 HarmonyOS、Android 和 Windows。桌宠可以在桌面上散步、与图标互动，也能在相遇时按各自的人设聊天。

**[下载 Android 无密钥版](https://github.com/Haden2007/Rainling/releases/latest)** · [历代源码](https://github.com/Haden2007/Rainling/tags) · [开发记录](docs/development.md)

## 开始使用

1. 安装 Android 版后，按系统提示开启悬浮窗。单击桌宠做动作，双击聊天，长按拖动。拖动聊天框标题栏可以单独移动对话框。
2. 在首页「自动散步」右侧设置最短静止时间，默认 60 秒。选择「角色」加入其他桌宠。
3. 在「设置 → 聊天服务」填入自己的模型和密钥。离线模式无需密钥。主动陪伴、相遇对话和持续自动交流默认开启。接入在线模型后，相遇对话可能持续产生费用，可在角色和陪伴设置中关闭。

## 源码导航

| 目录 | 内容 |
| --- | --- |
| [entry](entry/src/main/ets) | 鸿蒙应用、角色逻辑、动作与聊天 |
| [android](android) | 安卓原生悬浮窗、WebView 界面和打包工具 |
| [windows](windows) | Windows 便携版，暂停开发 |
| [tools](tools) | 动画、检查脚本与开发工具 |

## 本地构建

在 Windows 上使用 PowerShell。示例脚本中的开发工具路径需要按本机环境调整。

- Android 需要 JDK 21、Android SDK 37 和 Node.js 24。执行 `./android/Build.ps1 -PpublicOnly`，生成 `dist/Android/Rainling.apk`。也可在 android 目录运行 `./gradlew.bat assembleRelease -PpublicOnly`。
- HarmonyOS 使用 DevEco Studio 和 API 26。将 `build-profile.example.json5` 复制为根目录的 `build-profile.json5`，在本机配置签名，执行 `./build.ps1 -PublicOnly`。本机签名文件不可提交。
- 运行 `node tools/check.mjs` 及 `node android/check.mjs` 检查共享逻辑。调整共享逻辑后用 `node android/sync.mjs` 同步安卓资源。

## 版本和隐私

本仓库从本地源码归档重建。1.0.1 到 2.3.2 中保存有源码的版本分别使用 Git 标签，安卓和鸿蒙的同版本归档合并存放。其余变更见开发记录，未补造缺失的版本。移动端当前版本为 2.8.11，Windows 保留在 2.8.10。

仓库不包含个人密钥、签名文件、私人安装包或设备调试截图。开发记录保留了部分旧版操作说明，引用的本地截图未随仓库上传。请勿提交私人构建产物、运行日志或任何真实凭据。推送前可使用 Gitleaks 运行 `gitleaks git --redact --log-opts="--all" .`。

