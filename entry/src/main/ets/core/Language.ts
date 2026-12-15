// Shared display strings. Do not translate user input, chat history, credentials or model identifiers.
const labels: Record<string,string> = {
  "陪伴手记":"Pet journal",
  "小游戏":"Games",
  "按已存落点互动 · 不自动识别换页":"Saved points · No page detection",
  "电脑助手已连接 · 返回桌面开始互动":"Connected · Return Home to play",
  "电脑已断开 · 可手动标记离线落点":"Disconnected · Mark points offline",
  "调整大小失败，请收回后重新开启。":"Bring the pet back and retry resizing.",
  "无法调整聊天框，请收起后重试。":"Close the chat and try resizing again.",
  "无法调整桌宠面板。":"Unable to resize the panel.",
  "系统未允许改变桌宠大小。":"Resizing is restricted by the system.",
  "请在系统设置的辅助功能中开启「Rainling · 桌面互动」":"Enable Rainling · 桌面互动 in Accessibility.",
  "聊天框已收起，请重新打开计算器。":"Reopen the calculator to continue.",
  "设备": "Device",
  "设置": "Settings",
  "聊天设置": "Settings",
  "聊天记录": "Chat history",
  "角色": "Characters",
  "大小": "Size",
  "换装": "Outfit",
  "记录": "History",
  "换个问题": "Next",
  "自动散步": "Auto-walk",
  "桌面互动": "Icon play",
  "AI 主动陪伴": "AI check-ins",
  "单击互动，双击聊天，长按拖动。点对话框外侧收起。": "Tap to interact, double-tap to chat, hold to drag. Tap outside to close.",
  "返回": "Back",
  "拖动两角缩放": "Drag to resize",
  "拖动左上角缩放聊天框": "Drag the top left to resize",
  "拖动右上角缩放聊天框": "Drag the top right to resize",
  "切换": "Next",
  "停下": "Pause",
  "散步": "Walk",
  "计算": "Calc",
  "打开应用": "Open app",
  "拖动标题移动": "Drag title",
  "贴底": "Down",
  "收起": "Hide",
  "退出": "Exit",
  "桌宠计算器": "Calculator",
  "和桌宠说点什么…": "Say something…",
  "说点什么…": "Say something…",
  "聊一聊": "Chat",
  "发送": "Send",
  "下一位": "Next",
  "换龙娘": "Frost",
  "换鲸娘": "Tide",
  "和同伴一起": "With friends",
  "抓边、走绳桥、翻跃和荡秋千": "Climb, balance, flip and swing",
  "识别图标位置，攀爬、跳跃和荡秋千": "Climb, jump and swing on icons",
  "仅在桌面读取图标位置": "Reads icons only on Home",
  "请打开自动散步": "Turn on auto-walk",
  "AI 节奏": "AI timing",
  "收回桌宠": "Bring pets back",
  "放到桌面散步": "Walk on Home screen",
  "桌宠大小": "Pet size",
  "散步节奏": "Walking pace",
  "设备操作": "Device controls",
  "全部加入": "Add all",
  "只留当前": "Keep current",
  "当前": "Active",
  "加入": "Add",
  "收回": "Remove",
  "点名字切换，点 ＋ 一起散步。双击桌宠聊天，长按拖近让两位相遇。": "Tap a name to switch or + to add a companion. Double-tap to chat. Hold and drag pets together to meet.",
  "相遇时 AI 对话": "AI conversations on contact",
  "持续自动交流": "Keep conversations going",
  "角色共享最近 10 条聊天": "Share the last 10 messages",
  "共享最近 10 条聊天": "Share the last 10 messages",
  "聊天时告诉 TA 你喜欢的说话方式，也可以点下面的词。": "Tell your pet how you like to chat, or choose below.",
  "告诉 TA 你喜欢的说话方式，或点下方设置。": "Describe your preferred style in chat or choose below.",
  "简短": "Brief",
  "温柔一点": "Gentler",
  "温柔": "Gentle",
  "直率": "Direct",
  "展开讲": "More detail",
  "幽默": "Humorous",
  "认真": "Serious",
  "多提问": "More questions",
  "少反问": "Fewer questions",
  "少用表情": "Fewer emoji",
  "可以用表情": "Emoji welcome",
  "多聊日常": "Daily life",
  "多聊故事": "More stories",
  "甜一点": "Sweeter",
  "含蓄一点": "Subtler",
  "清空偏好": "Reset style",
  "当前大小": "Size",
  "原大小": "Default",
  "拖动即可预览。大小在所有角色间通用，聊天框字号保持不变。": "Drag to preview. Size applies to all pets. Chat text stays the same size.",
  "调整立即生效，所有角色共用此大小。双击展开的聊天框保持原字号。": "All pets resize immediately. Chat text stays the same size.",
  "由 AI 决定间隔": "Let AI set the interval",
  "由 AI 决定": "Let AI decide",
  "最短休息时间": "Minimum rest",
  "两次散步之间至少休息": "Minimum rest",
  "每次慢走约 5 秒。AI 回复可以给出 15 到 300 秒的休息时间，暂未给出时使用手动间隔。": "Walks last about 5 seconds. AI may choose 15–300 seconds of rest. Your setting applies until then.",
  "AI 会在聊天或主动陪伴时选择 15 秒到 5 分钟的休息时间。无需额外调用模型。": "AI picks a rest of 15 seconds to 5 minutes during chat or check-ins. No extra API calls.",
  "每次慢走约 5 秒，遇到屏幕边缘也会停下。长按拖动后，松手会沿新高度走一小段。": "Pets walk for about 5 seconds or until the edge. Hold and drag to set the walking height.",
  "舞麟衣柜": "Wulin’s wardrobe",
  "经典白衣": "Classic white",
  "史莱克校服": "Shrek uniform",
  "红围巾": "Red scarf",
  "已穿戴": "Wearing",
  "换上": "Wear",
  "导入 1536 × 1872 或 1536 × 2288 的八列 PNG / WebP 动作图集，只保存在本机。": "Import an eight-column 1536 × 1872 or 1536 × 2288 PNG or WebP sprite sheet. Stored on this device only.",
  "选择图集": "Choose sprite sheet",
  "恢复默认": "Restore default",
  "清空本次对话": "Clear this chat",
  "正在回复…": "Replying…",
  "正在处理…": "Working…",
  "本机操作": "Local actions",
  "打开计算器": "Open calculator",
  "查看电量": "Check battery",
  "读取电量": "Check battery",
  "打开设置": "Open settings",
  "打开日历": "Open calendar",
  "打开文件管理": "Open files",
  "打开浏览器": "Open browser",
  "打开时钟": "Open clock",
  "打开备忘录": "Open notes",
  "回到桌面": "Go home",
  "返回上一页": "Go back",
  "返回上页": "Go back",
  "向上翻页": "Scroll up",
  "向下翻页": "Scroll down",
  "仅响应你给出的指令，不读取页面。打开应用取决于本机安装情况与系统限制。": "Only acts on your commands. Does not read pages. App launches depend on installed apps and system restrictions.",
  "前往无障碍设置": "Open accessibility settings",
  "聊天服务": "Chat service",
  "离线": "Offline",
  "离线陪伴": "Offline",
  "模型名称": "Model name",
  "移除已保存的密钥": "Remove saved key",
  "已加密保存，留空沿用": "Saved securely. Leave blank to keep.",
  "请输入 API Key": "Enter API key",
  "输入 API Key": "Enter API key",
  "人设和表达偏好保存在本机，换密钥或模型后继续使用。应用设置会开始新对话，不转发之前的聊天。": "Personalities and speaking styles stay on this device when you change keys or models. Applying service settings starts a new chat without forwarding earlier messages.",
  "应用设置并新建对话": "Apply service and start new chat",
  "查看明细": "Details",
  "今日": "Today",
  "本月": "This month",
  "累计": "All time",
  "输入": "Input",
  "其中缓存": "Cached",
  "输出": "Output",
  "按模型": "By model",
  "按用途": "By activity",
  "本机统计保存异常，数据可能不完整。": "Local storage error. Totals may be incomplete.",
  "这段时间还没有 API 调用。": "No API calls in this period.",
  "其他模型": "Other model",
  "手动聊天": "Chat",
  "主动陪伴": "Check-ins",
  "角色相遇": "Encounters",
  "未计价": "Unpriced",
  "暂无调用": "No calls",
  "超出范围": "Out of range",
  "算式不完整": "Incomplete expression",
  "除数不能为零": "Cannot divide by zero",
  "请填写模型名称": "Enter a model name",
  "请先输入 API Key": "Enter an API key first",
  "不支持的服务": "Unsupported service",
  "密钥保存失败，请重新输入": "Could not save the key. Try again.",
  "请在首页配置": "Configure on the main screen",
  "正在开启…": "Starting…",
  "轻触看动作，双击聊天，长按拖动。点外侧收起对话。": "Tap to interact, double-tap to chat, hold to drag. Tap outside to close.",
  "已开启，回到桌面后也能一起散步。": "Your pet can now join you on the Home screen.",
  "单击做动作，双击聊天，点外侧收起。长按拖动，松手后沿新高度散步。": "Tap to interact, double-tap to chat. Tap outside to close. Hold and drag to change walking height.",
  "所有模式都支持「打开计算器」「查电量」等本机指令。可在首页的「设备」查看支持的操作。主动陪伴不会操作设备。": "Try “Open calculator” or “Check battery” in any mode. See Device for more commands. Check-ins never run commands.",
  "GPT-6-Luna  ·  本机 Codex": "GPT-6-Luna · Local Codex",
  "通过本机调试通道发送本次消息和最近 5 轮对话。需要保持平板或模拟器与电脑连接，使用电脑上的 Codex 账号额度，无需填写密钥。": "Uses your computer’s Codex quota over the debug connection. Sends this message and the last five exchanges. Keep the computer connected. No key needed.",
  "模型名称 · DeepSeek V4.1 Flash": "Model · DeepSeek V4.1 Flash",
  "已加密保存 · 留空沿用，输入可更换": "Saved. Leave blank to keep.",
  "已移除 DeepSeek 密钥。": "DeepSeek key removed.",
  "未能移除，请解锁设备后重试。": "Unlock your device and try again.",
  "仅使用本地预设回应。已保存的 DeepSeek 密钥可在对应设置中移除。": "Uses local replies only. Remove a saved key in DeepSeek settings.",
  "设置未生效，请检查密钥格式及设备解锁状态。": "Settings not saved. Check the key and unlock the device.",
  "这里还没有消息。每个角色各自保留本次会话。": "No messages yet. Each character has a separate chat.",
  "跨应用导航": "App navigation",
  "在聊天里直接说「打开计算器并查看电量」。所有模型共用本机指令，无需再次确认。若系统计算器打不开，将使用桌宠计算器。": "Try “Open calculator” or “Check battery”. Local commands run immediately with any model. Rainling has a built-in calculator if needed.",
  "返回和回桌面需要电脑助手。翻页可用电脑助手或系统已启用的「Rainling · 翻页」服务。系统可能限制应用跳转。": "Back and Home require the desktop helper. Scrolling uses the helper or the Rainling scroll service. The system may limit app launches.",
  "两只角色分别保存换装。请先解压素材包，选择 1536 × 2288 或 1536 × 1872 的透明 WebP / PNG 动作图集，最大 16 MB。": "Outfits are saved per character. Choose an unpacked, transparent 1536 × 2288 or 1536 × 1872 WebP or PNG sprite sheet up to 16 MB.",
  "为当前角色导入图集": "Import sprite sheet",
  "恢复内置形象": "Restore default",
  "恢复失败，请重试。": "Could not restore. Try again.",
  "已导入，主界面和闪控窗同步更新。": "Imported. Both windows have been updated.",
  "取消": "Cancel",
  "去设置": "Settings",
  "标记图标": "Mark icons",
  "清空": "Clear",
  "使用已存落点": "Use saved points",
  "清空本机标记的落点？": "Clear all saved points?",
  "清空后需要重新标记。": "You will have to mark them again.",
  "使用模拟器助手": "Use emulator helper",
  "使用 USB 助手": "Use USB helper",
  "长按拖到图标": "Hold and drag to an icon",
  "拖到图标中心松手 · 单击桌宠开始玩": "Drop on an icon, then tap to play",
  "开启桌面互动？": "Enable icon play?",
  "已打开桌宠计算器": "Opened Rainling calculator",
  "系统未提供电量": "Battery status unavailable",
  "无障碍服务未确认翻页": "Scroll not confirmed",
  "电脑助手未响应，请检查调试连接": "Check the desktop helper connection",
  "设备未返回操作结果。": "No response from device.",
  "设备操作失败，请在「设备」检查连接状态。": "Action failed. Check Device for connection details.",
  "没有收到有效回复，请检查网络或模型设置。": "No valid reply. Check the network and model settings.",
  "Luna 暂时无法连接。请检查电脑上的调试连接和 Codex 登录状态。": "Check the Luna connection and Codex sign-in on your computer.",
  "请检查密钥、模型权限和服务可用地区。": "Check your key, model access and region.",
  "请检查余额、额度，或稍后再发。": "Check your balance or quota, or try later.",
  "请检查模型名和聊天接口兼容性。": "Check the model name and chat endpoint.",
  "服务暂时不可用，请稍后重试。": "Service unavailable. Try again later.",
  "霜星": "Frost",
  "蓝汐": "Tide",
  "唐舞麟": "Tang Wulin",
  "古月娜": "Gu Yuena",
  "克莱恩": "Klein",
  "奥黛丽": "Audrey",
  "伦纳德": "Leonard",
  "梅迪奇": "Medici",
  "阿蒙": "Amon",
  "古月": "Gu Yue"
}
const dialogue:string[][]=[
  ["Frost","I’m Frost. Want to go for a walk above the clouds?","Easy on the horns. That tickles!","I saved a star for you.","My wings are ready!","You can borrow a wing for a blanket.","Come sit with me. The clouds can wait."],
  ["Tide","I’m Tide. Want to hear a secret from the sea?","There’s a sea breeze in this shell.","Catch those bubbles!","I brought a slice of blueberry cake.","Let the waves sing you to sleep.","I’ll sit with you. Listen to the waves."],
  ["Tang Wulin","Perfect timing! Dinner’s on me once I finish this forging job.","I told him I was hungry. Was that too quick?","One lollipop for Na’er. Better get two.","Shh. Hear how the metal sounds different now?","Let’s get some sleep. We can train tomorrow.","A tired arm misses the mark. Rest a little. We’ll figure out the hard part together."],
  ["Gu Yuena","You’re here. Walk with me for a while.","Feel that breeze? I asked it to slow down.","A little light is enough.","I wonder if Wulin has had dinner.","Sleep well. I’ll quiet the wind.","You don’t have to choose everything today."],
  ["Klein","Good to see you. Will you have tea?","I wonder if that’s a reimbursable expense.","Melissa would have noticed that immediately.","A coincidence? Let’s check the dates.","Good night. The case can wait.","Let’s take one thing at a time. What do we know for certain?"],
  ["Audrey","What a lovely surprise. How have you been?","Susie noticed you first!","You smiled just then. What were you thinking of?","I’ll keep that between us.","Sweet dreams. Susie’s already asleep.","Would you like me to listen, or would you prefer some quiet company?"],
  ["Leonard","Surprise. It’s my turn to greet visitors today.","Rozanne told you about the stairs, didn’t she?","I bet Klein’s wondering about me too.","It’s a lovely poem. Someone else wrote it.","I’m on watch. Get some sleep.","You don’t have to talk. I’m on night duty anyway."],
  ["Medici","Well? Let’s hear what you’ve got.","Name your price. I’ll laugh afterwards.","You almost hid that smirk.","I misjudged you. Now this is interesting.","Get some rest. Even a good army needs it.","Regroup first. Then we’ll find the weak spot."],
  ["Amon","There you are. Shall we try a little experiment?","You checked my right eye first. Interesting.","A raven? Where?","You’re quite sure that was me?","Sleep well. I’ll leave your dreams alone.","Why borrow tomorrow’s worries? I’m listening."],
  ["Gu Yue","I’m heading to class. Come with me?","Wulin forgot to eat again, didn’t he?","Hold still. I’ll keep the wind off you.","Xie Xie talks too much.","Good night. I’ll keep the wind off you.","Sit with me. You can tell me when you’re ready."]
]
const questions:string[][]=[
  ["千锻要敲一千下吗？","A thousand strikes to forge it?","Count the changes in the metal, not the blows. Listen to that ring!"],
  ["金光是怎么来的？","Where did Goldlight come from?","I saved up for my first spirit soul. We had a rough start, but look at him now."],
  ["你在哪里找到娜儿的？","Where did you find Na’er?","On the streets of Glorybound City. She was hungry, so I brought her home."],
  ["古月怎么了？","What about Gu Yue?","When she’s watching my back, I can put everything I have into the next strike."],
  ["谁教你锻造的？","Who taught you to forge?","Mang Tian. He taught me to listen before I picked up the hammer."],
  ["班长有好处吗？","Any perks to being class president?","I get first pick of the hardest jobs. That counts, right?"],
  ["想家了吗？","Do you miss home?","Yes. I miss counting out my earnings and saving enough for a treat for Na’er."],
  ["古月和娜儿呢？","Gu Yue and Na’er?","We lived separate lives. I still remember the home Na’er loved."],
  ["那场赌约谁赢了？","Who won the bet?","Na’er conceded. But Wulin never gave up on his little sister."],
  ["万兽台会变成什么？","What will the Beast Platform become?","I want a place where young soul beasts can grow up safely."],
  ["为什么要降价？","Why cut prices?","We need stronger soul masters quickly. Convincing the Tower will take some work."],
  ["你想对舞麟说什么？","What would you tell Wulin?","Come back safely. There are things I can’t decide for both of us."],
  ["还记得那颗糖吗？","Remember that candy?","Yes. What I remember most is having someone to walk home with."],
  ["你会控制风吗？","Can you control wind?","Give me a leaf. I’ll show you how little wind it takes to hold it up."],
  ["占卜准吗？","Is divination reliable?","A useful clue, certainly. I’d still check the facts before acting on it."],
  ["占一次要多少钱？","What does a reading cost?","Tell me what you want to know first. Then we can settle on a fair fee."],
  ["灵摆怎么用？","How does a pendulum work?","The question needs to be precise. An ambiguous question gives a remarkably unhelpful answer."],
  ["家里谁管钱？","Who handles the money?","Melissa keeps a close eye on the household budget. Quite rightly, too."],
  ["能报销吗？","Can I claim expenses?","Keep the receipt. I’ve found it does wonders for a reimbursement request."],
  ["伦纳德可靠吗？","Can you count on Leonard?","In a crisis, yes. For a plain answer about his secrets, I’d temper my expectations."],
  ["有人打听你的秘密？","Someone asking about your secrets?","I’d like to know who’s asking, and what they already know."],
  ["苏茜在做什么？","What is Susie doing?","She looks asleep. I suspect she’s noticed far more than I have."],
  ["你会读心吗？","Can you read minds?","I pay attention to what people do. I can still be wrong, of course."],
  ["谁来当侦探？","Who gets to be the detective?","Susie would be wonderful. People rarely think to hide things from a dog."],
  ["第一次还价紧张吗？","Nervous about bargaining?","Very! I had to keep myself from agreeing to the first price."],
  ["苏茜会说话吗？","Can Susie talk?","She can. She also knows exactly when silence is more useful."],
  ["舞会上看什么？","What do you watch at a ball?","The little changes in expression just after someone stops smiling."],
  ["怎么保守秘密？","How do you keep a secret?","I try to notice when my curiosity is about to become someone else’s discomfort."],
  ["你会写诗吗？","Do you write poetry?","I’m rather good at finding the right poem. Writing one is another matter."],
  ["克莱恩很特别吗？","Is Klein special?","He noticed I was keeping something back. Funny, I was thinking the same about him."],
  ["楼梯上出了什么事？","What happened on the stairs?","Did Rozanne tell you that story? I’d like to hear her version first."],
  ["济贫院里看见了什么？","What did you see at the workhouse?","People who needed more than a pretty verse. Some things are hard to put into words."],
  ["队长还好吗？","How is the captain?","I still remember waiting at his door in case he’d forgotten to tell me something."],
  ["罗珊说你什么了？","What did Rozanne say?","I’m sure she’s left out the part where I was being perfectly reasonable."],
  ["能问你的秘密吗？","May I ask about your secret?","You may ask. I reserve the right to change the subject."],
  ["为什么要挑衅？","Why provoke people?","Angry opponents tend to show me precisely where to strike."],
  ["谁是小乌鸦？","Who’s the little raven?","Amon. I knew him before that monocle became a habit."],
  ["战争之红是什么？","What is Red of War?","A bond that lets us share strength. I hardly need to send a messenger to each of them."],
  ["你信奉谁？","Whom do you worship?","The ancient sun god. Did you expect a different answer?"],
  ["乌洛琉斯好相处吗？","Is Ouroboros easy to get along with?","If you’re looking for lively conversation, you’ve picked the wrong angel."],
  ["开会也翘着脚吗？","Feet up at meetings too?","What else is that perfectly good table edge for?"],
  ["你也会被骗吗？","Can you be tricked?","Of course. Go on, surprise me."],
  ["眼镜戴在哪边？","Which eye gets the monocle?","The right. You’ve been watching very closely."],
  ["那只乌鸦是你吗？","Was that raven you?","Which one? You’ll have to be more specific."],
  ["哪个才是本体？","Which is the original?","Would you trust the answer if I told you?"],
  ["为什么给他机会？","Why give him a chance?","A choice is so much more interesting when the other person thinks it’s theirs."],
  ["灯笼从哪里来？","Where did the lantern come from?","A little light is useful in the Forsaken Land of the Gods. Especially if someone follows it."],
  ["什么是错误？","What is an Error?","A rule that works exactly as written can still leave a rather interesting loophole."],
  ["你想要源堡？","Do you want Sefirah Castle?","Wouldn’t you be curious about the view from up there?"],
  ["你喜欢舞麟吗？","Do you love Wulin?","I do. He’s usually the last to notice when I’m looking at him."],
  ["还记得那个包子吗？","Remember the bun?","I remember who offered it to me. That matters more than the bun."],
  ["能给我看雪吗？","Can you show me snow?","Hold out your hand. I’ll cool the air just above your palm."],
  ["零班是什么样？","What was Class Zero like?","Teacher Wu was strict. Xie Xie still found time to talk."],
  ["为什么去传灵塔？","Why join the Spirit Pagoda?","I had my own reasons. There were things I needed to learn there."],
  ["怎么和班长配合？","How do you fight alongside Wulin?","He goes in first. I watch his blind side. We rarely need to say a word."],
  ["谢邂又说什么了？","What did Xie Xie say now?","Ask him. Let’s see if he dares repeat it in front of me."]
]

