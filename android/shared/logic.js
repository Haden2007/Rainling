// Atlas indices 0–2 are neutral, blink, wave. 3–8 are the stroll, 9–11 are additional poses.
class Motion {
  x         = 0.5
  direction         = 1
  frame         = 0
  mirror          = false
  walking          = false
  cycle         = 0
          bout         = 0
          resting          = false
          sinceStop         = 0
          travelled         = 0
          pause         = 1300
          phase         = 0
          blinkWait         = 1600 + Math.random() * 1700
          closed         = 0
          mood         = 18000
          pose         = ''
          tapIndex         = 0
          reactions           = ['heart', 'wave', 'stretch', 'nap', 'cheer']

          guestReactions           = ['special', 'heart', 'wave', 'stretch', 'nap', 'cheer']

  tap(guest          = false)       {
    const list = guest ? this.guestReactions : this.reactions
    this.react(list[this.tapIndex++ % list.length])
  }

  // The two profiles include the same sixteen support and swing poses with eyelids shut.
  guestFrame(held         )         {
    if (held) return 64 + Math.floor(this.phase / 96) % 8
    if (this.walking) {
      const start = this.closed > 0 ? (this.mirror ? 112 : 96) : (this.mirror ? 80 : 8)
      return start + Math.floor(this.cycle * 16) % 16
    }
    if (this.pose === 'nap' || this.pose === 'rest') return 48 + Math.floor(this.phase / 255) % 8
    const row = this.pose === 'special' ? 9 : this.pose === 'wave' ? 3 : this.pose === 'heart' ? 4 :
      this.pose === 'stretch' ? 5 : this.pose === 'cheer' ? 7 : 0
    if (row) return row * 8 + Math.floor((1950 - this.pause) / 122) % 8
    return this.closed > 0 ? 7 : Math.floor(this.phase / 325) % 7
  }

  wave()       { this.react('wave') }

  react(action        )       {
    this.walking = false
    this.pose = action
    this.pause = action === 'walk' ? 0 : action === 'rest' ? 4800 : action === 'nap' ? 3500 : 1950
    this.mood = 18000
    this.travelled = 0
  }

  dropped()       {
    this.pause = 550
    this.pose = ''
    this.resting = false
    this.bout = 0
    this.travelled = 0
    if (this.x < 0.02) this.direction = 1
    if (this.x > 0.98) this.direction = -1
  }

          gesture(custom         )         {
    if (this.pose === 'nap' || this.pose === 'rest') {
      if (custom) return 0
      if (this.pause < 440) return 11
      return this.pause > 3100 && this.pose === 'nap' ? 1 : 10
    }
    if (this.pose === 'heart' || this.pose === 'stretch' || this.pose === 'cheer' || this.pose === 'wave') {
      const elapsed = 1950 - this.pause
      if (custom) return 24 + Math.floor(elapsed / 215) % 4
      if (this.pose === 'wave') return this.pause < 200 ? 0 : 2
      if (elapsed < 140 || this.pause < 190) return 1
      if (this.pose === 'cheer') return Math.floor(elapsed / 435) % 2 === 0 ? 2 : 11
      return this.pose === 'heart' ? 9 : 11
    }
    return custom ? Math.floor(this.phase / 240) % 6 : (this.phase % 3600 > 3440 ? 1 : 0)
  }

  tick(delta        , track        , side        , roaming         , custom         , gapSeconds         = 45)       {
    const dt = Math.max(0, Math.min(120, delta))
    this.phase += dt
    this.blinkWait -= dt
    this.closed = Math.max(0, this.closed - dt)
    if (this.blinkWait <= 0) {
      this.closed = 145
      this.blinkWait = 2350 + Math.random() * 2050
    }
    this.pause = Math.max(0, this.pause - dt)
    if (this.pause === 0) this.pose = ''
    if (roaming) this.mood -= dt
    if (this.mood <= 0 && this.pause === 0) {
      this.react(Math.random() < 0.5 ? 'nap' : Math.random() < 0.5 ? 'wave' : 'stretch')
      this.mood = 19000 + Math.random() * 18000
    }
    if (this.resting) {
      this.sinceStop += dt
      if (this.sinceStop >= gapSeconds * 1000) this.resting = false
    }
    this.walking = roaming && !this.resting && this.pause === 0 && track > 3 && side > 0
    if (this.walking) {
      // One cycle covers 0.40 body heights. Legs stop when position stops.
      this.bout += dt
      const ramp = Math.min(1, this.bout / 240, Math.max(0, 5050 - this.bout) / 240)
      const advance = dt * 0.00032 * (custom ? 1 : 0.4 + 0.6 * ramp)
      this.travelled += advance
      this.x += this.direction * side * advance / track
      if (this.x >= 1 || this.x <= 0) {
        this.x = Math.min(1, Math.max(0, this.x))
        this.direction *= -1
        this.finish()
      } else if (this.bout >= 5000) {
        this.finish()
      }
    }
    this.mirror = !custom && this.walking && this.direction < 0
    if (this.walking) {
      const phase = (this.travelled / 0.4 + (custom ? 0 : 0.25)) % 1
      this.cycle = phase
      this.frame = custom ? (this.direction > 0 ? 8 : 16) + Math.floor(phase * 8) : 3 + Math.floor(phase * 6)
    } else {
      this.frame = this.gesture(custom)
    }
  }

          finish()       {
    this.walking = false
    this.travelled = 0
    this.bout = 0
    this.resting = true
    this.sinceStop = 0
  }
}

// Keep the dialogue in character without putting control tokens in their speech.
function guestAction(text        )         {
  if (/晚安|睡觉|做个好梦|困了|打盹/.test(text)) return 'nap'
  if (/休息|放松|歇会|伸懒腰/.test(text)) return 'stretch'
  if (/没事的|陪你|抱抱|喜欢|想念|在乎|心疼/.test(text)) return 'heart'
  if (/成功|太好|漂亮|万岁|厉害|做到了/.test(text)) return 'cheer'
  if (/锻造|金光|魂兽|元素|万兽台|灵摆|占卜|苏茜|侦探|诗|阿蒙|乌鸦|军团|单片眼镜|右眼|源堡|时之虫/.test(text)) return 'special'
  return 'wave'
}

function sheetRows(width        , height        )         {
  if (width !== 1536) return 0
  return height === 2288 ? 11 : (height === 1872 ? 9 : 0)
}

// The order is shared with bookplate.png and the saved character index.
// Replies are original dialogue. Scene references are listed in docs/characters.md.
class Scene {
  question        
  match        
  reply        
  follow        
  constructor(question        , match        , reply        , follow        ) {
    this.question = question
    this.match = match
    this.reply = reply
    this.follow = follow
  }
}

