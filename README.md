# 云海桌宠

为 HarmonyOS 7 / API 26 编写的 ArkTS 调试应用，包名 `com.rainling.skypet`。已在 HarmonyOS 7 平板及 Mate 90 Pro 模拟器调试，应用可切换龙娘「霜星」和鲸鱼娘「蓝汐」。当前是调试版本。

## 1.9.0 侧身慢走和舞麟衣柜

九位内置角色走路时面向前方，左右步态各有 16 帧，待机与慢走均会眨眼。首次单击霜星托起弯月，蓝汐捧起贝壳，唐舞麟托起蓝银草。唐舞麟在「书中来客」中选中后，点首页「换装」，可选择经典白衣、史莱克校服和红围巾，设置在本机保存。三套衣服均为普通双手，无金龙爪。手动导入的第三方图集仍使用自己的动作。

[九位动作预览](docs/cast19.gif) · [三套服装预览](docs/wardrobe19.gif) · [角色和制作说明](docs/characters.md)

## 1.8.0 时天使阿蒙

在「书中来客」的《诡秘之主》分组向下滑动，点「阿蒙」。他是第七位书中来客，设定在第六部神弃之地同行时期。有独立对话、七组问题与追问和 80 帧动画。首次单击扶镜，时钟指针倒转。向左走时单片眼镜仍在人物右眼。新增角色放在原来六人之后，已保存的选择不变。仅在模拟器部署。

## 1.7.0 八人动作

霜星和蓝汐保留原动作。六位书中来客从原立绘拆分制作了各自的动画，支持眨眼、慢走、长按提起挣扎和松手沿新高度继续走。单击轮换专属动作、爱心、挥手、伸懒腰、打盹和欢呼。双击打开聊天，点外侧收起。桌面和首页使用同一套动作，来客回复时按文本选动作。可查看[六人分帧图](docs/poses.png)和[制作说明](docs/characters.md)。

本次只在鸿蒙和安卓模拟器安装。鸿蒙模拟器包为未签名调试包。图集已随源码保存，构建无需重新绘制。

## 1.6.0 书中来客

根据用户提供的两本中文 EPUB 核对六人的时间线、称呼和经历。新增 42 组话题与追问、角色专属主动陪伴提示和点按台词。在首页点「书中来客」选择人物。「换个问题」只切换题目，点左侧题目才发送。章节依据和演绎范围见[角色核对笔记](docs/characters.md)。本次只在虚拟机更新。

## 1.5.0 设备操作

首页「设备」可以查看当前连接并执行指令。双击桌宠后也可以直接发送「打开计算器并查看电量」，或者点「计算」。启动应用优先走 HarmonyOS 系统接口，计算器不可用时改用内置键盘。说「用计算器算一下12乘以34」会直接显示算式和答案。没有连接电脑也可以使用内置计算器和电量查询。

本版仅在 Mate 90 Pro 虚拟机安装。该镜像没有预装华为计算器，也没有找到可启用第三方无障碍扩展的设置项。工程注册了只申请手势能力的可选翻页扩展，系统接口已标记弃用，实际可用性取决于设备。连接电脑助手后可通过 HDC 导航。

## 1.4.0 虚拟机预览

本次更新只在 Mate 90 Pro 虚拟机上安装和测试。打开「书中来客」可选唐舞麟、古月娜、克莱恩、奥黛丽、伦纳德、梅迪奇。1.4.0 时六位来客均为静态立绘（1.7.0 已加入动画），可放到桌面，点按看台词，双击聊天，长按拖动。主界面每人有一个专属问题，点按直接发送。选择 AI 模式会使用相应服务的额度。角色设定、阅读范围、插画提示词见[核对笔记](docs/characters.md)。

使用 [Start-Demo.cmd](Start-Demo.cmd) 启动本机模拟器。已安装 1.4.0 的模拟器可直接打开应用。桌面散步及换装入口保留给霜星和蓝汐。以下是真机旧版和通用功能说明。

## 在这台电脑上使用

1. 连接一台已授权 USB 调试的平板。首次更新双击 [Update-Tablet.cmd](Update-Tablet.cmd)，脚本会覆盖安装本机签名的调试包、启动 Luna 和应用。之后重新连接时双击 [Start-Tablet.cmd](Start-Tablet.cmd) 即可。模拟器使用 [Start-Demo.cmd](Start-Demo.cmd)。依赖本机 DevEco Studio、SDK、Codex 和相应系统镜像。
2. 在主界面点「大小」可预览 60% 至 200% 的桌宠，滑块每档 5%，也可以点「原大小」恢复 100%。设置在两只角色间通用，重启保留。点「放到桌面散步」。默认沿屏幕底边慢走。长按约 0.38 秒提起角色，两只内置角色都会举手、摇晃和蹬脚。松手后沿新高度走，收回再开启时恢复贴底。单击轮换比心、挥手、伸懒腰、打盹和欢呼。双击打开聊天菜单，输入时无倒计时，点外侧或「收起」关闭，草稿仅在当前会话内保留。点击「贴底」可回到底边。主动陪伴和收起后收到的桌宠消息显示为 12 秒气泡，点气泡可以接着聊。
3. 在「自动散步」右侧点「间隔 45 秒」或「AI 节奏」进入散步设置。每次走约 5 秒，遇到边缘会提前停下。手动最短休息时间为 5 到 300 秒，默认 45 秒。打开「由 AI 决定」后，模型在下一次聊天或主动回复中选择 15 到 300 秒，不额外请求模型。模型暂未选择时使用上次手动设置。拖动松手会立即开始新一段散步。设置会在本机保存。
4. 在主界面点「聊天设置」选择 Luna、DeepSeek、OpenAI 或离线。切换角色保留每位角色本次会话的对话，应用新服务设置会清空对话。前台自动散步包含眨眼、转身、挥手、伸懒腰和小憩，离线也能运行。
5. 主界面的「AI 主动陪伴」默认关闭。启用后，空闲满 2 分钟且主应用或桌宠可见时才会尝试发起请求，两次至少相隔 15 分钟，应用进程内最多 4 次。失败后关闭，手动聊天另计。会计入所选服务额度。未开启此开关也会在用户聊天时根据回复选择动作。
6. 关闭模拟器后，本地 Luna 连接在连续检测到断开时退出。无需启动模拟器即可在浏览器中打开 [preview.html](preview.html) 查看两只角色的本地动画。预览不联网。

