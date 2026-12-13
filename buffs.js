// 手动确认触发条件。心相 stats 按当前增幅描述里的百分比序号取值，从 0 开始。
(function(){
'use strict';
const T=typeof window==='undefined'?require('./events.js'):window.TurnEffects;
const gear={
 "拾级所至": [
  {"name":"增益或提升","stats":{"cd":0}},
  {"name":"击穿耐受度","stats":{"dmg":1},"target":"team"}
 ],
 "夜以继夜": [
  {"name":"获得激情","stats":{"cd":0},"max":6},
  {"name":"获得增益或特殊状态","stats":{"dmg":1},"max":12}
 ],
 "可食用谜题": [
  {"name":"兽灵感入场","stats":{"cd":0}},
  {"name":"受到位移","stats":{"dmg":1},"max":3}
 ],
 "纯洁的棺床": [
  {"name":"星灵感入场","stats":{"hpPct":0}},
  {"name":"释放洞知咒语后·仅洞知","stats":{"dmg":1},"target":"team"}
 ],
 "完满之路": [
  {"name":"灵光点数","stats":{"incant":0},"max":6,"target":"team"}
 ],
 "灵知当齐一": [
  {"name":"星灵感入场","stats":{"cd":0}},
  {"name":"额外行动后·仅洞知","stats":{"dmg":1},"max":4,"target":"team"}
 ],
 "宿命之向背": [
  {"name":"兽灵感入场","stats":{"dmg":0}},
  {"name":"自身燃烧","stats":{"incant":1},"max":4,"target":"team"}
 ],
 "立于风暴脊": [
  {"name":"星灵感入场","stats":{"dmg":0}},
  {"name":"洞知咒语次数·仅洞知","stats":{"dmg":1},"max":99}
 ],
 "当下之喜": [
  {"name":"目标光晕层数","stats":{"dmg":0},"max":99},
  {"name":"余辉至少120","stats":{"cd":1},"target":"team"}
 ],
 "宣告以弦鸣": [
  {"name":"术具角色入场","stats":{"dmg":0}},
  {"name":"持有力场","stats":{"cd":1},"max":8,"target":"team"}
 ],
 "以饰真相": [
  {"name":"目标生命低于50%","stats":{"dmg":1}},
  {"name":"低于30%额外加成","stats":{"dmg":3}}
 ],
 "光影的栖所": [
  {"name":"岩灵感反击","stats":{"dmg":0}},
  {"name":"己方反击次数","stats":{"cd":1},"max":6}
 ],
 "暂别旧夜": [
  {"name":"木灵感入场","stats":{"dmg":0,"genesis":1},"target":"team"}
 ],
 "蜕至我为我": [
  {"name":"岩灵感入场","stats":{"cd":0}},
  {"name":"主格特殊咒语","stats":{"ult":1,"incant":2}}
 ],
 "昨日雨声轻": [
  {"name":"百灵百验入场","stats":{"atkPct":0,"hpPct":1}},
  {"name":"主动释放咒语","stats":{"dmg":2},"max":6,"target":"team"},
  {"name":"兽灵感仪式后","stats":{"cd":3},"target":"team"}
 ],
 "成长阵痛": [
  {"name":"木灵感攻击后","stats":{"ult":0},"max":4,"target":"team"}
 ],
 "解答的边界": [
  {"name":"注入电能","stats":{"dmg":1},"max":3,"target":"team"}
 ],
 "世界多喧闹": [
  {"name":"木灵感额外行动后","stats":{"genesis":0},"max":3},
  {"name":"咒语改写·仅中毒","stats":{"genesis":1},"max":3,"target":"team"}
 ],
 "振翅一瞬间": [
  {"name":"余辉至少120","stats":{"cd":0},"target":"team"},
  {"name":"咒语改写","stats":{"dmg":1},"max":3,"target":"team"}
 ],
 "天助自助": [
  {"name":"咒语阶次","stats":{"ult":[0,1,2]}}
 ],
 "功名尘与土": [
  {"name":"追击","stats":{"dmg":0}},
  {"name":"仪式追击后","stats":{"incant":1},"target":"team"}
 ],
 "天地一悠游": [
  {"name":"消耗灵光","stats":{"dmg":0},"max":30,"target":"team"},
  {"name":"木灵感术阵","stats":{"incant":1},"target":"team"}
 ],
 "无事听风": [
  {"name":"兽灵感术阵","stats":{"ult":0},"target":"team"}
 ],
 "行至阿刻戎": [
  {"name":"兽灵感人数","stats":{"ult":0},"max":4},
  {"name":"子弹种类","stats":{"dmg":1},"max":6}
 ],
 "我心如赤焰": [
  {"name":"仪式后余辉高于120","stats":{"cd":1},"target":"team"}
 ],
 "世多别离": [
  {"name":"木灵感三阶咒语后","stats":{"incant":0},"target":"team"},
  {"name":"兽灵感仪式后","stats":{"ult":1},"target":"team"}
 ],
 "无意识梦魇": [
  {"name":"目标燃烧","stats":{"dmg":0}},
  {"name":"余辉至少120","stats":{"cd":1},"target":"team"}
 ],
 "跃过命运线": [
  {"name":"兽灵感吟诵后","stats":{"dmg":0},"target":"team"},
  {"name":"额外行动","stats":{"ult":1},"max":3}
 ],
 "千万次应验": [
  {"name":"智灵感且余辉至少120","stats":{"cd":0},"max":6},
  {"name":"力场中额外行动","stats":{"incant":1}}
 ],
 "“倒影”所指": [
  {"name":"消耗灵光","stats":{"incant":0},"max":30,"target":"team"}
 ],
 "生者的苦旅": [
  {"name":"涌动电场Lv.3","stats":{"ult":0}},
  {"name":"连续单体咒语","stats":{"dmg":1},"max":6}
 ],
 "汇入涓流中": [
  {"name":"岩灵感回合开始","stats":{"ult":0},"max":3},
  {"name":"薪血上限至少50","stats":{"cd":1},"filter":"ult"}
 ],
 "史诗的终点": [
  {"name":"刺杀·每差100暴击技巧","stats":{"final":0},"max":99},
  {"name":"力场中触发刺杀","stats":{"dmg":1},"max":6,"target":"team"}
 ],
 "钟响于暮色": [
  {"name":"刺杀·每差100暴击技巧","stats":{"final":0},"max":99},
  {"name":"单体刺杀","stats":{"cd":1},"max":3}
 ],
 "向种子呢喃": [
  {"name":"灵感为灵·吟诵中","stats":{"dmg":0}},
  {"name":"注入电能","stats":{"cd":1},"max":3,"target":"team"}
 ],
 "归乡哀悼词": [
  {"name":"岩灵感且薪血上限至少50","stats":{"dmg":0}},
  {"name":"受击","stats":{"cd":1},"max":9}
 ],
 "偷天换日": [
  {"name":"暴击加成","stats":{"crit":0}},
  {"name":"触发子弹后","stats":{"cd":1}}
 ],
 "思维一激灵": [
  {"name":"智灵感吟诵后","stats":{"atkPct":0},"max":3},
  {"name":"注入电能次数","stats":{"cd":1},"max":16}
 ],
 "路边尘埃": [
  {"name":"目标中毒数量","stats":{"pen":0},"max":99},
  {"name":"木灵感暴击","stats":{"cd":1}}
 ],
 "春日轻步至": [
  {"name":"释放增益咒语","stats":{"atkPct":0},"max":10},
  {"name":"星灵感消耗灵光","stats":{"cd":1},"max":30,"target":"team"}
 ],
 "双焦点问答": [
  {"name":"单体仪式后","stats":{"ult":0},"max":4},
  {"name":"群体仪式后","stats":{"cd":1},"max":3}
 ],
 "新旧歌谣": [
  {"name":"回合开始","stats":{"dmg":1},"max":3,"target":"team"}
 ],
 "脑室即囚室": [
  {"name":"超过四张的主动咒语","stats":{"dmg":0},"max":3,"target":"team"},
  {"name":"智灵感消耗灵光","stats":{"incant":1},"max":30,"target":"team"}
 ],
 "镜头注脚": [
  {"name":"使用增益咒语","stats":{"dmg":0},"max":5,"target":"team"},
  {"name":"岩灵感·现实防御","stats":{"defPct":1}}
 ],
 "造梦的预演": [
  {"name":"木灵感施加异常","stats":{"ult":0},"max":12},
  {"name":"目标减益种类","stats":{"dmg":1},"max":4,"filter":"ult"}
 ],
 "收到请回答": [
  {"name":"额外行动·单体攻击","stats":{"crit":0},"max":6},
  {"name":"额外行动·单体增强","stats":{"cd":1},"max":6},
  {"name":"双满额外加成·计六层","stats":{"crit":0,"cd":1},"fixed":6}
 ],
 "惊魂拍档": [
  {"name":"木灵感人数","stats":{"dmg":0},"max":4,"target":"木"}
 ],
 "惶然的贝壳": [
  {"name":"受击或分摊","stats":{"cd":1},"max":12,"target":"team"}
 ],
 "离别变奏曲": [
  {"name":"消耗灵光","stats":{"dmg":0},"max":20,"target":"team"}
 ],
 "纵情一曲": [
  {"name":"星灵感人数","stats":{"dmg":0},"max":4,"target":"星"}
 ],
 "秒针栖息地": [
  {"name":"吟诵中","stats":{"pen":0}},
  {"name":"额外行动","stats":{"cd":1},"max":3}
 ],
 "无韵律跳步": [
  {"name":"消耗激情","stats":{"genesis":0},"max":25},
  {"name":"吟诵中·仅中毒","stats":{"genesis":2},"max":5}
 ],
 "微渺的愿景": [
  {"name":"首次专注或失控","stats":{"atkPct":0},"target":"team"}
 ],
 "迷途以外": [
  {"name":"仪式后·二阶或三阶","stats":{"dmg":[1,2]},"target":"team"}
 ],
 "第三次信任": [
  {"name":"触发子弹后","stats":{"cd":0}},
  {"name":"布设术阵","stats":{"incant":1,"ult":2},"target":"team"}
 ],
 "非物质真情": [
  {"name":"吟诵中","stats":{"crit":0,"cd":1},"max":4},
  {"name":"契约双方释放咒语","stats":{"dmg":2},"max":10,"target":"pair"}
 ],
 "留置心底": [
  {"name":"智灵感","stats":{"pen":0}},
  {"name":"目标麻痹或眩晕","stats":{"dmg":1},"max":3}
 ],
 "落于现象": [
  {"name":"星灵感","stats":{"cd":0}},
  {"name":"额外行动后","stats":{"genesis":1},"max":5}
 ],
 "寻入夜深处": [
  {"name":"单体咒语后额外行动","stats":{"incant":0}},
  {"name":"连续单体咒语","stats":{"cd":1},"max":3}
 ],
 "女佣看见了": [
  {"name":"术阵·仅中毒","stats":{"genesis":0},"target":"team"},
  {"name":"自身中毒额外加成","stats":{"genesis":1}}
 ],
 "无人问津": [
  {"name":"木灵感","stats":{"dmg":0}},
  {"name":"目标噩梦","stats":{"pen":1},"max":3}
 ],
 "绘声绘色": [
  {"name":"星灵感","stats":{"ult":0}},
  {"name":"群体仪式全暴击后","stats":{"dmg":1},"max":3}
 ],
 "漫行如泉流": [
  {"name":"属性提升和力场","stats":{"crit":0}},
  {"name":"原生灵感群体增益后","stats":{"incant":1,"ult":1},"max":4}
 ],
 "不可诉之轻": [
  {"name":"自身燃烧","stats":{"incant":0}},
  {"name":"群体反击后","stats":{"atkPct":1},"max":6}
 ],
 "自食苦果": [
  {"name":"群体治疗后","stats":{"incant":0,"ult":0},"max":5}
 ],
 "黯然失色": [
  {"name":"木灵感·仅中毒","stats":{"genesis":2}}
 ],
 "渐近的雨声": [
  {"name":"反击本源创伤","stats":{"genesis":1}}
 ],
 "勇敢者赠言": [
  {"name":"本源攻击","stats":{"genesis":2}}
 ],
 "行进的步音": [
  {"name":"智灵感","stats":{"crit":0}},
  {"name":"至少两种特殊状态","stats":{"incant":1}},
  {"name":"特殊状态与力场·额外加成","stats":{"incant":2,"crit":3}}
 ],
 "踽踽独行": [
  {"name":"木灵感","stats":{"crit":0}},
  {"name":"单体仪式","stats":{"cd":1},"filter":"ult"}
 ],
 "形影相随": [
  {"name":"增益咒语·单体计两次","stats":{"atkPct":1},"max":20}
 ],
 "故尝试证明": [
  {"name":"星灵感","stats":{"incant":0}},
  {"name":"仪式后单体攻击","stats":{"dmg":1},"max":3}
 ],
 "无声注视": [
  {"name":"回合开始","stats":{"dmg":1},"max":4}
 ],
 "夜夜亦然": [
  {"name":"生命低于80%","stats":{"dmg":1}},
  {"name":"未被削弱","stats":{"incant":2}}
 ],
 "另一个故事": [
  {"name":"二阶计一次·三阶计两次","stats":{"dmg":0},"max":8},
  {"name":"回合消耗至少两点灵光","stats":{"incant":3}}
 ],
 "敲响这窄门": [
  {"name":"目标燃烧","stats":{"dmg":0}},
  {"name":"群体额外行动","stats":{"incant":1}}
 ],
 "齿轮之外": [
  {"name":"目标无增益或提升","stats":{"crit":0,"cd":0}}
 ],
 "昨日往事": [
  {"name":"原生灵感","stats":{"pen":0}},
  {"name":"目标生命低于75%","stats":{"pen":2}}
 ],
 "此刻无新事": [
  {"name":"兽灵感","stats":{"pen":0}},
  {"name":"吟诵中群攻","stats":{"dmg":1}}
 ],
 "在四方城外": [
  {"name":"单体额外攻击后","stats":{"cd":0},"max":10},
  {"name":"叠满十层","stats":{"crit":1}}
 ],
 "茶歇时间": [
  {"name":"目标缴械或缄默","stats":{"dmg":0}}
 ],
 "漫长悄悄话": [
  {"name":"至少两种状态增益","stats":{"dmg":0}},
  {"name":"使用增益咒语后","stats":{"atkPct":1},"max":2}
 ],
 "勇往直前": [
  {"name":"目标属性削弱","stats":{"cd":0}}
 ],
 "请保持平衡": [
  {"name":"无克制·普通或原生","stats":{"dmg":[0,1]}}
 ],
 "沉默与向往": [
  {"name":"额外行动","stats":{"dmg":0,"genesis":1}}
 ],
 "荒唐余生": [
  {"name":"护盾下单体攻击","stats":{"incant":0}}
 ],
 "食足餮满": [
  {"name":"生命低于80%","stats":{"pen":1}}
 ],
 "可度量之心": [
  {"name":"获得激情·3点或至少4点","stats":{"ult":[0,1]}}
 ],
 "在仙境之外": [
  {"name":"暴击率提升","stats":{"crit":1}}
 ],
 "掌声如雷鸣": [
  {"name":"单体攻击暴击","stats":{"cd":0}}
 ],
 "夜色亵渎者": [
  {"name":"目标至少两种异常","stats":{"dmg":0}}
 ],
 "跳房子游戏": [
  {"name":"击败敌人","stats":{"ult":0},"max":4}
 ],
 "美丽新世界": [
  {"name":"仪式后下次普通咒语","stats":{"incant":0}}
 ],
 "远大前程": [
  {"name":"持有属性提升","stats":{"ult":0}}
 ],
 "午后小憩": [
  {"name":"单体攻击暴击后","stats":{"cd":0},"max":4}
 ],
 "无束无拘": [
  {"name":"目标生命高于50%","stats":{"dmg":1}}
 ],
 "明日亦然": [
  {"name":"释放仪式","stats":{"crit":0},"filter":"ult"}
 ],
 "心驰神往": [
  {"name":"目标削弱或异常","stats":{"dmg":0}}
 ]
};

// 角色 stats 直接填写加成。数组表示多个档位，portraits 指定塑造升级后的替换值。
const body={
 "6": [
  {"name":"目标削弱、异常或控制","stats":{"dmg":16},"portraits":{"2":{"dmg":24}}},
  {"name":"仪式消耗灵光·目标负面种类","stats":{"multBonus":75},"max":4,"filter":"ult","cap":[5,6],"portraits":{"1":{"multBonus":100},"4":{"multBonus":125}}}
 ],
 "37": [
  {"name":"本源的运算·入场","stats":{"crit":20},"enabled":true,"portraits":{"1":{"crit":40}}},
  {"name":"数维的感知","stats":{"atkPct":10},"target":"team"},
  {"name":"咒语附加本源","stats":{"pureAtk":40},"enabled":true},
  {"name":"启迪","stats":{"genesis":100}}
 ],
 "新巴别塔": [
  {"name":"护主本能","stats":{"defPct":5},"max":5},
  {"name":"忠诚伙伴","stats":{"defPct":25}},
  {"name":"旧观念 · 防御转本源","stats":{"pureDef":80},"filter":"s1","enabled":true},
  {"name":"獠牙伙伴 · 反击一次","stats":{"pureDef":100},"filter":"s0","enabled":true}
 ],
 "尼克·波顿": [
  {"name":"单体增强 · 现实防御","stats":{"defPct":[25,30,35]},"target":"target"}
 ],
 "十四行诗": [
  {"name":"持有增益","stats":{"dmg":15}},
  {"name":"劝勉·其九","stats":{"dmg":[15,20,25]},"target":"team"},
  {"name":"劝勉·自身穿透","stats":{"pen":10},"portraits":{"3":{"pen":15}}},
  {"name":"仪式·持有增益","stats":{"pen":8,"multBonus":100},"filter":"ult","portraits":{"1":{"pen":16},"4":{"pen":24},"5":{"pen":32}}}
 ],
 "柏林以东": [
  {"name":"目标处于削弱、异常或控制","stats":{"dmg":20}},
  {"name":"注意墙外","stats":{"dmg":[15,20,25],"realShred":[15,20,25]},"target":"team"},
  {"name":"小心袖口 · 目标削弱或异常","stats":{"multBonus":30},"filter":"s1","portraits":{"2":{"multBonus":45}}}
 ],
 "牙仙": [
  {"name":"乳牙收藏家·消耗五颗","stats":{"crit":15,"cd":15},"target":"team","portraits":{"5":{"crit":25,"cd":25}}},
  {"name":"明昧","stats":{"crit":25},"max":20,"target":"team"},
  {"name":"坏齿舞曲","stats":{"crit":30},"filter":"ult"}
 ],
 "维拉": [
  {"name":"慷慨之歌或热忱之歌","stats":{"crit":20,"cd":20},"target":"target","portraits":{"1":{"crit":30,"cd":30},"3":{"crit":40,"cd":40}}},
  {"name":"精神创伤角色额外加成","stats":{"crit":10,"cd":20},"target":"target","filter":"mental"},
  {"name":"热忱之歌·主目标追加","stats":{"multBonus":[50,120,200]},"special":"main","target":"target","filter":"incant","portraits":{"2":{"multBonus":[80,150,230]},"4":{"multBonus":[110,180,260]}},"options":["一阶","二阶","三阶"]}
 ],
 "露西": [
  {"name":"数据迭代","stats":{"atkPct":4},"max":5,"portraits":{"3":{"atkPct":6},"5":{"atkPct":8}}},
  {"name":"实用主义","stats":{},"special":"strong","hint":"视为克制，克制系数 1.4 倍，二塑 1.5 倍","portraits":{"2":{}}},
  {"name":"质量加速·消耗电能","stats":{"multBonus":[60,90,150]},"filter":"s1","byRank":true},
  {"name":"电荷制导·目标不足三个","stats":{"multBonus":[40,60,100]},"filter":"s2","byRank":true},
  {"name":"领袖影响","stats":{},"target":"others","special":"allyAffinity","hint":"仅在友方克制时生效，克制系数加 0.1，二塑加 0.2","portraits":{"2":{}}}
 ],
 "红弩箭": [
  {"name":"至终的仪式","stats":{"crit":20},"filter":"ult"}
 ],
 "环状水星": [
  {"name":"行动区 · 二阶咒语","stats":{"multBonus":30},"max":9,"special":"mercury","filter":"s1","hint":"与三阶合计上限 250%"},
  {"name":"行动区 · 三阶咒语","stats":{"multBonus":50},"max":5,"special":"mercury","filter":"s1","hint":"与二阶合计上限 250%"},
  {"name":"自我的聚焦","stats":{"crit":[20,25,30]},"target":"team"},
  {"name":"宇宙能量至少9层","stats":{"cd":30},"target":"team","portraits":{"2":{"cd":50}}},
  {"name":"宇宙能量至少16层","stats":{"incant":20},"target":"team","portraits":{"2":{"incant":30}}}
 ],
 "伊索尔德": [
  {"name":"意愿的自由","stats":{"cd":[25,35,50],"realShred":15},"target":"team"},
  {"name":"意愿的自由·目标燃烧","stats":{"realShred":5},"target":"team"},
  {"name":"激昂","stats":{"dmg":50},"target":"team"},
  {"name":"幕间曲或终曲","stats":{"pen":[30,50]},"filter":"s1"}
 ],
 "北方哨歌": [
  {"name":"入场双暴","stats":{"crit":10,"cd":10},"enabled":true,"portraits":{"2":{"crit":25,"cd":25}}},
  {"name":"尺度","stats":{"crit":3,"cd":3},"max":15},
  {"name":"消耗灵光时溢暴转化","stats":{"overflow":100,"multBonus":[60,90,150]},"filter":"s1","byRank":true,"portraits":{"1":{"multBonus":[90,130,200]},"5":{"multBonus":[110,160,240]}}}
 ],
 "小春雀儿": [
  {"name":"往日怀表 · 削弱、异常或控制","filter":"s1","stats":{"multBonus":[20,30,50]},"portraits":{"2":{"multBonus":[40,60,100]}},"byRank":true},
  {"name":"表象与真实之间","stats":{"crit":40,"overflow":100},"filter":"ult","portraits":{"1":{"crit":70},"4":{"crit":100}}},
  {"name":"指间镜片","stats":{"pen":30},"filter":"s2","portraits":{"3":{"pen":40}}},
  {"name":"弱点感知","stats":{"realShred":20,"cd":20},"target":"team"}
 ],
 "百夫长": [
  {"name":"持有激情","stats":{"dmg":6},"max":5},
  {"name":"全胜将军·激情","stats":{"multBonus":[8,12,20]},"max":5,"filter":"s1","byRank":true,"portraits":{"1":{"multBonus":[14,21,35]},"5":{"multBonus":[18,27,45]}}}
 ],
 "葛天": [
  {"name":"骨相","stats":{"realShred":15},"target":"team"},
  {"name":"谶语之域·诫","stats":{"crit":20,"cd":20},"portraits":{"2":{"crit":30,"cd":30},"5":{"crit":50,"cd":50}}}
 ],
 "曲娘": [
  {"name":"消耗六层酒浆","stats":{"pen":100},"filter":"ult"},
  {"name":"不足三名敌人·缺少人数","stats":{"multBonus":100},"max":2,"filter":"s0","portraits":{"1":{"multBonus":150}}}
 ],
 "星锑": [
  {"name":"躁动的心","stats":{"crit":50,"overflow":100}}
 ],
 "远旅": [
  {"name":"明昧","stats":{"crit":25},"max":20,"target":"team"},
  {"name":"仪式·目标明昧","stats":{"multBonus":100},"filter":"s0","portraits":{"1":{"multBonus":175},"3":{"multBonus":250},"4":{"multBonus":325},"5":{"multBonus":400}}}
 ],
 "婴儿蓝": [
  {"name":"咳咳剂","stats":{"dmg":[15,20,25]},"target":"team"},
  {"name":"过家家·二阶或三阶","stats":{"mentalShred":[25,35]},"target":"team"}
 ],
 "泥鯭的士": [
  {"name":"百合灵水","stats":{"dmg":[15,20,30]},"target":"team"},
  {"name":"捉鬼时间·强化后","stats":{"dmg":15,"pen":15}}
 ],
 "鬃毛沙砾": [
  {"name":"万物之灵 · 主目标追加","filter":"s0","special":"main","stats":{"multBonus":250},"enabled":true},
  {"name":"万物之灵 · 主目标暴击","filter":"s0","special":"mainCrit","stats":{"crit":20},"portraits":{"2":{"crit":60},"5":{"crit":100}},"enabled":true,"hint":"仅主目标，溢出暴击率转为暴击创伤"},
  {"name":"通灵之媒","stats":{"dmg":[10,20,30],"shred":15},"target":"team"}
 ],
 "兔毛手袋": [
  {"name":"固有习性·命中后","stats":{"dmg":20},"target":"team"}
 ],
 "未锈铠": [
  {"name":"敌方每损失20%生命","stats":{"dmg":10,"pen":10},"max":5},
  {"name":"激昂","stats":{"dmg":50}}
 ],
 "温妮弗雷德": [
  {"name":"长生之血·强化后","stats":{"dmg":5},"max":5},
  {"name":"永生之血","stats":{"dmg":25}}
 ],
 "洁西卡": [
  {"name":"目标中毒","stats":{"dmg":20}},
  {"name":"白绒毯·中毒层数","stats":{"multBonus":[40,60,100]},"max":3,"filter":"s1","byRank":true,"special":"poison"}
 ],
 "皮克勒斯": [
  {"name":"皮克勒斯如是说","stats":{"dmg":30},"target":"team","portraits":{"2":{"dmg":40}}},
  {"name":"命题澄清·额外创伤","portraits":{"3":{"multBonus":[80,120,200]}},"stats":{"multBonus":[50,75,125]},"filter":"s1","byRank":true},
  {"name":"命题澄清·穿透","stats":{"pen":25},"filter":"s2","byRank":true}
 ],
 "小瑞安侬": [
  {"name":"灵犀 · 黑莓唤回术","filter":"s4","stats":{"multBonus":150},"max":5,"cap":[2,7],"portraits":{"2":{"multBonus":300},"5":{"multBonus":500}}},
  {"name":"群鸟之歌","stats":{"incant":30,"ult":30},"target":"team","portraits":{"1":{"incant":45,"ult":45}}},
  {"name":"加护·降低暴击防御","stats":{"cd":15},"target":"team","portraits":{"3":{"cd":20}}},
  {"name":"加护·提升创伤","stats":{"dmg":15},"target":"team","portraits":{"3":{"dmg":20}}},
  {"name":"灵犀·额外暴击防御降低","stats":{"cd":3},"max":5,"target":"team","cap":[3,7]},
  {"name":"灵犀·额外创伤","stats":{"dmg":3},"max":5,"target":"team","cap":[3,7]}
 ],
 "命名日": [
  {"name":"仪式伤害提升","stats":{"dmg":50},"target":"team","filter":"ult"},
  {"name":"群体增强","stats":{"dmg":20},"target":"team"},
  {"name":"礼仪","stats":{"ult":3},"max":100,"target":"target"}
 ],
 "邓肯先生": [
  {"name":"致命小调 · 目标生命低于 50%","filter":"s1","stats":{"pureAtk":[60,90,150]},"byRank":true,"portraits":{"1":{"pureAtk":[100,150,250]}},"hint":"按命中目标均满足条件估算"},
  {"name":"子弹种类","stats":{"crit":10},"max":20,"filter":"ult","portraits":{"2":{"crit":20}}}
 ],
 "阿夫西维": [
  {"name":"前方友方·入场","stats":{"dmg":10},"target":"front"},
  {"name":"自身与前方友方","stats":{"dmg":10},"target":"frontSelf","portraits":{"5":{"dmg":15}}},
  {"name":"前方友方人数","stats":{"atkPct":5},"max":3},
  {"name":"激昂","stats":{"dmg":50},"target":"frontSelf"}
 ],
 "J": [
  {"name":"生命低于50%","stats":{"crit":20}},
  {"name":"硬度测试·自身燃烧层数","stats":{"dmg":1},"max":99,"target":"team"},
  {"name":"主目标溢出燃烧","stats":{"multBonus":10},"filter":"s0","special":"main","max":99,"portraits":{"4":{"multBonus":15}}}
 ],
 "芭卡洛儿": [
  {"name":"回合开始","stats":{"dmg":5}},
  {"name":"累计启示","stats":{"dmg":2.5},"max":99},
  {"name":"即兴咒语攻击次数","target":"team","stats":{"crit":7.5,"cd":7.5},"max":99,"portraits":{"2":{"crit":15,"cd":15}},"hint":"本次命中之前的攻击次数，仅即兴生效"},
  {"name":"即兴咒语强化","target":"team","stats":{"dmg":20},"max":2,"portraits":{"4":{"dmg":35}},"hint":"仅即兴生效，第二层为四重奏条件额外增伤"},
  {"name":"即兴·累计启示","stats":{"multBonus":15},"max":99,"filter":"s4"}
 ],
 "罗蕾莱": [
  {"name":"攻击类咒语","stats":{"dmg":15},"target":"team","portraits":{"3":{"dmg":20}}},
  {"name":"增益类咒语","stats":{"crit":15},"target":"team","portraits":{"5":{"crit":20}}},
  {"name":"群体增强","stats":{"cd":25},"target":"team"},
  {"name":"仪式·攻击类张数","stats":{"multBonus":20},"max":8,"filter":"ult","portraits":{"1":{"multBonus":40}}},
  {"name":"仪式·增益类张数","stats":{"crit":10},"max":8,"filter":"ult","portraits":{"2":{"crit":20}}},
  {"name":"仪式·减益类张数","stats":{"pen":20},"max":8,"filter":"ult","portraits":{"4":{"pen":30}}}
 ],
 "沙丝绒": [
  {"name":"增益或反制","stats":{"crit":15}},
  {"name":"攻击强化","stats":{"crit":25,"cd":25},"portraits":{"3":{"crit":35,"cd":35}},"filter":"s1"},
  {"name":"爆发力","stats":{"dmg":25}},
  {"name":"气势","stats":{"incant":20}}
 ],
 "伊戈尔": [
  {"name":"子弹种类","stats":{"ult":8},"max":10,"portraits":{"4":{"ult":11}}},
  {"name":"弹壳碎片","stats":{"multBonus":25},"max":99,"filter":"s0"},
  {"name":"仪式·主目标追加","stats":{"multBonus":900},"filter":"s0","special":"main","enabled":true,"portraits":{"3":{"multBonus":1150},"5":{"multBonus":1200}}}
 ],
 "和平乌鲁": [
  {"name":"群体增强","stats":{"dmg":15},"target":"team"},
  {"name":"目标燃烧","stats":{"pen":[25,30,35]},"filter":"s1","portraits":{"2":{"pen":[30,35,40]}},"byRank":true}
 ],
 "坦南特": [
  {"name":"钻石子弹","stats":{"realShred":30},"target":"team"}
 ],
 "玛丽莲": [
  {"name":"命中后双防降低","stats":{"shred":20},"target":"team"}
 ],
 "丽莎&路易斯": [
  {"name":"暴击防御降低","stats":{"cd":20},"target":"team","portraits":{"4":{"cd":[30,40,50]}}}
 ],
 "五色月": [
  {"name":"目标僵硬或石化","stats":{"pen":15}}
 ],
 "讣告人": [
  {"name":"逝者们的低语","stats":{"dmg":30},"target":"others","portraits":{"1":{"dmg":40},"5":{"dmg":50}}}
 ],
 "槲寄生": [
  {"name":"持有增益","stats":{"dmg":20}}
 ],
 "冬": [
  {"name":"生命高于50%","stats":{"pen":10}},
  {"name":"群体增强","stats":{"dmg":15},"target":"team"}
 ],
 "埃里克": [
  {"name":"敌方退场","stats":{"dmg":10},"target":"team"}
 ],
 "约翰·提托": [
  {"name":"自我治疗后","stats":{"dmg":20},"portraits":{"4":{"dmg":[25,30,40]}}}
 ],
 "狼群": [
  {"name":"其他友方退场","stats":{"dmg":10,"crit":10},"max":3},
  {"name":"脏东西·自身生命高于50%","stats":{"multBonus":[50,75,125]},"filter":"s1","byRank":true,"portraits":{"2":{"multBonus":[65,95,155]}}},
  {"name":"可怜虫·自身生命低于50%","stats":{"multBonus":[40,60,100]},"filter":"s2","byRank":true,"portraits":{"3":{"multBonus":[55,80,130]}}}
 ],
 "夏利": [
  {"name":"回合开始生命高于50%","stats":{"dmg":20}},
  {"name":"赐你雷电·自身增益","stats":{"multBonus":[40,60,100]},"filter":"s1","byRank":true,"portraits":{"2":{"multBonus":[60,90,150]}}},
  {"name":"予你风暴·自身低血","stats":{"multBonus":[60,90,150]},"filter":"s2","byRank":true}
 ],
 "挖掘艺术": [
  {"name":"泡泡主义","stats":{"shred":15},"target":"team"}
 ],
 "白朗姆": [
  {"name":"跳帮·前进位数","stats":{"dmg":15},"max":3,"filter":"ult"}
 ],
 "玛蒂尔达": [
  {"name":"持有增益","stats":{"crit":15}},
  {"name":"至终的仪式","stats":{"crit":15},"filter":"ult","portraits":{"1":{"crit":23},"3":{"crit":31},"5":{"crit":39}}}
 ],
 "喀嚓喀嚓": [
  {"name":"处于隐现","stats":{"pen":30}}
 ],
 "气球派对": [
  {"name":"持有气球","stats":{"pen":50},"portraits":{"2":{"pen":70}},"filter":"s1"}
 ],
 "斯奈德": [
  {"name":"命中后","stats":{"dmg":20},"target":"team"}
 ],
 "铅玻璃": [
  {"name":"放射治疗","stats":{"dmg":15},"target":"team"}
 ],
 "拉拉泉": [
  {"name":"许愿失败","stats":{"dmg":20},"target":"team"}
 ],
 "红斗篷": [
  {"name":"银质子弹","stats":{"realShred":20},"target":"team"}
 ],
 "芭妮芭妮": [
  {"name":"宾至如归","stats":{"crit":25,"cd":25},"target":"team"},
  {"name":"本次攻击双暴","stats":{"crit":25,"cd":25},"portraits":{"2":{"crit":30,"cd":30}}}
 ],
 "金蜜儿": [
  {"name":"仪式后双暴","stats":{"crit":20,"cd":20}},
  {"name":"强化后额外双暴","stats":{"crit":10,"cd":10}},
  {"name":"粉浆电影·暴击","stats":{"crit":20},"filter":"s0","portraits":{"1":{"crit":30},"5":{"crit":40}},"enabled":true},
  {"name":"狂笑之兔·双暴","stats":{"crit":25,"cd":25},"filter":"s1","portraits":{"2":{"crit":30,"cd":30}},"enabled":true}
 ],
 "可燃点": [
  {"name":"振奋","stats":{"crit":15},"max":20},
  {"name":"火于之火","stats":{"cd":40},"filter":"s0","portraits":{"3":{"cd":70},"5":{"cd":100}},"enabled":true},
  {"name":"目标至少15层燃烧","stats":{"cd":40},"filter":"s0","portraits":{"3":{"cd":70},"5":{"cd":100}}},
  {"name":"小拳击手·预燃","stats":{"cd":40},"filter":"s1","portraits":{"1":{"cd":70}}}
 ],
 "伽菈波那": [
  {"name":"土星占卜","stats":{"dmg":24,"pen":12},"max":3,"filter":"ult"},
  {"name":"火星占卜","stats":{"cd":24},"max":3,"filter":"ult"},
  {"name":"盈月占卜","stats":{"incant":24},"max":3}
 ],
 "灰调蓝": [
  {"name":"真实淬炼","stats":{"dmg":20,"incant":10},"target":"team","portraits":{"2":{"dmg":30},"5":{"dmg":40}}},
  {"name":"精神创伤类额外加成","stats":{"incant":10,"ult":40},"target":"team","filter":"mental","portraits":{"2":{"ult":50},"5":{"ult":60}}},
  {"name":"伪装熔解","stats":{"crit":1,"cd":3},"max":20,"target":"team"}
 ],
 "库珀花环": [
  {"name":"每600点护盾","stats":{"crit":1.5,"dmg":1.2},"max":99,"target":"target","portraits":{"2":{"crit":2,"dmg":1.5}}},
  {"name":"即兴·累计启示","stats":{"multBonus":15},"max":99,"filter":"s4"}
 ],
 "格林杜尔": [
  {"name":"群体增强","stats":{"dmg":[30,40,50]},"target":"team"},
  {"name":"勇士尘酿鹰·仅额外行动","stats":{"dmg":[15,20,25]},"target":"team","portraits":{"4":{"dmg":[30,40,50]}}},
 ],
 "波泽蒂": [
  {"name":"可塑黏土","stats":{"crit":3,"cd":6},"max":15},
  {"name":"仪式消耗黏土","stats":{"ult":4},"max":15,"filter":"s0","special":"clay","portraits":{"4":{"ult":8}},"hint":"每枚另加 50% 全体倍率和 50% 主目标倍率，四塑各提升至 80%"},
  {"name":"泥土护身","stats":{"dmg":12},"max":3,"portraits":{"2":{"dmg":18}}}
 ],
 "狩勋女巫红弩箭": [
  {"name":"增压","stats":{"incant":6},"max":10,"portraits":{"4":{"incant":10}}},
  {"name":"弹药装填","stats":{"ult":2.5},"max":20,"portraits":{"4":{"ult":5}}},
  {"name":"消耗六层弹药装填","stats":{"ult":100,"cd":100,"pen":20,"multBonus":1800},"filter":"s0","portraits":{"3":{"multBonus":3600,"ult":180,"cd":180,"pen":50}}},
  {"name":"雷鸣引擎或极限速度","filter":"s1","stats":{"dmg":[10,20]},"options":["雷鸣引擎","极限速度"],"portraits":{"2":{}}},
  {"name":"试试杀手锏·主目标追加","stats":{"multBonus":900},"portraits":{"3":{"multBonus":1800}},"filter":"s0","special":"main","enabled":true}
 ],
 "伊芙琳": [
  {"name":"消耗五层推演","stats":{"ult":100},"filter":"s0","portraits":{"4":{"ult":120}}},
  {"name":"怪味构想至少六次","stats":{"dmg":80,"cd":80},"portraits":{"2":{"dmg":120,"cd":120}},"filter":"s0"},
  {"name":"消耗两层推演","stats":{"incant":80},"filter":"s1","portraits":{"3":{"incant":100}}},
  {"name":"仪式·怪味构想次数","stats":{"multBonus":800},"max":8,"filter":"s0","portraits":{"2":{"multBonus":1000}}},
  {"name":"怪味构想·本回合次数","stats":{"multBonus":500},"max":8,"filter":"s1","portraits":{"1":{"multBonus":800},"5":{"multBonus":1100}}}
 ],
 "德雷克": [
  {"name":"真实意志·暴击创伤","stats":{"cd":48},"target":"target","portraits":{"2":{"cd":60}}},
  {"name":"蝰蛇之火","stats":{"dmg":20},"target":"team","portraits":{"3":{"dmg":25}}},
  {"name":"真实意志·创伤加成","special":"shareDmg","target":"target","stats":{},"hint":"按德雷克创伤加成的 140% 计算，上限 78%，二塑提高至 160% 和 90%","portraits":{"2":{}}}
 ],
 "佩施塔": [
  {"name":"圆满结局","stats":{"cd":20,"dmg":20},"target":"target","portraits":{"2":{"cd":35,"dmg":35},"5":{"cd":50,"dmg":50}}},
  {"name":"砍创·基础结算","stats":{"pureHp":20},"portraits":{"4":{"pureHp":30}}}
 ],
 "银装小春雀儿": [
  {"name":"目标异常种类","stats":{"ult":8,"crit":8,"cd":15},"max":4,"target":"木","portraits":{"5":{"ult":10,"crit":10,"cd":18}}},
  {"name":"弱点暴露·仅额外行动","stats":{"dmg":30},"target":"team"},
  {"name":"仪式·异常种类","stats":{"multBonus":180},"max":4,"filter":"s0","portraits":{"4":{"multBonus":250}}}
 ],
 "诺拉": [
  {"name":"粉红武装","stats":{"incant":[15,20,30],"dmg":[15,20,30]},"portraits":{"5":{"incant":[20,30,40],"dmg":[20,30,40]}},"target":"team","filter":"incant"}
 ],
 "无名者": [
  {"name":"新生","stats":{"pen":15}},
  {"name":"自欺","stats":{"dmg":20},"target":"team","portraits":{"3":{"dmg":30}}},
  {"name":"自欺·纤弱者的自毁","filter":"s4","stats":{"crit":15,"cd":30},"portraits":{"3":{"crit":20,"cd":40}}},
  {"name":"茧中人·位于自毁左侧","stats":{"multBonus":[200,300,500]},"filter":"s1","byRank":true}
 ],
 "哑谜": [
  {"name":"破译仪","stats":{"cd":20},"target":"team","portraits":{"2":{"cd":30}}},
  {"name":"破译仪·移除密文","stats":{"dmg":2},"max":30,"target":"team","portraits":{"2":{"dmg":2.4},"3":{"dmg":2.8}},"cap":[1,40]}
 ],
 "鹭鸶剪": [
  {"name":"灵光点数","stats":{"ult":15},"max":99},
  {"name":"洞见天机·仅即兴","stats":{"incant":5},"max":99,"target":"team"},
  {"name":"消耗灵光·仅即兴","stats":{"dmg":20},"target":"team"},
  {"name":"景风","stats":{"incant":20,"dmg":20},"target":"target","portraits":{"4":{"dmg":35,"incant":35}}},
  {"name":"即兴·累计启示","stats":{"multBonus":15},"max":99,"filter":"s4"}
 ],
 "奠基石": [
  {"name":"创意迭代","stats":{"incant":4},"max":20,"portraits":{"2":{"incant":5},"5":{"incant":6}},"cap":[5,25]},
  {"name":"创意迭代·仅反击","stats":{"dmg":4},"max":20,"portraits":{"2":{"dmg":5},"5":{"dmg":6}},"cap":[5,25]},
  {"name":"复盘工序","stats":{"cd":40,"multBonus":[200,300,500]},"filter":"s1","byRank":true}
 ],
 "程和光": [
  {"name":"行空","stats":{"cd":15,"incant":35},"target":"target","portraits":{"1":{"cd":25,"incant":50}}},
  {"name":"羽刃","stats":{"multBonus":100},"max":10,"filter":"any","portraits":{"3":{"multBonus":200}},"special":"feather","hint":"每层追加仪式倍率，5 层提升创伤与仪式穿透，10 层仪式必暴"}
 ],
 "《湖边的女人》": [
  {"name":"立体主义","stats":{"dmg":25},"target":"target","portraits":{"2":{"dmg":40}}},
  {"name":"孤独心境","stats":{"dmg":20},"target":"team"},
  {"name":"容纳之物","stats":{"multBonus":50},"max":30,"filter":"s0"}
 ],
 "卡戎": [
  {"name":"颤栗","stats":{"pen":5},"max":10},
  {"name":"安魂","stats":{"crit":30},"target":"target"}
 ],
 "玛尔纱": [
  {"name":"苦痛代偿","stats":{"crit":2.5,"cd":2.5},"max":20},
  {"name":"修行","stats":{"crit":20,"overflow":50},"portraits":{"1":{"crit":30,"overflow":75},"5":{"crit":40,"overflow":100}}},
  {"name":"目标至少8层燃烧","stats":{"multBonus":[100,150,250]},"filter":"s1","byRank":true}
 ],
 "艾吉奥·奥迪托雷": [
  {"name":"潜行暗杀","stats":{"cd":30}}
 ],
 "菲林士多": [
  {"name":"目标异常层数","stats":{"pen":3},"max":10,"portraits":{"4":{"pen":4}}}
 ],
 "玛丽安娜": [
  {"name":"持有惊惧子弹","stats":{"crit":30},"target":"team"},
  {"name":"触发惊惧子弹","stats":{"overflow":80},"target":"team","portraits":{"5":{"overflow":100}}}
 ],
 "嚼嚼松果": [
  {"name":"攻击后","stats":{"dmg":30},"target":"team"},
  {"name":"消耗友谊徽标","stats":{"multBonus":50},"max":20,"filter":"s0","portraits":{"1":{"multBonus":75},"5":{"multBonus":100}}}
 ],
 "阿尔古斯": [
  {"name":"目标持有勘破","stats":{"pen":30,"crit":30},"filter":"ult"},
  {"name":"勘破","stats":{"dmg":15,"cd":15},"max":15,"target":"team","portraits":{"2":{"dmg":20,"cd":20},"4":{"dmg":25,"cd":25}},"per":{"0":2,"2":2.5,"4":3},"offset":0}
 ],
 "诺谛卡": [
  {"name":"白曚预警","stats":{"dmg":[15,20,25]},"target":"team"}
 ],
 "哒哒达利": [
  {"name":"始祖的金牌鼓舞","stats":{"dmg":30},"target":"others","portraits":{"3":{"dmg":35}}}
 ],
 "洛伦兹蝴蝶": [
  {"name":"余辉加成","stats":{"dmg":[2.5,5,15],"incant":[1,2,6]},"target":"team","max":6,"portraits":{"2":{"dmg":[5.5,8,18]},"3":{"incant":[5,6,10]},"4":{"dmg":[8.5,11,21]}}}
 ],
 "恐怖通": [
  {"name":"二阶及以上咒语","stats":{"dmg":20}},
  {"name":"忧惧","stats":{"dmg":25},"target":"team","filter":"mental"},
  {"name":"目标无属性提升或状态增益","stats":{"multBonus":[60,90,150]},"filter":"s2","byRank":true}
 ],
 "坎吉拉": [
  {"name":"目标状态异常","stats":{"ult":10}},
  {"name":"本次仪式","stats":{"ult":10},"filter":"s0","enabled":true},
  {"name":"玛瑙运势","stats":{"ult":15},"filter":"s0","hint":"按本次仪式说明额外计入一次"},
  {"name":"明昧","stats":{"crit":25},"max":20,"target":"team"},
 ],
 "苏芙比": [
 ],
 "先驱者": [
  {"name":"热忱之选","stats":{"crit":20,"cd":20},"portraits":{"5":{"crit":30,"cd":30}}},
  {"name":"促销方案","stats":{"dmg":20},"portraits":{"4":{"dmg":25}}},
  {"name":"换位目标·热忱之选","stats":{"crit":20,"cd":20},"target":"target","portraits":{"5":{"crit":30,"cd":30}}},
  {"name":"换位目标·促销方案","stats":{"dmg":20},"target":"target","portraits":{"4":{"dmg":25}}}
 ],
 "芦草结": [
  {"name":"枯荣阶段","stats":{"dmg":[-50,0,20,20],"crit":[0,0,0,20],"cd":[0,0,0,30]},"portraits":{"2":{"dmg":[-50,0,20,30]},"5":{"crit":[0,0,0,25],"cd":[0,0,0,40]}}},
  {"name":"赋予友方枯荣","stats":{"dmg":[-50,0,20,20],"crit":[0,0,0,20],"cd":[0,0,0,30]},"target":"others","portraits":{"2":{"dmg":[-50,0,20,30]},"5":{"crit":[0,0,0,25],"cd":[0,0,0,40]}}}
 ],
 "数羊羔": [
  {"name":"忧惧","stats":{"dmg":25},"target":"team","filter":"mental"}
 ],
 "爱兹拉": [
  {"name":"附加本源","stats":{"pureHp":[15,20,25]},"byRank":true,"filter":"s1","enabled":true,"portraits":{"4":{"pureHp":[20,25,35]}}},
  {"name":"易损","stats":{"dmg":25},"target":"team"},
  {"name":"明辨","stats":{"cd":40},"target":"team"}
 ],
 "告死鸟": [
  {"name":"电弧光","stats":{"atkPct":0.3},"max":60},
  {"name":"颤动电弧","stats":{"atkPct":0.3},"max":240},
  {"name":"高温焊合","stats":{"mentalShred":1},"max":50,"target":"team","portraits":{"1":{"mentalShred":2}}}
 ],
 "卡卡尼亚": [
  {"name":"移情 · 附加本源","stats":{},"options":["25%","50%","75%","100%"],"hint":"按当前移情占上限的比例计算潜意识或仪式伤害","portraits":{"3":{},"4":{},"5":{}}},
  {"name":"心理慰藉","stats":{"atk":300},"target":"target","portraits":{"1":{"atk":400}}},
  {"name":"心理慰藉·移情储量","stats":{},"target":"target","special":"empathy","options":["25%","50%","75%","100%"],"hint":"按移情上限比例追加攻击，基础攻击加成需开启「心理慰藉」","portraits":{"1":{},"3":{}}}
 ],
 "洛佩拉": [
  {"name":"术法子弹","stats":{"incant":25},"target":"front","portraits":{"5":{"incant":35}}},
  {"name":"仪式子弹","stats":{"ult":25},"target":"back","portraits":{"5":{"ult":35}}},
  {"name":"直击要害","stats":{},"target":"target","special":"shareCd","hint":"获得洛佩拉暴击创伤的 10%，二塑 15%","portraits":{"2":{}}},
  {"name":"坩埚军火库","stats":{"crit":40},"target":"team","portraits":{"1":{"crit":50}}},
  {"name":"军火库·触发子弹的种类","stats":{"overflow":40},"max":5,"target":"team","per":{"0":10},"offset":0,"portraits":{"1":{"overflow":65}}}
 ],
 "马库斯": [
  {"name":"标注·向更远处回望","stats":{"multBonus":200},"filter":"s0"},
  {"name":"标注·于灯火中","stats":{"multBonus":[30,40,75]},"filter":"s2","byRank":true}
 ],
 "阿莱夫": [
  {"name":"答案","stats":{"incant":10},"max":4,"target":"team","portraits":{"4":{"incant":15}}},
  {"name":"解读","stats":{"mentalShred":10,"dmg":10},"max":8,"target":"team","per":{"0":2,"2":3,"5":5},"offset":1},
  {"name":"即兴·累计启示","stats":{"multBonus":15},"max":99,"filter":"s4"}
 ],
 "乌尔里希": [
  {"name":"结构分析","stats":{"dmg":30},"target":"team"},
  {"name":"结构分析·密钥","stats":{"dmg":4},"max":15,"target":"team","portraits":{"1":{"dmg":5.5}}},
  {"name":"礼仪·仪式威力","stats":{"ult":3},"max":100,"target":"target"},
  {"name":"频率分析","stats":{"ult":30},"target":"team"},
  {"name":"频率分析·密钥","stats":{"ult":4},"max":15,"target":"team","portraits":{"1":{"ult":5.5}}}
 ],
 "图图石子": [
  {"name":"象形贝壳·仅额外行动","stats":{"dmg":5,"cd":5},"max":12,"target":"team","portraits":{"5":{"dmg":6,"cd":6}},"cap":[1,16]}
 ],
 "阿利克西欧斯": [
  {"name":"伊述之血","stats":{"multBonus":80},"max":5,"filter":"ult","portraits":{"4":{"multBonus":100}}}
 ],
 "莫莉德尔": [
  {"name":"教条","stats":{"ult":20},"portraits":{"5":{"ult":30}}}
 ],
 "梁月": [
  {"name":"驱厉","stats":{"dmg":0.8},"max":30,"target":"team","portraits":{"4":{"dmg":1}},"cap":[4,40]}
 ],
 "拉莫纳": [
  {"name":"灵魂溶剂·转化中毒","stats":{"pureAtk":50},"max":99,"portraits":{"2":{"pureAtk":75},"5":{"pureAtk":100}}}
 ],
 "卡珊德拉": [
  {"name":"斯巴达踢击 · 目标眩晕","stats":{"multBonus":100},"filter":"s4"},
  {"name":"致命伤·刺杀每差100点暴击技巧","stats":{"final":1},"max":99}
 ],
 "冷周六": [
  {"name":"石棉鳞片","stats":{"multBonus":[60,100,150]},"filter":"s1","byRank":true}
 ],
 "天使娜娜": [
  {"name":"仪式·全场异常种数","stats":{"multBonus":60},"max":20,"filter":"s0","portraits":{"3":{"multBonus":100},"5":{"multBonus":140}}},
  {"name":"餍足的一餐·目标异常种数","stats":{"multBonus":[40,60,100]},"max":20,"filter":"s1","byRank":true}
 ],
 "斯普特尼克": [
  {"name":"公转惯性·自身生命达标","stats":{"multBonus":[60,90,150]},"filter":"s1","byRank":true}
 ],
 "帕米埃": [
  {"name":"强权 · 附加本源","stats":{"pureAtk":[0,50,100]},"filter":"s1","byRank":true,"enabled":true},
  {"name":"仪式·附加本源","stats":{"pureAtk":100},"filter":"s0","enabled":true,"portraits":{"1":{"pureAtk":130},"3":{"pureAtk":170},"5":{"pureAtk":210}}}
 ],
 "宽檐帽": [
  {"name":"仪式后·现实减防","stats":{"realShred":20},"target":"team"},
  {"name":"同乘·额外行动","target":"target","special":"ride","stats":{},"hint":"获得宽檐帽攻击的 5%，五塑提升至 8%","portraits":{"5":{}}}
 ],
 "蓝手帕": [
  {"name":"为您效劳","stats":{"genesis":15},"enabled":true,"portraits":{"4":{"genesis":35}}},
  {"name":"累日的拍抚","stats":{"genesis":[15,25,35],"crit":15},"target":"team","portraits":{"2":{"genesis":[30,40,50],"crit":25}}},
  {"name":"累日的拍抚·目标中毒","stats":{"crit":5},"target":"team"},
  {"name":"请进、请进·中毒个数","stats":{"pureAtk":30},"max":99,"filter":"s0","portraits":{"1":{"pureAtk":50},"3":{"pureAtk":70}}}
 ],
 "笃笃骨": [
  {"name":"毒咒·基础结算","stats":{"pureAtk":20},"max":10,"portraits":{"1":{"pureAtk":24}}},
  {"name":"毒咒·仅中毒伤害","stats":{"genesis":5},"max":10,"target":"team"}
 ],
 "贝丽尔": [
  {"name":"光晕·回合末结算","stats":{"pureAtk":4},"max":30,"cap":[2,35],"portraits":{"5":{}}}
 ],
 "纸信圈儿": [
  {"name":"风速·力场下额外行动","stats":{"dmg":2,"genesis":2},"max":50,"target":"team","portraits":{"3":{"dmg":2.5,"genesis":2.5}}}
 ]
};

// 原有方案按满层计入这几张心相，沿用旧开关 ID。
const stackCards={
 '大娱乐至上':{name:'释放单体仪式后',stats:{dmg:0},max:3,legacy:'三层'},
 '家庭指导员':{name:'反击次数',stats:{ult:0},max:3,legacy:'反击三层'},
 '流浪即兴曲':{name:'受到伤害',stats:{ult:1},target:'team',max:6,legacy:'满层'},
 '食梦者之梦':{name:'受到伤害',stats:{cd:1},target:'team',max:4,legacy:'满层'}
};
const has=(m,p)=>m.portrait>=p&&!m.off?.includes('塑造·'+p);
const counterRatio=m=>has(m,4)?130:has(m,3)?120:has(m,1)?110:100;
const scopeNames={self:'自身',team:'全队',target:'单体目标',others:'其他友方',pair:'自身和目标',back:'后方友方',front:'前方友方',frontSelf:'自身和前方',木:'木灵感队员',星:'星灵感队员'};
const filterNames={any:'全部出手',ult:'仅仪式',incant:'仅普通咒语',real:'仅现实',mental:'仅精神',genesis:'仅本源'};
const limit=(x,max)=>Math.max(1,Math.min(Math.floor(Number(x)||1),max));
function penetration(line,skill){
 return line.startsWith('【'+skill.name+'】')&&Number(line.match(/穿透率提升的效果变为(\d+)%/)?.[1]);
}
function rules(m,db){
 const rows=[];
 function push(def,cube='',percentages=[]){
  const id=def.legacy?'心相·'+cube+' · '+def.legacy:(cube?'心相·'+cube:'本体')+'·'+(def.branch?def.branch+'·':'')+def.name;
  const legacy=def.event&&({'勇士尘酿鹰 · 独立追击':'无影猎手·勇士尘酿鹰追击','中毒 · 回合末':'中毒结算次数'})[def.name];
  const prior=legacy&&m.conditions?.['本体·'+legacy];
  const cfg=m.conditions?.[id]||(prior?.on?{...prior,rank:m.rank}:{}),base={...def.stats};
  for(const [p,d] of Object.entries(def.portraits||{}))if(has(m,+p))Object.assign(base,d);
  const tiers=Math.max(def.options?.length||1,...Object.values(base).map(x=>Array.isArray(x)?x.length:1));
  // 99、999 是自由输入的保护上限，不能视作游戏里的叠层上限。
  const full=m.fullBuffs&&!def.event&&![99,999].includes(def.max)&&
   !['光晕·回合末结算','砍创·基础结算','毒咒·基础结算'].includes(def.name);
  const rank=limit(def.byRank?m.rank:(cfg.rank??(full?tiers:1)),tiers);
  let max=def.max||1;
  if(def.cap&&has(m,def.cap[0]))max=def.cap[1];
  if(m.id==='贝丽尔'&&def.name.startsWith('光晕')&&has(m,5))max=40;
  if(cube==='形影相随')max=Math.ceil(10/percentages[1]);
  if(m.id==='露西'&&def.name==='数据迭代'&&has(m,5))max=6;
  if(m.id==='小瑞安侬'&&def.filter==='s4'&&has(m,5))max=10;
  if(def.special==='mainCrit'&&T.dream(m).branch?.id===307202&&T.dream(m).stage>=4)return;
  const stacks=def.fixed||limit(cfg.stacks??(def.legacy||full?max:1),max),values={};
  for(const [key,v] of Object.entries(base)){
   const raw=Array.isArray(v)?v[rank-1]:v;
   let value=cube?percentages[raw]:raw;
   if(def.per){
      const tier=Object.keys(def.per).filter(k=>k==='0'||has(m,+k)).pop();
      values[key]=value+def.per[tier]*(stacks-def.offset);
   }else if(cube==='形影相随')values[key]=Math.min(10,value*stacks);
   else values[key]=value*stacks;
  }
  if(def.name==='移情 · 附加本源'){
   const scale=(has(m,3)?.3:.2)*rank/4;
   values.pureHp=scale*(m.skill==='s0'?(has(m,5)?1300:1000):(has(m,4)?[270,310,350]:[180,220,260])[m.rank-1]);
  }
  if(def.name==='雷鸣引擎或极限速度'){
   values.dmg=(10*m.rank+(has(m,2)?20:0))*rank;
   values.multBonus=(has(m,2)?600:400)*m.rank*rank;
  }
  if(m.id==='芭卡洛儿'&&def.name==='即兴咒语强化'&&stacks===2&&has(m,4))values.dmg=55;
  if(def.special==='poison')values.multBonus=base.multBonus[rank-1]*(1+(stacks-1)/2);
  if(def.special==='feather'&&stacks>=5){
   values.dmg=has(m,3)?30:15;values.pen=30;
  }
  if(m.id==='新巴别塔'&&def.filter==='s1')values.pureDef=(has(m,2)?[100,150,250]:[80,120,200])[m.rank-1];
  if(m.id==='新巴别塔'&&def.filter==='s0')values.pureDef=counterRatio(m);
  if(def.name==='咒语附加本源')values.pureAtk=[40,60,100][m.rank-1];

  if(m.id==='柏林以东'&&def.filter==='s1')values.multBonus=(has(m,2)?[45,65,100]:[30,45,75])[m.rank-1];
  const previous=name=>rows.find(r=>r.cube===cube&&r.name===name&&r.on);
  if(cube==='行进的步音'&&def.name.includes('力场')&&previous('至少两种特殊状态'))values.incant-=percentages[1];
  if(cube==='以饰真相'&&def.name.includes('30%')&&!previous('目标生命低于50%'))values.dmg+=percentages[1];
  if(cube==='收到请回答'&&def.fixed){
   values.crit=12*percentages[0]-(previous('额外行动·单体攻击')?.values.crit||0);
   values.cd=12*percentages[1]-(previous('额外行动·单体增强')?.values.cd||0);
  }
  const required=cube&&!def.name.includes('人数')&&(def.name.match(/^([星岩木兽灵智])灵感/)?.[1]||def.name.match(/^灵感为([星岩木兽灵智])/)?.[1]);
  const blocked=required&&!db.chars[m.id].afflatus.includes(required)?'仅限'+required+'灵感佩戴者':'';
  if(def.name==='心相暴击率翻倍')values.crit=db.psychubes[m.cube].stat==='暴击率'?db.psychubes[m.cube].value:0;
  rows.push({id,cube,event:def.event,level:def.level,boost:(def.boost||0)*stacks,shareHP:def.shareHP,sumLife:def.sumLife,poisonAtk:def.poisonAtk,special:def.special,options:def.options,hint:def.hint,byRank:def.byRank,group:def.group||(cube?'cube':'body'),name:def.name,target:def.target||'self',filter:def.filter||'any',
    intrinsic:def.special==='clay'||def.special==='mercury'||['强权 · 附加本源','雷鸣引擎或极限速度','移情 · 附加本源','致命小调 · 目标生命低于 50%','往日怀表 · 削弱、异常或控制','灵犀 · 黑莓唤回术'].includes(def.name)||def.name==="请进、请进·中毒个数"||def.name==="仪式·附加本源"||['咒语附加本源','附加本源','旧观念 · 防御转本源','獠牙伙伴 · 反击一次'].includes(def.name),
    levels:Object.keys(def.portraits||{}).map(Number),blocked,on:!blocked&&(cfg.on??(def.legacy?def.enabled&&!m.off?.includes(id):!!def.enabled||!!full)),values,rank,tiers,max,stacks});
 }
 for(const def of body[m.id]||[])push(def);
 if(m.id==='红弩箭'&&db.psychubes[m.cube].stat==='暴击率')push({name:'心相暴击率翻倍',stats:{crit:0},enabled:true});
 for(const skill of db.chars[m.id].skills){
  const text=skill.desc[Math.min(m.rank,T.rankCount(skill))-1];
  const bonus=text.match(/若目标(当前生命[^，]+|处于【属性削弱】【状态异常】【控制】中)，则额外造成(\d+)%(?:现实|精神)创伤/);
  if(bonus&&m.id!=='柏林以东'){
   const portraits={};
   db.chars[m.id].portray.forEach((line,i)=>{
    if(!line.startsWith('【'+skill.name+'】'))return;
    const ratio=line.match(/(?:额外|若目标.+造成的)(?:的)?(?:现实|精神)创伤提升至([\d/]+)%/);
    if(ratio)portraits[i+1]={multBonus:Number(ratio[1].split('/')[m.rank-1])};
   });
   push({name:skill.name+' · '+bonus[1],stats:{multBonus:+bonus[2]},filter:skill.id,portraits});
  }
  const pen=Number(text.match(/本次攻击穿透率提升(\d+)%/)?.[1]);
  if(pen&&!['伊索尔德','小春雀儿','双生舞伶','曲娘','皮克勒斯','气球派对','十四行诗'].includes(m.id)){
   const portraits={};
   db.chars[m.id].portray.forEach((line,i)=>{
    const v=penetration(line,skill);
    if(v)portraits[i+1]={pen:v};
   });
   if(m.id==='梁月')portraits[4]={pen:[0,40,100][m.rank-1]};
   push({name:skill.name+' · 穿透',stats:{pen},filter:skill.id,enabled:true,portraits});
  }
 }
 T.extend(m,db,has,push,rows);
 for(const [id,amp] of [[m.cube,m.amp],[m.cube2,m.amp2]]){
  if(!id||(!gear[id]&&!stackCards[id])||rows.some(row=>row.cube===id))continue;
  const desc=db.psychubes[id].desc[amp-1]||'';
  const nums=Array.from(desc.matchAll(/(\d+(?:\.\d+)?)%/g),match=>Number(match[1]));
  if(stackCards[id]){
   const enabled=id!=='大娱乐至上'||db.chars[m.id].skills.some(s=>s.ult&&s.desc[0].includes('单体攻击'));
   push({...stackCards[id],enabled},id,nums);
  }
  for(const def of gear[id]||[])push(def,id,nums);
 }
 return rows;
}
// 此处只判断本段伤害的适用范围。受到位移、持有力场、此前发生过追击等历史条件由开关保留。
function restricted(row,segment){
 const {isFollow,counter,chase,insight,poison,improv,single,isSpecial,periodic}=segment;
 const n=row.name;
 if(n==='不足三名敌人·缺少人数'||n==='电荷制导·目标不足三个')return segment.count>=3;
 if(n.includes('仅中毒')||n==='自身中毒额外加成'||row.poisonAtk)return !poison;
 if(n.includes('仅洞知'))return !insight;
 if(n.includes('仅即兴')||n==='即兴咒语攻击次数'||n==='即兴咒语强化')return !improv;
 if(n==='血红之域·额外行动'||n==='额外行动追加增伤')return !isFollow;
 if(!row.cube)return false;
 if(['岩灵感反击','反击本源创伤'].includes(n))return !counter;
 if(n==='追击')return !chase;
 if(n==='主格特殊咒语')return !isSpecial;
 if(n==='单体仪式'||n==='护盾下单体攻击'||n==='单体攻击暴击')return !single||periodic;
 if(n==='吟诵中群攻')return single||periodic;
 if(n==='群体额外行动')return single||!isFollow;
 if(n==='力场中额外行动'||n==='单体咒语后额外行动'||row.cube==='沉默与向往')return !isFollow;
 return false;
}
function applies(rule,state,owner,index,skill,db){
 const team=state.team,a=team[index],t=rule.target;
 const scope={team:true,self:owner===index,others:owner!==index,target:state.buffTarget===index,
   pair:state.buffTarget===index||owner===index,back:index>owner,front:index<owner,frontSelf:index<=owner};
 const match=Object.hasOwn(scope,t)?scope[t]:t==='木'||t==='星'?db.chars[a.id].afflatus.includes(t):t==='id/'+a.id;
 if(!match)return false;
 const filter=rule.filter;
 return filter==='any'||filter===skill.id||filter===skill.kind||({real:'现实',mental:'精神',genesis:'本源'})[filter]===skill.damage;
}
function customRules(m){
 return (m.added||[]).filter(d=>d.group==='cube'?(m.cube===d.cube||m.cube2===d.cube):d.group!=='portrait'||has(m,d.level))
  .map(d=>({...d,values:Object.fromEntries(Object.entries(d.values).map(([k,v])=>[k,v*d.stacks]))}));
}
const exported={restricted,T,has,counterRatio,rules,customRules,applies,scopeNames,filterNames,body,gear};
if(typeof module!=='undefined')module.exports=exported;
if(typeof window!=='undefined')window.BuffRules=exported;
})();