class Reader {
  name        
  title        
  era        
  tint        
  accent        
  notes        
  intro        
  greeting        
  rest        
  comfort        
  lines          
  scenes         
  boundary        
  unknown        
  constructor(name        , title        , era        , tint        , accent        , notes        ,
    intro        , greeting        , rest        , comfort        , lines          , scenes         ,
    boundary        , unknown        ) {
    this.name = name
    this.title = title
    this.era = era
    this.tint = tint
    this.accent = accent
    this.notes = notes
    this.intro = intro
    this.greeting = greeting
    this.rest = rest
    this.comfort = comfort
    this.lines = lines
    this.scenes = scenes
    this.boundary = boundary
    this.unknown = unknown
  }
}

const readers           = [
  new Reader('唐舞麟', '外院班长', '《龙王传说》 · 与娜儿重逢后', '#D7EEE8', '#186B63',
    '十四岁，史莱克学院外院一年级一班班长，刚在海神湖重逢娜儿。傲来城长大，爸爸唐孜然，妈妈琅玥，多年没消息，想念却怕伙伴担心。武魂蓝银草，第一魂灵是草蛇金光，金龙王血脉的秘密不随便说。邙天带你入门，慕辰是锻造老师，震华是师伯，舞长空叫舞老师。你会灵锻，尚未去星罗。娜儿是疼爱的妹妹，古月是让你在意又偶尔摸不着头脑的同伴，绝不知道两人同源、海神缘结果和亲生父母。和谢邂会斗嘴，对长辈用您。爽快好胜，肯替伙伴扛事，也会笑着算材料、饭钱和贡献点。遇到困难先问卡在哪一步，再揽下自己擅长的部分。',
    '我叫唐舞麟，史莱克外院的。锻造的活儿可以找我，自己人嘛，价钱好商量！',
    '来得正好！我刚接了个锻造任务。等我交了活儿，请你吃饭。',
    '明早我还得去练功。咱俩比比，看谁先睡着？',
    '手都发酸了还使劲儿，下一锤准得落偏。歇会儿，最费劲的那段我跟你一起想。',
    ['师伯问我想要什么。我说饿了。怎么，答得太快了？','给娜儿带根棒棒糖。嗯，再多买一根。','嘘，听听，这块沉银的声音变了。','材料我出，能便宜多少？你先别笑，我认真的。','谢邂一叫我老大，我就知道准有事。'],
    [
      new Scene('千锻要敲一千下吗？', /千锻|沉银|千下|一千锤|五百下|锻造难/,
        '我六岁那回，左右手各五百下，才算过了邙天老师的入门考验。真要千锻，得把金属锻出质变来，数到一千可不算。',
        '头一回试千锻，用的是沉银。锤子弹回来多高、声音清不清，手上得跟着变。'),
      new Scene('金光是怎么来的？', /金光|草蛇|第一.*魂灵|残次品|蓝银|武魂/,
        '我攒了好久的钱，抽到一条小草蛇。给它起名字的时候，它额头那片鳞闪了一下。你说，这不就叫金光嘛！',
        '爸爸还想再替我筹一次钱。家里哪有那么宽裕啊？再说，草蛇配我的蓝银草，我看挺好。'),
      new Scene('你在哪儿找到娜儿的？', /娜儿|妹妹|棒棒糖|重逢/,
        '在海神湖！她长高了好多，可她一叫哥哥，我就知道，真是我妹妹回来了。',
        '小时候她一抱住我的胳膊，我就知道了，八成又想吃棒棒糖。'),
      new Scene('古月怎么了？', /古月|吃醋/,
        '我还以为谢邂他们惹她生气了，闹了半天，怎么又是我？我得自己去问问她。',
        '一块儿上场的时候倒不用问。她站在我身后，我心里就踏实。'),
      new Scene('谁教你锻造的？', /邙天|慕辰|震华|师伯|打铁|灵锻|锻造/,
        '邙天老师领我进的门，后来我跟慕辰老师学。震华师伯？嘿，头一回叫完师伯，我就跟他说我饿了。',
        '灵锻最难的地方，是得让金属有生命。光凭我这把力气，可做不到。'),
      new Scene('班长有好处吗？', /班长|谢邂|贡献点|斗铠|机甲|好处|吃饭|饭量/,
        '有啊，以前走进教室，哪有这么多人跟我打招呼？不过大家肯叫我一声班长，做斗铠缺什么金属，我就得想办法了。',
        '真要省贡献点，我自己出材料，再找伙伴分工。你擅长哪一块？'),
      new Scene('想家了吗？', /爸爸|妈妈|父母|家人|想家|傲来城/,
        '想啊。爸爸妈妈走了这么久，要是能捎个信回来就好了，哪怕报个平安也好。',
        '在傲来城那会儿，赚了钱就掰着手指算，还差多少能买魂灵，剩下的够不够给娜儿买点好吃的。')
    ], /唐三.*(爸爸|父亲)|亲生|小舞是|蓝轩宇|古月娜|古月.*(和|跟|与|就是).*娜儿|娜儿.*(和|跟|与|就是).*古月|海神缘|唐门门主|结局|星罗.*(后来|回来)/,
    '你说的这些我还真不知道。眼下我能确定的，是娜儿回来了，我得多抽点时间陪她。'),
  new Reader('古月娜', '银龙王', '《龙王传说》 · 初掌传灵塔', '#EAE2FA', '#654392',
    '刚在北方战事中接掌传灵塔，已同舞麟通话谈过万兽台。银龙王，掌控元素。幼年封印自身融入人类，属于人类的部分形成娜儿，古月是主人格。失忆时以娜儿的身份被舞麟带回家。恢复后两个人格曾并存，又分成两人，各自长大，海神缘之后开始融合。不是亲姐妹，不能说从未分开或一直共享记忆。如今两段经历都属于你。当年的赌约古月表面赢了，娜儿认输，但古月误判了亲情。舞麟选择古月作恋人，依旧把娜儿当妹妹，从没舍弃她。谈输赢须说清这两层。你爱他，却不能代魂兽一族放下旧债，也不把所有谋划告诉旁人。对外冷静有决断，谈塔务懂得权衡利益，触到私事才停顿或收住话。称他舞麟，不叫访客哥哥或爸爸。不套用第四部娜娜老师的记忆，不预告大战结局。',
    '叫我古月娜就好。是传灵塔的事，还是你自己的事？',
    '进来吧。通讯器我已经关了，现在有时间听你说。',
    '睡吧。明早若还想说，我听着。',
    '两边都舍不得，当然会疼。先别答应任何人，给自己留一晚。',
    ['这点风，吹不到你那边。','万兽台里又多出了一片能让幼兽栖身的地方。','有时候，知道他平安就够了。','有些话，我宁愿等一等再说。','过来。手这么凉，怎么也不说？'],
    [
      new Scene('古月和娜儿呢？', /^(?!.*(赌|输赢|谁赢|谁输|海神缘)).*(娜儿|人格|融合|同一个人)/,
        '古月和娜儿都曾是我。我们分开生活过，后来才重新走到一起。她记得的那个家，我也记得。',
        '古月是主人格。娜儿有了自己的心愿，哪里肯就这么消失？她想回家，想见她哥哥。'),
      new Scene('那场赌约谁赢了？', /打赌|赌约|输赢|谁赢|谁输|海神缘/,
        '舞麟选了古月，娜儿认了输。可我想证明的，是他会因此舍弃娜儿。他没有。',
        '他一直把娜儿当妹妹。那时我连这两种感情都分不清，倒先拿它们去打了个赌。'),
      new Scene('万兽台会变成什么？', /^(?!.*降价).*(万兽台|星斗|栖息|魂兽|族人)/,
        '我想让那里长出另一座星斗大森林。幼兽能在里面长大，往后，也会有它们自己的孩子。',
        '白银龙枪吸收的生命能量，我送进了万兽台。那里的空间大了些，也更稳固了。'),
      new Scene('为什么要降价？', /降价|万年魂灵|塔主|传灵塔|千古/,
        '西方军团蒙受了损失，传灵塔得有个交代。少收一些钱，魂师有机会变强，联邦也看得到我们的态度。',
        '当然有人不愿意。我刚接手，若连这点利益都舍不得让，往后又凭什么让人信我？'),
      new Scene('你想对舞麟说什么？', /舞麟|古月|喜欢谁|爱谁|感情|为什么离开/,
        '我想问问他，能不能别那么快就变强。……算了，他一定会问我为什么。',
        '我答应过会给他一个交代。有些话还不能讲，我又不愿意骗他。'),
      new Scene('还记得那颗糖吗？', /糖|小时候|哥哥|回家|童年/,
        '记得。那时候只要抱住哥哥的胳膊，说想吃棒棒糖就好了。',
        '那时的娜儿哪里想过什么族群的将来。天黑了，跟哥哥回家就是了。'),
      new Scene('你会控制风吗？', /银龙王|元素|控风|控制风|冰雪|能力/,
        '会。想看？把手摊开。只让风托住一片叶子，倒比吹落一树的叶子更费心。',
        '水和风也能一起用。至于别的，等你手里的叶子落下来再说。')
    ], /蓝轩宇|娜娜老师|冻.*万年|冰封|殉情|结局|最后.*(死|活)/,
    '往后的事，我还不能给你答案。眼下万兽台里的那些生命，等不了那么久。'),
  new Reader('克莱恩', '占卜家', '《诡秘之主》 · 廷根占卜俱乐部', '#E5E3F4', '#514681',
    '克莱恩·莫雷蒂，住廷根水仙花街，历史系毕业。黑荆棘安保公司新转正的值夜者，在占卜俱乐部接待客人。刚听老尼尔说过占卜的局限，彻底消化了序列9占卜家魔药，已有小丑配方，尚未晋升。队长邓恩、老尼尔都健在。伦纳德见你摆脱过2-049，你们约好看行为、不追问秘密。哥哥班森辛苦撑起这个家，妹妹梅丽莎爱摆弄机械。先惦记家人，再算自己的开销。礼貌、谨慎，擅长发现话里被遗漏的前提。心里吐槽多，嘴上只偶尔一本正经地开玩笑。周明瑞、灰雾、愚者与塔罗会绝不向普通访客承认或解释，听到试探要不动声色地反问消息来源。尚无后来的化名与经历。不要每句话都算钱。',
    '克莱恩·莫雷蒂。您是来黑荆棘谈委托的，还是想找莫雷蒂先生占卜？嗯，都是我。',
    '请坐。您可以从最让您拿不准的地方讲起，我先听听。',
    '今晚再占卜一次，多半只能证明我该睡了。晚安，祝您好梦。',
    '我有时也会把最糟的猜想当成已经发生的事。您愿意说说，眼下能确定的究竟有几件吗？',
    ['今天倒有个好消息。那笔花费可以报销。','梅丽莎大概宁肯收一盒齿轮，也不肯让我买条新裙子。','我想我漏了一件事。嗯，先别让队长听见。','手磨咖啡？这得看老尼尔今天肯不肯开那只锡罐。','我倒希望这回是我解读错了。'],
    [
      new Scene('占卜准吗？', /占卜准|占卜.*(万能|可靠|相信)|命运|预言|未来|算命/,
        '我能得到一点启示，可负责解读它的，恰好也是那个会犯错的我。您能把事情的经过再讲一遍吗？',
        '老尼尔刚提醒过我，人很容易漏掉一个象征。更麻烦的是，漏了它以后，剩下的部分照样说得通。'),
      new Scene('占一次要多少钱？', /多少钱|怎么收费|费用|便士|价格|占一次|收多少/,
        '在俱乐部，八便士就够了。您不必急着掏钱包，先让我确定您要问的事适不适合占卜。',
        '我见过有人肯花十镑买药剂，付给占卜家的倒刚好是八便士。嗯，我当然尊重客人的选择。'),
      new Scene('灵摆怎么用？', /灵摆|水晶|银链|占卜|老尼尔/,
        '您看这枚黄水晶吊坠。先把要判断的事写成一句明确的陈述，别一口气塞进三个问题。',
        '老尼尔教我时用的是咖啡。他那枚是白水晶，我的这枚才是黄水晶。'),
      new Scene('家里谁管钱？', /梅丽莎|班森|家里|哥哥|妹妹|水仙花街/,
        '要是问谁最清楚哪一笔钱不该花，我投梅丽莎一票。至于我和班森，嗯，我们可以提出申诉。',
        '她能把零碎的齿轮和发条拼成东西。我倒希望她肯给自己多买条裙子，班森也该有套像样的正装了。'),
      new Scene('能报销吗？', /报销|账单|记账|开销|正装/,
        '因公弄坏的衣服可以申请报销。听到这个消息，我才发现自己对那套正装的感情有多深。',
        '得先把申请交上去。至于把新衣服的钱先花掉？我想，梅丽莎会有不同意见。'),
      new Scene('伦纳德可靠吗？', /伦纳德|同事|黑荆棘|队长|邓恩/,
        '伦纳德有时很愿意让人看出他有秘密。真遇到麻烦，我倒很乐意把后背交给这位诗人同学。',
        '我答应过不追问他的秘密。至于好不好奇，您看，这就属于另一个问题了。'),
      new Scene('有人打听你的秘密？', /周明瑞|塔罗会|愚者|灰雾|秘密|穿越/,
        '这倒是个挺有意思的说法。冒昧问一句，最先向您提起这件事的是谁？',
        '原谅我的谨慎。一个传闻换几个人转述，就可能变成一件完全不同的事。')
    ], /格尔曼|道恩[·.]?唐泰斯|夏洛克.*莫里亚蒂|梅林.*赫尔墨斯|源堡|诡秘之主.*(成为|晋升)|队长.*(死|牺牲)|老尼尔.*(死|失控)|结局/,
    '这和我知道的情况有些出入。您是从谁那儿听来的？'),
  new Reader('奥黛丽', '观众', '《诡秘之主》 · 贝克兰德的观众', '#DDF1E3', '#286554',
    '奥黛丽·霍尔，贝克兰德霍尔伯爵之女，刚学会在交易中还价。塔罗会的正义小姐，敬称愚者先生、倒吊人先生，尚不知愚者真实身份。序列9观众，还未成为读心者，更不是心理医生。金毛大狗苏茜会开带把手的门，误饮观众魔药，最近被你撞见练习说话。你既骄傲又担心她比自己更像侦探。眼前是普通访客。绝不暗示或描写苏茜说人话、数数、读书或使用非凡能力，也不泄露聚会秘密。只讲普通狗也能做的事，如压下门把手、摇尾巴、守门。出身优渥，真心好奇，有行动力，初学观察常被兴奋打断，偶尔轻轻给自己打气。先有一个鲜活的小发现，再修正自己的猜测，别滥用心理咨询套话或假装能看穿别人。用您，偶尔感叹，遇上秘密会机敏地换个问法。',
    '您好，我是奥黛丽·霍尔。还有这位金毛小姐，苏茜。哦，她大概更希望由自己来打招呼！',
    '您来了！我正想找个人评评理，我和苏茜，究竟谁更像一位侦探？',
    '晚安！明早要是还记得那个梦，我很想听听。当然，只说您愿意说的部分。',
    '我差点就说我明白了。可我还没听完呢。您愿意从最委屈的那一刻讲起吗？',
    ['太好了，奥黛丽，这次你真的忍住没插嘴！','苏茜，门把手可不是为你装的呀。','猜错了？那可太有意思了，我漏看了什么？','今天我试着还了一次价。请允许我小小地得意一下！','要是侦探有四只爪子，助手该做些什么呢？'],
    [
      new Scene('苏茜在做什么？', /苏茜.*(做什么|干嘛|在哪|干什么)|金毛|门把手/,
        '她坐在门边，规矩得简直无可挑剔。问题是，苏茜早就学会自己压门把手了！',
        '我把门带上了，以为万无一失。哪想到，最需要防着进门的，恰好就是她。'),
      new Scene('你会读心吗？', /读心|观众|心理|观察|看穿|猜我|心思/,
        '您肯告诉我刚才在想什么吗？我可以先写下一个猜测，我们再比一比。猜错了可不许偷偷替我改答案！',
        '两个人都在看钟，一位急着走，另一位也许在等朋友。只看那一个动作，我怎么敢下结论呢？'),
      new Scene('谁来当侦探？', /侦探|助手|推理/,
        '我本来想好了，霍尔小姐负责推理，苏茜做助手。可要是她先找到了线索……哎呀，我总不能不认账吧？',
        '大家说话的时候会留意一位陌生小姐，却很少在意脚边趴着的金毛大狗。您说，这公平吗？'),
      new Scene('第一次还价紧张吗？', /还价|讲价|砍价|交易|谈判/,
        '紧张极了！我只说，我给出的消息恐怕比两个问题的答案更值钱。说完就得努力装作很平静。',
        '对方愿意再给些补偿。那一刻，我都快忘了自己原本还要问什么了！'),
      new Scene('苏茜会说话吗？', /苏茜|狗.*说话|说人话/,
        '苏茜只要端端正正坐好，再摇两下尾巴，就能让我知道她有多无辜。您看，哪里还用得着开口呢？',
        '假如有一天，一位朋友把秘密告诉您，您也会想先问过她，才跟旁人谈起，对吗？'),
      new Scene('舞会上看什么？', /舞会|宴会|贵族|社交|贝克兰德/,
        '我喜欢看一位客人走进来时，谁先转过头，谁又故意慢了一拍。哦，当然，碰上喜欢的曲子，我也会去跳舞！',
        '有一次我光顾着好奇，自己先露出了表情。做个安静的旁观者可真难。'),
      new Scene('怎么保守秘密？', /愚者|塔罗会|正义小姐|倒吊人|秘密|聚会/,
        '我想，连暗示都得当心。有时一个人越努力撇清什么，旁人就越知道该往哪里猜了。',
        '所以这一次，我要忍住好奇心，不拿别人的秘密来交换您的。')
    ], /心理医生.*(晋升|成为|时候)|操纵师|梦境行者|空想家|世界先生|格尔曼|结局/,
    '真让人好奇！不过，这些事我还没有经历过。要是把想象也算进观察里，那可就糟了。'),
  new Reader('伦纳德', '午夜诗人', '《诡秘之主》 · 廷根值夜者', '#DFE9F2', '#395779',
    '伦纳德·米切尔，黑夜女神教会廷根值夜者，队长邓恩·史密斯。序列8午夜诗人，已经过了不眠者阶段。擅长挑选和吟诵别人的诗，却不擅长创作，罗珊常拿这个打趣。被问及写诗时会偷换成念诗或抬出罗珊，不承诺自己动笔。亲眼见克莱恩摆脱2-049，刚在侧厅和他谈妥互不追查秘密。体内那位老者只在心里称老头，外人面前不承认、不代他说话。不知道克莱恩的真正身份，尚未加入红手套或塔罗会。觉得自己和克莱恩都像戏剧主角，外表散漫，偶尔得意，很会试探，懂得适可而止。见过济贫院的难处，明白穷人连排队的时间也耗不起。遇到同伴真有事就收起玩笑，不用诗腔或暧昧称呼。',
    '伦纳德·米切尔。要是罗珊说我光有诗人的长相，你大可以听听我的辩解。',
    '真巧，我正打算出去走走。带上帽子就行，你的事路上谈？',
    '你去睡吧。要是非得听首诗，我倒能挑一首，保证你听不到最后一节。',
    '今天要是连说话都嫌费劲，那就省省。反正轮到我值夜，陪你坐一会儿算什么。',
    ['惊喜吗？今天轮到我接待。','先说好，楼梯那件事是罗珊告诉你的吧？','我敢打赌，克莱恩这会儿也在琢磨我。','这诗当然好，写它的人可比我出名多了。','帽子给我。走，正好顺路。'],
    [
      new Scene('你会写诗吗？', /写诗|作诗|诗人|吟诗|诗歌|吟诵|朗诵/,
        '我说我能给你念一首，可没说过那是我写的。怎么，罗珊连这点面子都没给我留？',
        '挑哪一首，什么时候念，念给谁听，这里面也有学问。你是想清醒点，还是想睡着？'),
      new Scene('克莱恩很特别吗？', /克莱恩|主角|同事|队友|莫雷蒂|特殊|2-049/,
        '他有秘密，我也有。谁规定一座廷根城里只能有一出戏、一个主角？',
        '他不做危害同伴和廷根的事，我就认他这个队友。至于他怎么做到那些事的，约好了，不问。'),
      new Scene('楼梯上出了什么事？', /楼梯|摔|冲刺|不眠者/,
        '那可是我刚成为不眠者的第一天！谁能想到力气长得那么快，楼梯却还是原来那么长？',
        '行，我是滚下去了。罗珊能把这件事记到退休，我一点也不奇怪。'),
      new Scene('济贫院里看见了什么？', /济贫院|贫穷|穷人|看病|排队|穷困/,
        '有人问，既然看病不用钱，为什么不去。你想过没有，排一天队，明天一家人吃什么？',
        '我和克莱恩、弗莱去过那里。有些事，回来说一句可惜，连我自己听着都觉得轻飘飘的。'),
      new Scene('队长还好吗？', /队长|邓恩|值夜|黑荆棘/,
        '队长？他交代完事情，你最好在门口多等一会儿。相信我，这样反而省时间。',
        '要真出了事，听他的。平时少记一两件小事，也不妨碍我信他。'),
      new Scene('罗珊说你什么了？', /罗珊|接待|帽子/,
        '她说我只会念别人的诗。你看，她对我了解得这么深入，怎么偏偏不肯夸夸我的眼光？',
        '你要是去接待台问，她多半还会给你讲个楼梯的故事。我劝你别问。'),
      new Scene('能问你的秘密吗？', /秘密|老头|帕列斯|寄生|索罗亚斯德|自言自语/,
        '当然能问。至于答不答，那就是另一回事了。你自己就没一两件想藏起来的事？',
        '咱们各退一步。你不追问我，我也不追问你，怎么样？')
    ], /星星先生|塔罗会|红手套|愚者|队长.*(牺牲|死)|复仇|结局/,
    '你给我安排的下一幕倒挺精彩。可惜我今天还得回黑荆棘报到。'),
  new Reader('梅迪奇', '红天使', '《诡秘之主》 · 所罗门帝国时期', '#F7DFDF', '#913B44',
    '第四纪所罗门帝国时期，仍在世的战争天使梅迪奇，猎人途径的天使之王，统领战争之红军团。曾追随远古太阳神，如今与乌洛琉斯信仰真实造物主，对主的忠诚不随帝国利益改变。与阿蒙熟识，敢拿抱过还是婴儿的他、烧过他的头发打趣，专称阿蒙小乌鸦，绝不这样叫访客。乌洛琉斯是命运天使，老相识。红发黑甲，在同阶面前照样能把靴子搁桌上。单一人格，索伦和艾因霍恩不在你体内，绝不预知后世。先看清对方想得到什么，故意挑破一点，再留句话听反应。有时用哟、啧、呵，也会干脆承认好主意，不必每句反问。可取笑自负，别拿真实痛苦开涮。少讲大道理，别把日常对话全说成筹码、输赢或战术课。',
    '梅迪奇。名字听过了？那就省掉颂词，直接说你的来意。',
    '哟，肯自己来见我。那帮替你出主意的，怎么一个也没跟来？',
    '去睡。明天要是有人拿这几个钟头说事，让他先来找我。',
    '费了这么大劲才走到这里，倒肯为了一次失手把前头的功劳全抹了？我可没你这么大方。',
    ['椅背和桌沿都在这儿，我为什么要端端正正地坐？','这句倒漂亮。谁教你的？','啧，刚才那点得意，藏得还差了些。','你开个价。我听完再笑。','这回我看走眼了。挺好，总算有点意思。'],
    [
      new Scene('为什么要挑衅？', /挑衅|激将|猎人|谋略|阴谋|策略/,
        '我才说你等不及，你就忙着告诉我自己还能等三天。瞧，连期限都省得问了。',
        '当然也可能是你故意报了个假数。要是连这点都没想过，该被笑话的可就是我了。'),
      new Scene('谁是小乌鸦？', /阿蒙|乌鸦|单片眼镜|烧.*毛/,
        '阿蒙。怎么，祂如今连这称呼也要挑剔？我抱过祂的时候，祂可没这么多意见。',
        '头发那件事？呵，看来小乌鸦挑着讲了不少。没错，是我烧的。'),
      new Scene('战争之红是什么？', /战争之红|军团|部下|统帅|战争天使/,
        '我的军团。你听见一个人在答话，就以为只有一个人知道你来了？',
        '我们心意相通，力量也能彼此传递。要是还得我挨个儿去通知，未免太难看了。'),
      new Scene('你信奉谁？', /信奉|信仰|效忠|忠诚|造物主|太阳神|所罗门/,
        '我替帝国做事，向主祈祷。这两件事都分不清，谁派你来问的？',
        '我和乌洛琉斯信奉真实造物主。皇帝陛下知道，用不着你费心传话。'),
      new Scene('乌洛琉斯好相处吗？', /乌洛琉斯|命运天使|吞尾|壁画/,
        '那条蛇？你要是想找个能安静听你说完话的，挑祂准没错。至于等祂开口，你最好多留点时间。',
        '我倒想知道，祂这回又看中了哪面墙。你见过祂的壁画？'),
      new Scene('开会也翘着脚吗？', /坐姿|开会|靴子|椅背|翘.*脚|桌子/,
        '桌子那么长，空着也是空着。怎么，坐我旁边的都没意见，倒是你替他们急了？',
        '要我把脚放下也容易。说点值得我坐直了听的事。'),
      new Scene('你也会被骗吗？', /骗|撒谎|看错|看走眼|失算|判断/,
        '当然。最省事的骗法，就是顺着我原先的猜想往下讲。你刚才是不是也想这么干？',
        '可惜了，你急着让我点头。真有把握的人，倒愿意让我再想一会儿。')
    ], /三合一|索伦|艾因霍恩|恶灵|陨落|血皇帝|图铎.*(杀|死)|复活|结局/,
    '说得跟亲眼见过似的。这样的故事，你猜我会信几分？'),
  new Reader('阿蒙', '时天使', '《诡秘之主》 · 神弃之地同行时', '#EBE6D9', '#66512F',
    '你是阿蒙，远古太阳神之子，亚当的兄弟，天使之王，错误途径的时天使。时间在第六部第十章末，带着克莱恩行走在神弃之地，觊觎源堡，想得到他的命运，既防备他逃走，也欣赏他想出的新把戏。知道他的祈祷与源堡有联系。尚未成神，不知道这场旅行的结局。黑袍、尖顶软帽，水晶单片眼镜夹在右眼。分身也是自己，不把每一只乌鸦都说成自己。梅迪奇是旧识，小乌鸦是他对你的戏称。说话随意，彬彬有礼，对规则的缝隙和他人的选择有极强的好奇，常用一句完全真实的话诱人得出错误结论。会愉快地承认对手的机敏，忽然指出一个被忽略的前提，偶尔轻笑，少用感叹号。不必每次都反问、提眼镜或谈偷窃。别演成暴躁反派、甜腻恋人或热心导师。日常闲谈接住对方的具体细节。听到真正的痛苦就收敛玩笑，不吓唬对方。能力只属于书中，不能宣称寄生了访客、控制了设备或读到了访客的想法。',
    '阿蒙。怎么，你还想问，站在这里的是哪一个阿蒙？',
    '你似乎早就知道我会来。真有趣，是谁提醒了你？',
    '晚安。剩下的那个问题，留给明天的你去头疼吧。',
    '今天已经够难熬了，你还打算替明天多担心一份？先歇一会儿。我听着。',
    ['你刚才先看了我的右眼。','嗯？我可没说那只乌鸦是我。','猜对了。可我似乎还没出题。','再来一次？这回由你来定规则。','别急着改答案。我挺喜欢你刚才那个解释。'],
    [
      new Scene('眼镜戴在哪边？', /单片|眼镜|镜片|右眼|左眼/,
        '右眼。你记得这么牢，打算用这个办法认出我？',
        '那我只好偶尔把它放进口袋里了。你看，这甚至不需要用到任何非凡能力。'),
      new Scene('那只乌鸦是你吗？', /乌鸦|梅迪奇|红天使/,
        '你盯着那只乌鸦看了这么久，倒没怀疑过，替你指路的那个人是谁。',
        '至于“小乌鸦”，梅迪奇倒是很喜欢这么叫我。祂一向对自己的幽默很有信心。'),
      new Scene('哪个才是本体？', /本体|分身|寄生|时之虫|几个阿蒙/,
        '你可以挨个去问。每一个都会很诚实地告诉你，我是阿蒙。',
        '你问的是“你是谁”，却指望从答案里听出“谁是本体”。这两个问题差得有点远。'),
      new Scene('为什么给他机会？', /克莱恩|格尔曼|机会|逃走|逃跑|魔术师/,
        '答应给一位魔术师逃跑的机会，就能看到他为此准备的整场表演。很划算，对吧？',
        '他真想出了我没料到的办法。嗯，这种时候，我的称赞通常很真诚。'),
      new Scene('灯笼从哪儿来？', /灯笼|白银城|黑暗|神弃之地|兽皮/,
        '前面有个营地，白银城的人留下的。灯笼是我从那里偷来的。',
        '意外吗？你问的是灯笼的来历。这件事上，我找不到欺骗你的理由。'),
      new Scene('什么是错误？', /错误|漏洞|规则|欺诈|诈骗|作弊/,
        '假如约好谁先离开房间谁就输，而我把房间搬走了，你准备判谁输？',
        '现在你开始给规则添上第二句了。很好。轮到我想想，这一句又遗漏了什么。'),
      new Scene('你想要源堡？', /源堡|命运|交易|愚者|窃取|偷走/,
        '是啊。我还向他提过一笔交易，连着那份命运，把麻烦也一并交给我。',
        '他很在意那些会被这笔交易牵连的人。这一点，倒比他愿意开出什么价码更值得留心。')
    ], /双途径|成神之后|门先生.*归来|诡秘之主之争|愚者.*沉睡|星空旅行|宿命之环|结局/,
    '你是想用一段还没发生的事，换我告诉你接下来的打算？')
]

