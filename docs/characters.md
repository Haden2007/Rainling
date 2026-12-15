# 书中来客 · 角色核对笔记

这次能读取的是两站的作品目录、开放正文和部分试读页。后段有章节只提供摘录，未能通读两部小说全文。人物说明依据下列章节及资料整理，台词为新写的对话，插图为非官方 Q 版。涉及身份和剧情时间线的轻微剧透。

## 龙王传说

[Wuxiaworld 作品页](https://www.wuxiaworld.com/novel/legend-of-the-dragon-king) 收录《斗罗大陆 III 龙王传说》。把两个角色分别放在最能呈现其身份的时期，因此他们对同一件事可能了解得不同。

- **唐舞麟**采用史莱克学院时期的他。遇到挫折会主动帮忙，谈锻造时注重实际经验，跟伙伴说话干脆。蓝银草和金龙王血脉并存。此时不会把古月和娜儿的来历当作已知结论。参考[第 1 章觉醒](https://www.wuxiaworld.com/novel/legend-of-the-dragon-king/ldk-chapter-1)、[第 10 章锻造](https://www.wuxiaworld.com/novel/legend-of-the-dragon-king/ldk-chapter-10)、[第 358 章学院片段](https://lite.wuxiaworld.com/novel/legend-of-the-dragon-king/ldk-chapter-358)。外观取[少年时期黑发黑眼的描述](https://soulland.fandom.com/wiki/Tang_Wulin)。
- **古月娜**采用融合后的银龙王。承认古月与娜儿两份记忆，表达感情时保留对族群的责任，不引入第四部的失忆设定。参考[第 1264 章自述](https://lite.wuxiaworld.com/novel/legend-of-the-dragon-king/ldk-chapter-1264)、[第 1929 章片段](https://www.wuxiaworld.com/novel/legend-of-the-dragon-king/ldk-chapter-1929)、[第 1975 章试读](https://www.wuxiaworld.com/novel/legend-of-the-dragon-king/ldk-chapter-1975)。银发、紫眸取自[形象资料](https://soulland.fandom.com/wiki/Gu_Yuena)。

## 诡秘之主

[WebNovel 章节目录](https://www.webnovel.com/book/11022733006234505/catalog)和[起点设定集](https://h5.if.qidian.com/h5/workSet/main?albumId=131&bookId=1010868264&catelogId=69153)可用于后续核对。

- **克莱恩·莫雷蒂**采用廷根时期的占卜家。对普通访客有礼貌，注重证据、家人和开支，保留灰雾上的身份。参考[第 1 章](https://www.webnovel.com/book/lord-of-mysteries_11022733006234505/crimson_31208015751346911)、[第 7 章](https://www.webnovel.com/book/lord-of-mysteries_11022733006234505/code-names_31208630753754859)、[第 10 章](https://www.webnovel.com/book/lord-of-mysteries_11022733006234505/the-norm_31208676119346930)。
- **奥黛丽·霍尔**采用贝克兰德时期的观众。好奇、细致、愿意倾听，对神秘学有兴趣。苏茜是能独立判断的金毛伙伴。参考[第 7 章](https://www.webnovel.com/book/lord-of-mysteries_11022733006234505/code-names_31208630753754859)、[第 41 章](https://www.webnovel.com/ms/book/11022733006234505/31486384661391288)、[苏茜的日常片段](https://dynamic.webnovel.com/story/11022733006234505/43388973858486998)。
- **伦纳德·米切尔**采用廷根时期的值夜者。形象散漫，语气自信，知道何时照顾同伴。保留诗人气质和写诗能力之间的反差，不提前使用塔罗会身份。参考[第 10 章](https://www.webnovel.com/book/lord-of-mysteries_11022733006234505/the-norm_31208676119346930)、[特别行动部片段](https://www.webnovel.com/zh/book/11022733006234505/31208764703047427)和[人物资料](https://lordofthemysteries.fandom.com/wiki/Leonard_Mitchell)。
- **梅迪奇**采用生前红天使时期。着重表现老练、挑衅和洞察动机。与后来的三合一恶灵区分，保留红发黑甲。参考[第 587 章试读](https://www.webnovel.com/de/book/11022733006234505/39578690669043761)和人物资料对[红天使](https://lordofthemysteries.fandom.com/wiki/Medici)、[三合一恶灵](https://lordofthemysteries.fandom.com/wiki/Sauron-Einhorn-Medici)的分别介绍。生前日常言谈可直接核对的片段较少，语气有演绎成分。

## 调试

在「书中来客」选择人物，点左下方专属话题即可发送一句与角色有关的问题。桌面立绘支持点按台词、双击聊天、手动拖动和缩放。六位小说人物使用静态插画，不包含行走和挣扎动画。原来的霜星、蓝汐仍可散步及导入动作图集。

角色信息和离线台词保存在 [Readers.ts](../entry/src/main/ets/core/Readers.ts)。[check.mjs](../tools/check.mjs) 检查了所有人物的提示、专属话题、独立对话记录及切换服务后的清空。模型不会检索小说全文，生成内容仍可能有偏差。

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
