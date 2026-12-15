# 云海桌宠

为 HarmonyOS 7 / API 26 编写的 ArkTS 调试应用，包名 `com.rainling.skypet`。本机用 DevEco Studio 的 Mate 90 Pro 模拟器验证，应用可切换龙娘「霜星」和鲸鱼娘「蓝汐」。当前是调试版本。

## 在这台电脑上使用

1. 双击 [Start-Demo.cmd](Start-Demo.cmd) 启动模拟器和 Luna 连接。模拟器冷启动可能需要几分钟。若模拟器已经在运行，脚本复用现有实例。脚本使用本机已安装的 DevEco CLI、SDK 和 Codex。
2. 在「云海桌宠」里点「放到桌面散步」，回到桌面。拖动角色调整位置，轻触角色可聊天、暂停、换角色、收起或退出。点「收起」后可以继续散步。等待回答时收起面板，回复会显示为短气泡。
3. 在主界面点「聊天设置」选择 Luna、DeepSeek、OpenAI 或离线。切换角色和应用新设置时会重置对话。前台自动散步包含眨眼、转身、挥手、变速和小憩，离线也能运行。
4. 主界面的「AI 主动陪伴」默认关闭。启用后，空闲满 2 分钟且主应用或桌宠可见时才会尝试发起请求，两次至少相隔 15 分钟，应用进程内最多 4 次。失败后关闭，手动聊天另计。会计入所选服务额度。未开启此开关也会在用户聊天时根据回复选择动作。
5. 关闭模拟器后，本地 Luna 连接在连续检测到断开时退出。无需启动模拟器即可在浏览器中打开 [preview.html](preview.html) 查看两只角色的本地动画。预览不联网。

## 模型和数据

- Luna 使用电脑上 Codex CLI 的 ChatGPT 登录状态，固定模型 `gpt-6-luna`。登录凭据保留在电脑。仅为此电脑连接的本机调试模拟器提供此模式。通过 hdc 的指定调试包目录交换消息，不在局域网开放端口。进程使用临时工作目录，禁用命令执行工具、外部 MCP 和联网搜索。运行时调试缓存可能含对话，避免在共享设备上输入敏感数据。脚本输出只记录成功与失败。
- DeepSeek 和 OpenAI 通过各自的 HTTPS 接口直连。模型名可修改。只有发送时才会带上输入的 API Key 和最多 5 轮对话。密钥只存在进程内，切换到离线可清除。此模式供个人调试，发布给其他人时应使用自有服务端管理密钥。参考 [DeepSeek 接口](https://api-docs.deepseek.com/zh-cn/)、[OpenAI 模型接口](https://developers.openai.com/api/docs/models/gpt-4.1-mini) 和 [API Key 安全建议](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)。
- 本地动画引擎只识别三种 AI 动作标记，其他文字作为对话显示。应用没有屏幕读取、无障碍、通讯录、摄像头或录音权限。

## 形象与实现参考

内置角色是原创设计，见[图集及完整生成提示词](docs/artwork.md)。自备有使用权的动作图时，在「换装」中选择解压后的 PNG / WebP，大小不超过 16 MB。两个角色的自定义图集独立保存。支持 8 列 × 9 行和 8 列 × 11 行，每格 192 × 208，使用首四行动作（待机、右走、左走和挥手）。不播放扩展视线行。素材规格可参照 [GPT 白龙娘](https://github.com/EntropyTea/gpt-white-dragon-pet) 和 [DeepSeek 鲸鱼娘](https://github.com/Buds-2025/DeepSeek-pet)，项目未打包这些第三方素材。

| 桌宠项目 | 实现与交互 | 在本项目中的对应设计 |
| --- | --- | --- |
| [DesktopPet](https://github.com/booleamu/DesktopPet) | Electron 透明窗口、双向巡游、拖放 | 移动角色大小的原生窗口，脚步动画与位移一起更新 |
| [iPet](https://github.com/Cloudstill/iPet) | Tauri、Rust、透明置顶、LLM 工具调用 | 按需展开聊天，仅执行受限动作 |
| [Open-LLM-VTuber](https://github.com/Open-LLM-VTuber/Open-LLM-VTuber/releases) | Live2D、可隐藏控件、非交互区域穿透 | 默认隐藏面板，交互结束收回 |
| [Petween Desktop](https://github.com/Traveritas/petween-desktop) | 自主漫游、打盹、用户开关 | 本地动作与主动 AI 分开控制 |
| [酸橙味的信](https://github.com/JNGKZbird/Arknights-Angelina-Pet-YuYuan-HarmonyOS-NEXT) | 原生鸿蒙、Spine、小窗与 AI 交互 | 参考移动端交互，项目本身使用 ArkUI 逐帧图集 |

## 部署和限制

用 DevEco Studio 打开 `G:\Apps\HarmonyOS\Rainling`。在工程目录运行 `./build.ps1` 生成 HAP。测试运行 `node tools/check.mjs`，预览更新运行 `node tools/preview.mjs`，需要 Node 24。手工更新已安装版本用 `hdc -t 127.0.0.1:5555 install -r entry/build/default/outputs/default/entry-default-unsigned.hap`。启动脚本只在缺少应用时安装。

当前使用 `TYPE_FLOAT` 和 `SYSTEM_FLOAT_WINDOW`。模拟器可显示透明角色并跨应用移动。桌宠收起时窗口约 108 vp 见方，透明边角可能仍拦截触摸，窗口之外正常操作。未做整屏逐像素穿透。手机、平板上的实际权限及应用市场发布受限，SDK 对此能力有兼容性提示。未签名 HAP 仅供调试，真机需要独立签名、权限和兼容性验证。关闭进程或重启设备后需重新开启。参见[华为受限开放权限](https://developer.huawei.com/consumer/cn/doc/HarmonyOS-Guides/restricted-permissions/)和[窗口常见问题](https://developer.huawei.com/consumer/cn/doc/harmonyos-guides/window-faqs/)。

已在本机模拟器实测[桌面散步](docs/roam.jpeg)、[跨应用显示](docs/other.jpeg)、[角色切换](docs/blue.jpeg)、[Luna 对话](docs/luna-chat.jpeg)、[回复气泡](docs/bubble.jpeg)、[API Key 输入界面](docs/settings.jpeg)。DeepSeek 与 OpenAI 直连、自动配额控制通过模拟响应测试。未使用真实 API Key。