export function englishTopic(text:string):string {
  const found=questions.find((pair:string[])=>pair[0]===text)
  return found?found[1]:text
}
export function topicSource(text:string):string {
  const found=questions.find((pair:string[])=>pair[1]===text)
  return found?found[0]:text
}
export function enGreeting(id:number):string {return dialogue[id][1]}
export function enTap(id:number,k:number):string {return dialogue[id][2+k%3]}
export function enReply(id:number,text:string,k:number):string {
  const line=text.trim().toLowerCase()
  const voice=dialogue[id]
  if(/^(who are you|what.s your name|你是谁|你叫什么)/.test(line))return 'I’m '+voice[0]+'. '+voice[1]
  if(/^(hi|hello|hey|good morning|你好)[!.。！]*$/.test(line))return voice[1]
  if(/good ?night|sleepy|bedtime|晚安|困了/.test(line))return '[rest]'+voice[5]
  if(/sad|tired|upset|stressed|难过|伤心|累/.test(line))return voice[6]
  if(id<2)return enTap(id,k)
  const item=questions.slice((id-2)*7,(id-1)*7).find((pair:string[])=>pair[0]===text||pair[1].toLowerCase()===line)
  return item?item[2]:enTap(id,k)
}
export function speechRule(english:boolean):string {
  if(english)return ' Reply in natural English, even if the background, conversation history or latest prompt is Chinese. Keep the character’s individual voice and relationships. Use English names (Frost, Tide, Tang Wulin, Gu Yuena, Klein, Audrey, Leonard, Medici, Amon, Gu Yue) and keep any required control tags unchanged.'
  return ' 用自然的普通话交流。中文不用儿化音，不模仿旧消息的儿化习惯。说“这里、哪里、现在、稍等、一起”。保留娜儿等专名和有实际含义的字。'
}
// Limit normalization to colloquial forms, never a blanket removal of 儿.
export function cleanSpeech(line:string):string {
  return line.replace(/这会儿(?!童|子|女|科|歌|戏|茶|媳)/g,'现在').replace(/那会儿(?!童|子|女|科|歌|戏|茶|媳)/g,'那时').replace(/哪会儿(?!童|子|女|科|歌|戏|茶|媳)/g,'什么时候')
    .replace(/一会儿(?!童|子|女|科|歌|戏|茶|媳)/g,'一会')
    .replace(/歇会儿/g,'歇一下').replace(/等会儿/g,'稍等').replace(/待会儿/g,'稍后').replace(/一小会儿/g,'一小会')
    .replace(/(这|那|哪)儿(?!童|子|女|科|歌|戏|茶|媳)/g,'$1里')
    .replace(/一块儿(?!童|子|女|科|歌|戏|茶|媳)/g,'一起').replace(/挨个儿/g,'逐个')
    .replace(/(一点|有点|点|没事|小事|活|使劲|玩|一阵|一半|聊天|门口|里边|旁边|这边|那边|哪边|有空|心眼|出门|味|小心|慢点|快点|干嘛|没准|有趣|有事)儿(?!童|子|女|科|歌|戏|茶|媳|孙|时|化|音|郎|辈)/g,'$1')
}
export function englishCommand(text:string):string {
  const line=text.toLowerCase().trim().replace(/^please\s+/,'').replace(/[!.]+$/,'')
  const commands:Record<string,string>={'open calculator':'calculator','open clock':'clock','open calendar':'calendar','open settings':'settings','open files':'filemanager','open browser':'browser','open notes':'notepad','check battery':'battery','go home':'home','go back':'back','scroll up':'up','scroll down':'down'}
  return Object.keys(commands).includes(line)?commands[line]:''
}
export function tr(text:string,en:boolean):string {
  if(!en||!text||!/[一-龥]/.test(text))return text
  if(labels[text])return labels[text]
  if(text.startsWith('透明桌宠未能开启'))return 'Could not start the pet. Check overlay permissions.'
  if(text.includes('仅统计本机 Rainling'))return 'Estimates for DeepSeek and OpenAI on this device since tracking began, using Beijing time and standard text rates. CNY and USD are separate. Input includes cached tokens. Missing cache details count as misses. Unknown rates and missing usage are excluded, as are offline replies, Luna and local commands. Check your provider’s bill for final charges.'
  if(text.includes('每次相遇')&&text.includes('90 秒'))return (text.includes('离线')?'Offline encounters are silent. ':text.includes('失败')?'Last request failed. Check model settings. ':'')+'Each encounter uses 2 calls, or 4 for Wulin and Gu Yue. Continuous mode is on by default. Automatic encounters have no limit and are at least 90 seconds apart. API fees apply. Turn it off for a limit of four. Manual encounters are separate. Sharing includes your chats. Turning it off clears shared context.'
  if(text.includes('发送时会将消息'))return 'Your message and the last five exchanges go to the provider. Charges may apply. '+(text.includes('加密')?'The key is encrypted on this device only.':'The key lasts for this session only.')
  if(text.startsWith('空闲 2 分钟'))return text.replace(/^.*已用 /,'After 2 idle minutes, at least 15 min apart. Calls used ').replace(' 次。会消耗额度。','/4. Charges may apply.')
  if(text.startsWith('电脑助手  ·'))return 'Helper '+(text.includes('在线')?'online':'offline')+' · Scroll '+(text.endsWith('已连接')?'on':'off')
  if(text.includes('的表达偏好'))return tr(text.split('的表达偏好')[0],true)+' · Speaking style'
  if(text.includes('、'))return text.split('、').map((word:string)=>tr(word,true)).join(', ')
  if(text.startsWith('API 费用'))return 'API costs · '+tr(text.slice(text.indexOf('·')+1).replace('预估','').trim(),true)+' estimate'
  if(text.startsWith('无障碍导航'))return 'Accessibility · '+(text.includes('已连接')?'On':'Off')
  if(text.startsWith('请求失败'))return 'Request failed '+text.slice(4,text.indexOf('。')).replace('（','(').replace('）',')')+'. '+tr(text.slice(text.indexOf('。')+1),true)
  if(text.startsWith('已')&&labels[text.slice(1)])return 'Done · '+labels[text.slice(1)]
  if(text.startsWith('当前电量'))return text.replace('当前电量','Battery')
  if(text.includes('需要连接电脑助手')||text.includes('需要启用桌宠翻页'))return 'Connect the desktop helper or enable the scroll service.'
  if(text.startsWith('未能')&&text.includes('权限'))return 'Check the app installation and launch permissions.'
  if(text.includes(' 次'))return text.replace('本次已用 ','Calls ').replace(' 次请求缺少缓存明细。',' calls without cache data.').replace(' 次未计价',' unpriced').replace(' 次失败',' failed').replace(' 次 ·',' calls ·').replace(' 次','')
  return text.replace(/^共 (\d+) 位$/,'$1 pets').replace('一起散步 · ','Walking · ').replace('间隔 ','Rest ').replace('当前休息 ','Rest ').replace('等待下次 AI 回复，暂用 ','Until AI replies, ').replace(' 秒',' s').replace(' · 点我玩',' · Tap to play').replace('已标 ','Points ').replace('鲸鱼娘 · 蓝汐','Tide').replace('龙娘 · 霜星','Frost').replace('内置形象','Default').replace('自定义图集','Custom')
}