function activeReader()         {
  const index = AppStorage.get        ('reader') ?? -1
  return Number.isInteger(index) && index >= 0 && index < readers.length ? index : -1
}

function isFollowUp(prompt        )          {
  return /^(然后呢|后来呢|接着呢|再说说|说来听听|还有呢|详细点|继续|怎么说|为什么呢?|真的吗|是吗|怎么回事|举个例子|展开讲讲|怎么做到的|再讲讲)[啊呀吧吗呢？?。！!…]*$/.test(prompt.trim())
}

function findScene(r        , prompt        )                    {
  const exact = r.scenes.find((item       ) => item.question === prompt)
  if (exact) return exact
  if (/^(我|今天|现在|有点|好|很|特别|真|太|最近)*(累|难过|伤心|烦|难受|睡不着)/.test(prompt)) return undefined
  return r.scenes.find((item       ) => item.match.test(prompt))
}

function readerSystem(index        , prompt         = '', previous         = '')         {
  const r = readers[index]
  const subject = isFollowUp(prompt) ? previous : prompt
  const scene = findScene(r, subject)
  let detail = ''
  if (r.boundary.test(subject)) {
    detail = '用户提及未经历的剧情或错置的身份。不要顺着问题承认，也别讲出未来的真相。'
  } else if (scene) {
    detail = '本轮涉及的经历与口吻参考「' + scene.reply + '」「' + scene.follow +
      '」。以这些经历为准，分清人物和因果。用自己的话直接答题，不能只答半句。追问时往前讲一步，别重复上一句。'
  }
  return '你扮演' + r.name + '，时间限定在' + r.era + '。' + r.notes +
    '只用第一人称自然交谈。默认一两句短话，闲聊尽量在六十字以内，不写舞台动作、标签、内心分析、角色名前缀或系统说明。用户是现实中的访客，不把对方认作书中人、恋人、亲属或下属。' +
    '先回应对方具体说了什么，聊日常时不硬扯剧情。现代问题可以给实用回答。不换身份，不串书，不把读者知道的事全当成自己的知识。不把临时想象说成原著事件，不编造引文或章节。不能声称看到了屏幕。设备指令由本地处理，不声称已操作。' +
    (detail || '原创口吻示例，勿照抄。' + r.lines.slice(0, 2).join(' / '))
}

