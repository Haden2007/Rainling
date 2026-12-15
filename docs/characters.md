# 书中来客 · 角色核对笔记

1.6.0 按用户提供的两本 EPUB 的阅读顺序在本机解析并检索正文，重点阅读人物出场、相关对话和后文回忆。没有逐字精读全部章节。下列章号按提供的中文版标注，《诡秘之主》每部重新计数。涉及身份和情节剧透。

角色共享原作背景，各人只知道自己当时能知道的事。例如，唐舞麟与古月娜不在同一时期，问他们娜儿是谁，回答会不同。访客不会自动被认作书中人物。点按、问候和话题回答均为原创演绎，插图为非官方 Q 版。部分日常对话为假想场景。

## 龙王传说

| 人物与时间 | 重点对照章节 | 对话中的处理 |
| --- | --- | --- |
| 唐舞麟，外院与娜儿重逢后 | 9–13、19–23、26–28、283–285、359、397、427、490–491、499、505、508 | 区分入门计数与千锻升华。记得金光得名，能分清邙天、慕辰和震华。肯替同学揽活，也会想着省钱。对娜儿的感情是兄妹之情，此时还不知道她与古月的关系。 |
| 古月娜，初掌传灵塔 | 12、767–769、1266、1519–1520、1795、1805–1806、1819–1820 | 分清古月、娜儿各自的经历。娜儿认输，古月却未能证明舞麟会放弃妹妹。谈到万兽台会说起魂兽栖息地，谈到降价则考虑军团损失和联邦的态度。 |

## 诡秘之主

| 人物与时间 | 重点对照章节 | 对话中的处理 |
| --- | --- | --- |
| 克莱恩，第一部第126章后、晋升前 | 第一部 40、48、56、62、76、99、101、115、121、126 | 黄水晶灵摆、八便士定价、任务报销、家人和队友各自有对应话题。能谈解读的局限，隐去灰雾之上的另一重身份。 |
| 奥黛丽，第一部刚学会还价 | 第一部 34–35、41、52、92、107、112–114 | 保留初学观察的好奇和藏不住的得意。知道苏茜会说话，对访客只讲普通狗也能做的事。她还没有晋升读心者。 |
| 伦纳德，第一部侧厅谈话之后 | 第一部 17、21、42–43、73、118–121 | 区分初成不眠者的旧事和现阶段的午夜诗人。他懂挑诗和诵诗，容得下同伴有秘密，也记得济贫院里人们的难处。 |
| 梅迪奇，第四纪所罗门帝国时期 | 第四部 202、210，第五部 18、119、171，第六部 15，第七部 10，第八部 6 | 以壁画、所罗门帝国的回忆及战争之红军团的历史投影定位生前的梅迪奇。后世三合一恶灵的对白只辅助判断语气与旧事，不视为他当时已经历的剧情。小乌鸦专指阿蒙。 |

## 使用与检查

首页点「书中来客」，选人后点「换个问题」轮换该角色的七个话题。点问题直接发送，联网时使用所选模型额度。可在聊天框追问「然后呢」。桌宠支持点按台词、双击聊天、长按拖动和缩放。

## 1.9.0 九位角色与三套服装

九位内置角色走路时面向前方，左右步态各有 16 帧，待机与慢走均会眨眼。首次单击霜星托起弯月，蓝汐捧起贝壳，唐舞麟托起蓝银草。唐舞麟在「书中来客」中选中后，点首页「换装」，可选择经典白衣、史莱克校服和红围巾，设置在本机保存。三套衣服均为普通双手，无金龙爪。手动导入的第三方图集仍使用自己的动作。