## 模型和数据

- Luna 使用电脑上 Codex CLI 的 ChatGPT 登录状态，固定模型 `gpt-6-luna`。登录凭据保留在电脑。适用于指定的 USB 调试设备或本机调试模拟器。断开连接后本地动画仍可运行，Luna 对话和依赖 HDC 的导航需要重新连接。通过 hdc 的指定调试包目录交换消息，不在局域网开放端口。进程使用临时工作目录，禁用命令执行工具、外部 MCP 和联网搜索。运行时调试缓存可能含对话，避免在共享设备上输入敏感数据。脚本输出只记录成功与失败。
- DeepSeek 和 OpenAI 通过各自的 HTTPS 接口直连。模型名可修改。只有发送时才会带上输入的 API Key 和最多 5 轮对话。DeepSeek V4.1 Flash 对应 `deepseek-flash`。在「聊天设置」应用 DeepSeek 后，密钥仅保存在当前设备的 HarmonyOS Asset Store 中，不跨设备同步，重启会恢复所选模型。留空沿用，输入新密钥可以替换。点「移除已保存的密钥」可将其删除。OpenAI 密钥仅在当前应用进程内使用。切换离线不会删除已保存的 DeepSeek 密钥。此模式供个人调试，发布给其他人时应使用自有服务端管理密钥。参考 [DeepSeek 接口](https://api-docs.deepseek.com/zh-cn/)、[OpenAI 模型接口](https://developers.openai.com/api/docs/models/gpt-4.1-mini) 和 [API Key 安全建议](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)。
- 应用识别 7 种动作标记，未申请屏幕读取、通讯录、摄像头或录音权限。未找到这款平板可直接使用的小艺通用对话接口。[小艺开放平台](https://developer.huawei.com/consumer/cn/doc/service/platform-concepts-0000002625401382/)支持智能体与服务分发。[端侧问答模型](https://developer.huawei.com/consumer/cn/doc/harmonyos-guides/dataaugmentation-localchatmodel/)对设备类型及开发者资质有限制。
- 各模式下，明确的设备指令优先在本地解析，每条消息最多 3 步。支持启动计算器、时钟、日历、设置、文件管理、浏览器和备忘录，查看电量、计算、返回上一页、回桌面及上下翻页。无法启动的系统应用可尝试使用在线电脑助手。HDC 导航作用于当时的前台应用。系统应用是否安装及其入口和跳转许可因机型而异。
- DeepSeek 对未直接匹配、明确提到单个支持应用的部分启动请求提供一个无参数工具。只有工具名、参数和用户指定目标完全匹配时才执行。工具结果直接在本机展示。模型文字、主动陪伴、任意网址和脚本都不能触发设备操作。对话历史可能包含操作结果。请仅在自己的调试设备和可信电脑上使用。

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

当前使用 `TYPE_FLOAT` 和 `SYSTEM_FLOAT_WINDOW`。在本机平板和模拟器调试时均可显示透明角色并跨应用移动。桌宠收起时默认窗口约 108 vp 见方，透明边角可能仍拦截触摸，窗口之外正常操作。部分系统页面（如模拟器设置）可能隐藏悬浮内容，离开后会重新显示。未做整屏逐像素穿透。手机、平板上的实际权限及应用市场发布受限，SDK 对此能力有兼容性提示。签名调试包仅用于已登记的测试设备。源码包使用空白签名配置，其他设备需用 DevEco Studio 重新签名。关闭进程或重启设备后需重新开启。参见[华为受限开放权限](https://developer.huawei.com/consumer/cn/doc/HarmonyOS-Guides/restricted-permissions/)和[窗口常见问题](https://developer.huawei.com/consumer/cn/doc/harmonyos-guides/window-faqs/)。

已在本机模拟器实测[桌面散步](docs/roam.jpeg)、[跨应用显示](docs/other.jpeg)、[角色切换](docs/blue.jpeg)、[Luna 对话](docs/luna-chat.jpeg)、[回复气泡](docs/bubble.jpeg)、[API Key 输入界面](docs/settings.jpeg)。DeepSeek 与 OpenAI 直连、自动配额控制通过模拟响应测试。未使用真实 API Key。