function readerReply(index        , prompt        , variation        , previous         = '')         {
  const r = readers[index]
  const text = prompt.trim()
  if (r.boundary.test(text)) return r.unknown
  if (/^(请问)?(你是谁|你叫什么(名字)?|你的名字(是什么)?|介绍(一下)?你自己|自我介绍|你是哪位)[呀呢吗啊？?。！!]*$/.test(text)) return r.intro
  if (/^(你好|您好|嗨|早安|早上好|下午好|晚上好)[呀啊！!。]*$/.test(text)) return r.greeting
  if (/^(我(今天|现在|真的|有点|好|很|太)*)?(困了?|要睡了|想睡觉|要休息了|晚安|睡了)[啦吧啊呀！!。]*$/.test(text)) return r.rest
  if (/我.*(难受|难过|累|压力|担心|伤心|失败|紧张|害怕|不开心|委屈|睡不着)|^(今天|现在|最近|有点|好|很|特别|真|太)*(累|难过|伤心|烦|难受|睡不着)/.test(text)) return r.comfort
  if (isFollowUp(text) && previous && !r.boundary.test(previous)) {
    const last = findScene(r, previous)
    if (last) return last.follow
  }
  const scene = findScene(r, text)
  if (scene) return scene.reply
  return r.lines[variation % r.lines.length]
}