唐舞麟造型参考[白金红边制服](https://www.pinterest.com/pin/tang-wulin-soul-land-3--593490057157033143/)、[白黄校服与领带](https://k.sina.cn/article_6101748127_16bb1499f02701337a.html)、[史莱克绿白制服](https://k.sina.cn/article_6501902163_1838b275300100rd6p.html?from=edu)和[白外套红围巾](https://www.sohu.com/picture/321599029)。按原有身形重新绘制，配色和服装细节为桌宠改编。

用 Node 24 在工程根目录运行 `npm ci --prefix tools/animation`，然后 `node tools/animation/render.mjs`。画面源文件在 tools/animation/art。侧面步态用独立的大腿、小腿、鞋底和手臂，按移动距离播放。图集每格 256 像素，8 列 16 行。0–7 为待机，8–23 向右走，24–79 为互动，80–95 向左走，96–127 为两个方向的闭眼步态。阿蒙单独使用背向单片眼镜的一侧。运行 `node tools/animation/preview.mjs` 验证透明区域、鞋底和闭眼帧并输出两份预览。完整仓库运行 `node android/sync.mjs` 同步，再运行 `node android/check.mjs`。旧版的单人生成参数和帧数仅适用于对应历史版本。

## 1.8.0 阿蒙

时间限定为用户所给《诡秘之主》第六部第十章末。核对了第五部第五十八至六十章的单片眼镜、尖顶软帽和黑袍，第六部第一至二章的欺诈与交易、第四至七章的逃跑机会、兽皮灯笼、右眼镜片和魔术师习惯，以及第九至十章与克莱恩的试探。台词与追问为原创演绎，搬走房间的规则游戏、扶镜时出现的倒转钟盘为桌宠设计。

新增 `amon.png` 作为独立立绘，沿用 `guest_6.webp` 动作图集命名方式。向左走时倒序使用步态帧，保持右眼镜片的位置不变。首次单击抬手扶镜。运行 `node tools/animation/render.mjs --amon` 可单独重绘阿蒙的图集，`node tools/animation/preview.mjs --amon` 检查七人共 560 帧并生成[阿蒙预览](amon.gif)。

## 1.7.0 角色动画

六人共用动作时序，分别对原图的头、手臂、衣摆、腿和道具分层。每人的透明 WebP 图集共 8 列 10 行，每格 256 像素。从上到下是待机、两行慢走、挥手、爱心、伸懒腰、打盹、欢呼、提起挣扎和专属动作。步态按移动距离推进。单击从专属动作开始，之后轮换五种互动。回复动作由本地关键词匹配，不增加模型调用。

| 来客 | 专属动作 |
| --- | --- |
| 唐舞麟 | 亮出金色龙鳞，蓝银草摆动 |
| 古月娜 | 掌心托起紫晶 |
| 克莱恩 | 摇动灵摆 |
| 奥黛丽 | 苏茜在裙边跳起 |
| 伦纳德 | 书页上方飘起羽毛 |
| 梅迪奇 | 展翅，火星升起 |

从鸿蒙工程根目录运行 `npm ci --prefix tools/animation` 安装绘制依赖。运行 `node tools/animation/render.mjs` 生成图集与分帧图，运行 `node tools/animation/preview.mjs` 检查各帧透明区域并生成预览动图。完整双端仓库中运行 `node android/sync.mjs` 同步安卓资源。

[Readers.ts](../entry/src/main/ets/core/Readers.ts) 保存六人设定、三十句点按台词、四十二组问答与追问。在线聊天按当前角色和问题选取参考内容，离线使用本地规则。角色切换时分开保留本次会话。切换服务或关闭应用进程后清空。电子书没有打包，也没有上传给模型。生成式回答仍可能有偏差。

[check.mjs](../tools/check.mjs) 检查话题、追问、称谓、时间边界、独立对话记录和主动陪伴提示。

## 静态角色图

使用内置 imagegen 生成 [bookplate.png](../entry/src/main/resources/base/media/bookplate.png)。以下为生成提示词。

A single illustrated bookplate for a Chinese fantasy novel character directory, an exactly aligned THREE-column TWO-row rectangular grid of SIX distinct separate full-body miniature chibi character illustrations, transparent background. Canvas landscape 3:2. Each subject fully contained in their equal square cell, centered at x=1/6, 1/2, 5/6 of total width and y=1/4 or 3/4 of total height. No panels or captions, absolutely no typography, no letters, no outlines around cells, no borders. Leave 8 percent clear padding inside each square, never touch edges. Exquisite consistent premium anime illustration of tiny collectible chibis, two-and-a-half heads tall, crisp confident colored ink lines, velvety shading, lively glossy eyes with starry catchlights, detailed silk folds, glints of colored enamel. All six are different adult characters in static portrait poses, no action sequence. 
Top left: Tang Wulin 唐舞麟 from Soul Land III, black fluffy short layered hair, large black eyes and kind eager smile, teal navy and gold ornate Chinese fantasy academy tunic and boots, one glittering gold dragon-scaled right gauntlet and a small blue-gold leafy vine.
Top center: Gu Yuena 古月娜, the Silver Dragon King from Soul Land III, cascading very long silver-white hair, luminous amethyst violet eyes, composed slightly aloof expression, silver scale diadem and pearl-white and lilac layered high-neck fantasy gown with silver filigree and a floating tiny violet crystal above her palm. 
Top right: Klein Moretti 克莱恩 of Lord of the Mysteries, black hair, warm brown eyes, elegant tall black top hat with a black silk band, Victorian black gentleman's suit, white shirt black tie waistcoat with golden watch chain, holding a delicate gold pendulum, modest knowing smile. 
Bottom left: Audrey Hall 奥黛丽 of Lord of the Mysteries, long wavy golden blonde hair with emerald ribbon, bright green emerald eyes, aristocratic pastel mint green Victorian ball gown, pearl necklace, a tiny golden retriever dog beside her hem. 
Bottom center: Leonard Mitchell 伦纳德 of Lord of the Mysteries, very handsome young man in a loose open-collared white shirt, dark unbuttoned charcoal Victorian waistcoat and black trousers, slightly long tousled raven-black hair, emerald GREEN eyes, laid-back wry half smile, one hand in pocket other holding a tiny book, NO hat.
Bottom right: Medici 梅迪奇, the Red Angel of Lord of the Mysteries, proud fierce beautiful man with long tousled flame red hair and cocky mocking grin, stylized small flame-like banner sigil at his brow, elaborate black full plate armor with crimson enamel, short crimson mantle, two small dark red feathered wings folded closely in behind him. No helmet. No weapons. No blood. 
All feet fully visible, unified color grading and linework, equal figure heights and scale, plenty of empty transparent separation.