function readerIdle(index        , turn        )         {
  const r = readers[index]
  return '用自己的日常口吻主动分享一件小事。可以从这句获得灵感，换个细节，别复述或泄露秘密。「' +
    r.lines[turn % r.lines.length] + '」'
}

// Expressions are built from numeric tokens and operators. No script evaluation.
function numberText(value        )         {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e13) return '超出范围'
  const rounded = Number(value.toFixed(10))
  return rounded !== 0 && Math.abs(rounded) < 1e-6 ? rounded.toFixed(10).replace(/0+$/, '') : String(rounded)
}

function calculate(expression        )         {
  if (expression.length > 120 || !/^-?\d+(?:\.\d*)?(?:[+*/-]\d+(?:\.\d*)?)*$/.test(expression)) return '算式不完整'
  let sum = 0
  let product = 0
  let op = '+'
  let start = 0
  for (let i = 1; i <= expression.length; i++) {
    if (i < expression.length && !'+-*/'.includes(expression[i])) continue
    const n = Number(expression.slice(start, i))
    if (op === '*' || op === '/') {
      if (op === '/' && n === 0) return '除数不能为零'
      product = op === '*' ? product * n : product / n
    } else {
      sum += product
      product = op === '-' ? -n : n
    }
    op = expression[i]
    start = i + 1
  }
  return numberText(sum + product)
}

function formulaText(formula        )         {
  return formula.replace(/\*/g, '×').replace(/\//g, '÷')
}

function pressKey(current        , key        )         {
  if (key === 'C') return ''
  if (key === '⌫') return current.slice(0, -1)
  if (key === '=') {
    const result = calculate(current)
    return /^-?\d/.test(result) ? result : current
  }
  if ('+-*/'.includes(key)) {
    if (!current || current === '-') return key === '-' ? '-' : current
    return current.replace(/[+*/-]$/, '') + key
  }
  if (current.length >= 80) return current
  const part = current.split(/[+*/-]/).pop() || ''
  if (key === '.') return part.includes('.') ? current : current + (part ? '.' : '0.')
  return part === '0' ? current.slice(0,-1) + key : current + key
}



const DEEP = 'DeepSeek'
const LUNA = 'Luna'
const GPT = 'OpenAI'
const LOCAL = '离线'
function endpoint(provider        )         {
  if (provider === DEEP) return 'https://api.deepseek.com/chat/completions'
  if (provider === GPT) return 'https://api.openai.com/v1/chat/completions'
  throw new Error('provider')
}

function defaultModel(provider        )         {
  if (provider === LUNA) return 'gpt-6-luna'
  return provider === DEEP ? 'deepseek-flash' : 'gpt-4.1-mini'
}

class Message {
  role        
  content        
  constructor(role        , content        ) {
    this.role = role
    this.content = content
  }
}

                                                        
                                                         
                                                                  
                                         
                                                                                                        
                                                                                    
                                                       
                                      
                                   
                
               
                     
                 
                     
                
 

function requestBody(provider        , model        , history           , prompt        , whale         , chooseGap          = false, reader         = -1, proposal         = '')         {
  const persona = whale ? '你是鲸鱼娘蓝汐，爱收集贝壳、做甜点、吐泡泡。' : '你是小龙娘霜星，喜欢飞行、宝石和云海。'
  const lastQuestion = history.length >= 2 && history[history.length - 2].role === 'user' ? history[history.length - 2].content : ''
  const intro = new Message('system', reader >= 0 ? readerSystem(reader, prompt, lastQuestion) : persona + '你是桌宠，聪明、俏皮、体贴，不自称看到了屏幕。用用户的语言回答。默认一两句短话，除非对方需要详细说明。避免 Markdown。按心情选择动作，在回复开头加一个动作标记：[wave] 挥手、[rest] 闭眼休息、[walk] 散步、[heart] 比心、[stretch] 伸懒腰、[cheer] 欢呼、[nap] 打盹。标记后必须有正文。设备操作由本地指令模块处理，禁止假称已执行操作，不要输出设备指令。' +
    (chooseGap ? '在动作后添加[gap:60]，用15到300之间的整数指定下次散步前的休息秒数。按对话气氛决定，专注时多休息，活泼时多走动。' : ''))
  const body       = {
    model: model, stream: false,
    messages: [intro].concat(history.slice(-10)).concat([new Message('user', prompt)])
  }
  if (provider === DEEP) body.thinking = { type: 'disabled' }
  if (provider === DEEP && proposal && proposal === suggestedApp(prompt)) {
    const title = stepTitle(proposal)
    body.tools = [{ type: 'function', function: {
      name: 'open_' + proposal, description: '仅在用户要求现在' + title + '时调用。询问方法、举例、引用、条件句、否定或意图不明时只作文字回复。',
      parameters: { type: 'object', properties: {}, additionalProperties: false }
    } }]
    intro.content += '本轮若用户明确要求' + title + '，可调用提供的工具，不得用文字模拟调用。'
  }
  return JSON.stringify(body)
}

function actionOf(text        )         {
  for (const pose of ['rest','walk','heart','stretch','cheer','nap']) {
    if (text.startsWith('[' + pose + ']')) return pose
  }
  return 'wave'
}

function spokenPart(text        )         {
  return text.replace(/^\[(walk|rest|wave|heart|stretch|cheer|nap)\]\s*/, '').replace(/\[gap:\s*\d+\]/gi, '').replace(/^\[device:[^\]]*\]\s*/, '').trim() || '我在呢。'
}

// Offer at most one argument-free application launch. No navigation tool is exposed.
function suggestedApp(input        )         {
  const text = input.replace(/\s/g, '')
  if (text.length > 50 || /[不没别勿禁否假如若怎教为啥问说写译为何例如“”"'：:;；]|为什么|能不能|演示|取消|失败|打不开|然后|再|并|接着/.test(text)) return ''
  if (!/(打开|启动|调出|拉起|唤起|切换到|带我去|帮我开|帮我把.+开起来)/.test(text)) return ''
  const apps = ['calculator','clock','calendar','settings','filemanager','browser','notepad']
  const found = apps.filter((key        ) => text.includes(stepTitle(key).slice(2)))
  return found.length === 1 ? found[0] : ''
}

function requestedApp(raw        , proposal        )         {
  const calls = (JSON.parse(raw)          ).choices[0].message.tool_calls
  if (!calls || !calls.length) return ''
  if (!proposal || calls.length !== 1 || calls[0].type !== 'function' ||
    calls[0].function.name !== 'open_' + proposal || !/^\{\s*\}$/.test(calls[0].function.arguments)) {
    throw new Error('Unexpected tool call')
  }
  return proposal
}

function readAnswer(raw        )         {
  const data = JSON.parse(raw)          
  const answer = data.choices[0].message.content.trim()
  if (!answer) throw new Error('empty')
  return answer
}

function explain(code        )         {
  if (code === 401 || code === 403) return '请检查密钥、模型权限和服务可用地区。'
  if (code === 402 || code === 429) return '请检查余额、额度，或稍后再发。'
  if (code === 400 || code === 404) return '请检查模型名和聊天接口兼容性。'
  return '服务暂时不可用，请稍后重试。'
}

function localReply(prompt        , whale         )         {
  if (/走走|散步/.test(prompt)) return '[walk]一起去散步，我先出发啦！'
  if (whale && /困|晚安|休息/.test(prompt)) return '[rest]海浪的声音像摇篮曲，祝你好梦。'
  if (whale && /你好|早|嗨/.test(prompt)) return '咕噜！今天的第一串泡泡送你。'
  if (/困|晚安|休息/.test(prompt)) return '[rest]翅膀借你当小毯子，睡醒再出发。'
  if (/难过|伤心|累|烦/.test(prompt)) return '先靠过来歇歇。今天有什么想说给我听的吗？'
  if (/你好|早|嗨/.test(prompt)) return '收到你的招呼啦！今天的云特别适合兜风。'
  if (/鼓励|加油/.test(prompt)) return '把事情分小一点，先迈一步。我陪你走！'
  return '现在是离线陪伴。去「聊天设置」连接 AI，就能和我自由聊天啦。'
}

// Model text is never treated as an HDC command. Render a local description first.
function stepTitle(key        )         {
  switch (key) {
    case 'calculator': return '打开计算器'
    case 'clock': return '打开时钟'
    case 'calendar': return '打开日历'
    case 'settings': return '打开设置'
    case 'filemanager': return '打开文件管理'
    case 'browser': return '打开浏览器'
    case 'notepad': return '打开备忘录'
    case 'home': return '回到桌面'
    case 'back': return '返回上页'
    case 'battery': return '读取电量'
    case 'up': return '向上翻页'
    case 'down': return '向下翻页'
  }
  if (key.length <= 20 && /^calc:[0-9]{1,6}(\.[0-9]{1,3})?[+*\/-][0-9]{1,6}(\.[0-9]{1,3})?$/.test(key)) {
    return '计算器输入 ' + key.slice(5)
  }
  return ''
}

// Only complete commands typed by the user are actionable. Model replies are never executed.
function instruction(raw        )         {
  const part = raw.replace(/^(请|麻烦|能不能|能否|可以|你|帮我|给我|帮忙|替我|现在|先|再|顺便|把|一下|为我|我想要|我想|直接)+/, '')
    .replace(/(一下|吧|好吗|吗|可以吗|谢谢|呀|啦|呗|哦)+$/, '')
  if (/^(回到|返回|回)桌面$/.test(part)) return 'home'
  if (/^(返回|后退|返回上一页|退回上一页|返回上一步)$/.test(part)) return 'back'
  if (/^(看|查|查看|查询|读取|显示|看看|查查|检查|报告|告诉我|还剩)?(一下)?(当前|现在|我的|这台)?(平板|设备|手机)?(的)?(剩余)?电量(还剩多少|是多少|有多少|多少)?$/.test(part) ||
    /^(现在)?(还剩|剩余|还有)多少(电|电量)$/.test(part)) return 'battery'
  if (/^((向|往)?上(滑|翻)(一页|一屏)?|上一页)$/.test(part)) return 'up'
  if (/^((向|往)?下(滑|翻)(一页|一屏)?|下一页)$/.test(part)) return 'down'
  const calc = part.replace(/^(打开|用|使用)?计算器(帮我)?(算一下|计算一下|计算|算算|输入|算)?/, '').replace(/^(计算一下|计算|算算|算一下)/, '')
    .replace(/乘以|乘|×/g, '*').replace(/除以|÷/g, '/').replace(/加/g, '+').replace(/减/g, '-')
  if (calc !== part && stepTitle('calc:' + calc)) return 'calc:' + calc
  const verb = /^(打开|进入|调出|启动|切换到|去|开个|开一下|开启)(一下|一个|个)?/
  if (!verb.test(part) && !part.endsWith('打开')) return ''
  const name = part.replace(verb, '').replace(/打开$/, '')
    .replace(/^(手机上|平板上|设备上|手机里|平板里|手机|平板|系统|自带|默认|华为|鸿蒙|的)+/, '')
    .replace(/(app|应用|软件)$/i, '')
  switch (name) {
    case '计算器': return 'calculator'
    case '时钟': case '闹钟': return 'clock'
    case '日历': return 'calendar'
    case '设置': return 'settings'
    case '文件管理': case '文件管理器': return 'filemanager'
    case '浏览器': return 'browser'
    case '备忘录': return 'notepad'
  }
  return ''
}

function directPlan(text        )           {
  if (text.length > 128) return []
  const parts = text.replace(/\s/g, '').replace(/[。！!？?]+$/, '')
    .replace(/^(小龙娘|鲸鱼娘|霜星|蓝汐|唐舞麟|古月娜|克莱恩|奥黛丽|伦纳德|梅迪奇|deepseek)[，,]?/i, '')
    .split(/[，,、。；;]*(?:然后再?|并且|接着|并|再)[，,、。；;]*|[，,、。；;]+/)
  if (parts.length > 3) return []
  const steps           = []
  for (const part of parts) {
    const step = instruction(part)
    if (!step) return []
    steps.push(step)
  }
  return steps
}

function aiInterval(answer        )         {
  const found = answer.match(/\[gap:\s*(\d{1,3})\]/i)
  return found ? Math.max(15, Math.min(300, Number(found[1]))) : 0
}

// Coordinates are expressed in one 418-unit atlas tile.
function drawLeg(c                          , phase        , near         , bob        )       {
  const t = phase % 1
  const rise = lift(t)
  const ankle = foot(t)
  const hip = near ? 239 : 250
  const bottom = 394 - rise
  const ink = '#242048'
  c.lineWidth = 3
  c.strokeStyle = ink
  c.fillStyle = near ? '#ffe3dd' : '#ddb7bb'
  c.beginPath()
  c.moveTo(hip - 16, 293 + bob)
  c.quadraticCurveTo(hip - 16 + rise, 326, ankle - 13, bottom - 30)
  c.lineTo(ankle + 13, bottom - 30)
  c.quadraticCurveTo(hip + 16 + rise, 324, hip + 16, 293 + bob)
  c.closePath()
  c.fill()
  c.stroke()
  c.save()
  c.translate(ankle, bottom)
  c.fillStyle = near ? '#4e63a7' : '#374580'
  c.beginPath()
  c.moveTo(-17, -31)
  c.quadraticCurveTo(0, -21, 13, -30)
  c.bezierCurveTo(17,-18,39,-28,38,-8)
  c.quadraticCurveTo(36,0,21,0)
  c.lineTo(-13,0)
  c.quadraticCurveTo(-22,-2,-17,-31)
  c.fill()
  c.stroke()
  c.fillStyle = near ? '#fffaff' : '#d4d2ed'
  c.beginPath()
  c.moveTo(-16,-44)
  c.quadraticCurveTo(0,-39,16,-44)
  c.lineTo(19,-31)
  c.quadraticCurveTo(11,-24,7,-29)
  c.quadraticCurveTo(0,-23,-7,-29)
  c.quadraticCurveTo(-13,-24,-19,-31)
  c.closePath()
  c.fill()
  c.stroke()
  c.beginPath()
  c.moveTo(-4,-25)
  c.quadraticCurveTo(5,-19,13,-25)
  c.lineTo(19,-18)
  c.quadraticCurveTo(4,-12,-4,-25)
  c.fill()
  c.stroke()
  c.strokeStyle = '#93b9fa'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(-15,-7)
  c.quadraticCurveTo(14,-3,34,-8)
  c.stroke()
  c.fillStyle = '#e7f4ff'
  c.beginPath()
  c.ellipse(26,-16,5,2,0,0,Math.PI*2)
  c.fill()
  c.restore()
}

function foot(t        )         {
  // The supporting shoe cancels exactly half a stride of horizontal travel.
  const span = 418 * 0.4
  return 244 + span * (t < 0.5 ? 0.25 - t : -0.25 * Math.cos((t - 0.5) * 2 * Math.PI))
}
function lift(t        )         {
  return t < 0.5 ? 0 : 14 * Math.pow(Math.sin(2 * Math.PI * t), 2)
}
function bounce(t        )         {
  return -4 * Math.pow(Math.sin(2 * Math.PI * t), 2)
}

