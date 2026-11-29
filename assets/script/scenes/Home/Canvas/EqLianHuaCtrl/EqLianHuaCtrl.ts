import { _decorator, BlockInputEvents, Color, Component, Graphics, instantiate, Label, Node, Prefab, RichText, sp, Sprite, SpriteFrame, tween, UITransform, Vec3, view } from 'cc';
import { getConfig, getToken } from 'db://assets/script/common/config/config';
import { EquipmentStateCreate } from 'db://assets/script/game/fight/equipment/EquipmentState';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { eqJiNengShuSelectCardCtrl } from '../eqSelectCardCtrl/eqJiNengShuSelectCardCtrl';
import { questionCrtl } from '../questionCrtl/questionCrtl';
const { ccclass, property } = _decorator;

/* EQ_SKILL_CATALOG_BEGIN 全部装备技能一览：内容按 DB eq_skill_base 生成（描述里的{v}已换成「每级X」），请勿手改；DB 调整后重新生成 */
const EQ_SKILL_CATALOG = `<size=24><color=#FFFFFF>七、全部技能一览</color><br/>
<color=#E0E0E0>· 下表为全部装备技能，描述里的「每级X」是单级数值，实际效果 = 每级数值 × 技能等级。</color><br/>
<color=#E0E0E0>· 同一条技能被多件装备学到时只生效等级最高的一条。</color><br/><br/>
<color=#88ff88>初级·普通（84 条）</color><br/>
<color=#E0E0E0>· </color><color=#88ff88>破甲</color><color=#E0E0E0>：攻击时无视目标每级0.4%防御。</color>
<color=#E0E0E0>· </color><color=#88ff88>嗜血</color><color=#E0E0E0>：造成伤害时按每级0.6%回复自身生命。</color>
<color=#E0E0E0>· </color><color=#88ff88>铁骨</color><color=#E0E0E0>：受到的物理伤害降低每级0.4%。</color>
<color=#E0E0E0>· </color><color=#88ff88>迅捷</color><color=#E0E0E0>：提升自身出手速度每级1点。</color>
<color=#E0E0E0>· </color><color=#88ff88>锋锐</color><color=#E0E0E0>：攻击时无视目标每级0.3%物理防御。</color>
<color=#E0E0E0>· </color><color=#88ff88>会心</color><color=#E0E0E0>：暴击率提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>穿云</color><color=#E0E0E0>：暴击时额外造成每级0.4%暴击伤害。</color>
<color=#E0E0E0>· </color><color=#88ff88>游龙</color><color=#E0E0E0>：闪避率提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>洞明</color><color=#E0E0E0>：命中率提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>磐岩</color><color=#E0E0E0>：生命上限提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#88ff88>玄铁</color><color=#E0E0E0>：物理防御提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>尚武</color><color=#E0E0E0>：物理攻击提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>冷泉</color><color=#E0E0E0>：火焰抗性提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>百草</color><color=#E0E0E0>：中毒抗性提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>捕风</color><color=#E0E0E0>：飞弹抗性提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>附炎</color><color=#E0E0E0>：火焰伤害提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>淬毒</color><color=#E0E0E0>：中毒伤害提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>攒矢</color><color=#E0E0E0>：飞弹伤害提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>悬壶</color><color=#E0E0E0>：造成的治疗量提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>甘霖</color><color=#E0E0E0>：受到的治疗量提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>噬血</color><color=#E0E0E0>：造成伤害时按每级0.2%回复自身生命。</color>
<color=#E0E0E0>· </color><color=#88ff88>逆鳞</color><color=#E0E0E0>：受击时反弹每级0.2%物理伤害。</color>
<color=#E0E0E0>· </color><color=#88ff88>追风</color><color=#E0E0E0>：出手速度提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>吐纳</color><color=#E0E0E0>：回合开始时回复每级0.1%生命上限。</color>
<color=#E0E0E0>· </color><color=#88ff88>溃围</color><color=#E0E0E0>：对护盾造成的伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>破军</color><color=#E0E0E0>：攻击生命低于一半的目标时，伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>固围</color><color=#E0E0E0>：受到多目标（范围）伤害降低每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>轻身</color><color=#E0E0E0>：受到的火焰、毒素、飞弹伤害降低每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>明目</color><color=#E0E0E0>：暴击抵抗提升每级0.2%，降低被暴击的次数。</color>
<color=#E0E0E0>· </color><color=#88ff88>沉稳</color><color=#E0E0E0>：被暴击时受到的暴击伤害降低每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>凌弱</color><color=#E0E0E0>：攻击生命低于自身的目标时，伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>神行</color><color=#E0E0E0>：出手速度提升每级0.2%，且不会被降低速度。</color>
<color=#E0E0E0>· </color><color=#88ff88>净体</color><color=#E0E0E0>：受到的灼烧与中毒损失降低每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>蓄锐</color><color=#E0E0E0>：位于场下（未上场）时受到的伤害降低每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>先手</color><color=#E0E0E0>：战斗首回合造成的伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>铁石</color><color=#E0E0E0>：受到的真实伤害降低每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>灵犀</color><color=#E0E0E0>：自身增益状态的效果数值提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>巨力</color><color=#E0E0E0>：普通攻击造成的伤害提升每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>灵纹</color><color=#E0E0E0>：技能伤害（火焰、毒素、飞弹）提升每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>石肤</color><color=#E0E0E0>：受到的物理伤害降低每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>稳守</color><color=#E0E0E0>：生命上限高于攻击者时，受到的伤害降低每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>猛攻</color><color=#E0E0E0>：战斗前3回合物理攻击提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>锐目</color><color=#E0E0E0>：攻击时无视目标每级0.3%闪避。</color>
<color=#E0E0E0>· </color><color=#88ff88>兼固</color><color=#E0E0E0>：生命上限与物理防御各提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>通明</color><color=#E0E0E0>：火焰、毒素、飞弹抗性各提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>端方</color><color=#E0E0E0>：物理攻击与物理防御各提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#88ff88>文昌</color><color=#E0E0E0>：火焰、毒素、飞弹伤害各提升每级0.18%。</color>
<color=#E0E0E0>· </color><color=#88ff88>辟畔</color><color=#E0E0E0>：免疫中毒，并提升每级0.2%毒素抗性。</color>
<color=#E0E0E0>· </color><color=#88ff88>避火</color><color=#E0E0E0>：免疫灼烧，并提升每级0.2%火焰抗性。</color>
<color=#E0E0E0>· </color><color=#88ff88>定神</color><color=#E0E0E0>：免疫沉默，并提升每级0.2%眩晕抵抗。</color>
<color=#E0E0E0>· </color><color=#88ff88>全神</color><color=#E0E0E0>：暴击率与命中率各提升每级0.18%。</color>
<color=#E0E0E0>· </color><color=#88ff88>轻健</color><color=#E0E0E0>：生命上限与出手速度各提升每级0.18%。</color>
<color=#E0E0E0>· </color><color=#88ff88>洞穿</color><color=#E0E0E0>：攻击时无视目标每级0.25%物理抗性。</color>
<color=#E0E0E0>· </color><color=#88ff88>绝尘</color><color=#E0E0E0>：速度上限提升每级0.25%，超出上限的加速才会生效。</color>
<color=#E0E0E0>· </color><color=#88ff88>忍辱</color><color=#E0E0E0>：每次受到攻击后回复每级0.08%生命上限。</color>
<color=#E0E0E0>· </color><color=#88ff88>结阵</color><color=#E0E0E0>：战斗开始时获得每级0.3%生命上限的物理结界。</color>
<color=#E0E0E0>· </color><color=#88ff88>凝罩</color><color=#E0E0E0>：战斗开始时获得每级0.3%生命上限的魔法护盾。</color>
<color=#E0E0E0>· </color><color=#88ff88>吞髓</color><color=#E0E0E0>：造成法术伤害时按每级0.18%回复自身生命。</color>
<color=#E0E0E0>· </color><color=#88ff88>棘界</color><color=#E0E0E0>：受击时反弹每级0.18%法术伤害。</color>
<color=#E0E0E0>· </color><color=#88ff88>伐罪</color><color=#E0E0E0>：对首领类敌人造成的伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>戈乱</color><color=#E0E0E0>：对普通敌人造成的伤害提升每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>锋芒</color><color=#E0E0E0>：本场战斗第一次攻击造成的伤害提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#88ff88>持久</color><color=#E0E0E0>：战斗第4回合起，造成的伤害提升每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>蓄势</color><color=#E0E0E0>：每经过1个回合，攻击提升每级0.1%直到战斗结束。</color>
<color=#E0E0E0>· </color><color=#88ff88>固本</color><color=#E0E0E0>：生命上限提升每级0.3%，且生命上限不会被降低。</color>
<color=#E0E0E0>· </color><color=#88ff88>弘毅</color><color=#E0E0E0>：生命上限提升每级0.25%，受到的物理伤害额外降低3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>兼修</color><color=#E0E0E0>：物理攻击与火焰伤害各提升每级0.18%。</color>
<color=#E0E0E0>· </color><color=#88ff88>灵觉</color><color=#E0E0E0>：闪避率提升每级0.18%，登场时获得1层蓄力。</color>
<color=#E0E0E0>· </color><color=#88ff88>山立</color><color=#E0E0E0>：位于场上时受到的伤害降低每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>众怒</color><color=#E0E0E0>：敌方单位数量多于我方时，造成的伤害提升每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>潜形</color><color=#E0E0E0>：己方单位数量少于敌方时，受到的伤害降低每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>慈心</color><color=#E0E0E0>：治疗生命低于一半的友方时，治疗量额外提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>噬法</color><color=#E0E0E0>：受到法术伤害降低每级0.2%，并将其中10%转为自身生命。</color>
<color=#E0E0E0>· </color><color=#88ff88>破阵</color><color=#E0E0E0>：对生命上限高于自身的目标伤害提升每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>摧锋</color><color=#E0E0E0>：攻击处于减益状态的目标时，伤害提升每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>拾遗</color><color=#E0E0E0>：每次闪避成功后回复每级0.15%生命上限。</color>
<color=#E0E0E0>· </color><color=#88ff88>鹰扬</color><color=#E0E0E0>：暴击率提升每级0.18%，暴击时额外附带2%攻击力的真实伤害。</color>
<color=#E0E0E0>· </color><color=#88ff88>厚积</color><color=#E0E0E0>：本回合未造成伤害时，下回合伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#88ff88>分水</color><color=#E0E0E0>：对单一目标的攻击提升每级0.25%（范围攻击不生效）。</color>
<color=#E0E0E0>· </color><color=#88ff88>抱朴</color><color=#E0E0E0>：自身增益不少于2个时，受到的伤害降低每级0.25%。</color>
<color=#E0E0E0>· </color><color=#88ff88>涉川</color><color=#E0E0E0>：出手速度提升每级0.2%，且首回合不会被降低速度。</color>
<color=#E0E0E0>· </color><color=#88ff88>藏锋</color><color=#E0E0E0>：位于场下时，每回合回复每级0.12%生命上限。</color>
<color=#E0E0E0>· </color><color=#88ff88>断水</color><color=#E0E0E0>：造成的伤害有每级0.25%无视目标护盾与结界。</color>
<color=#E0E0E0>· </color><color=#88ff88>千钧</color><color=#E0E0E0>：普通攻击伤害提升每级0.25%，范围攻击伤害降低3%。</color>
<br/>
<color=#bb77ff>中级·优秀（74 条）</color><br/>
<color=#E0E0E0>· </color><color=#bb77ff>连击</color><color=#E0E0E0>：普攻有每级0.8%几率追加一次攻击。</color>
<color=#E0E0E0>· </color><color=#bb77ff>格挡</color><color=#E0E0E0>：有每级0.6%几率完全抵挡一次伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>狂暴</color><color=#E0E0E0>：生命越低攻击越高，最多提升每级0.8%攻击。</color>
<color=#E0E0E0>· </color><color=#bb77ff>法术精通</color><color=#E0E0E0>：提升技能伤害系数每级1.2%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>连珠</color><color=#E0E0E0>：普通攻击有每级0.4%几率追加一次攻击。</color>
<color=#E0E0E0>· </color><color=#bb77ff>铁壁</color><color=#E0E0E0>：有每级0.4%几率完全抵挡一次物理伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>缴械</color><color=#E0E0E0>：攻击有每级0.4%几率使目标攻击降低20%，持续2回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>迟缓</color><color=#E0E0E0>：攻击有每级0.4%几率使目标速度降低15%，持续2回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>灼心</color><color=#E0E0E0>：攻击有每级0.4%几率点燃目标，3回合内每回合损失5%生命上限。</color>
<color=#E0E0E0>· </color><color=#bb77ff>蚀骨</color><color=#E0E0E0>：攻击有每级0.4%几率使目标中毒，3回合内每回合损失4%生命上限。</color>
<color=#E0E0E0>· </color><color=#bb77ff>震慑</color><color=#E0E0E0>：造成伤害时有每级0.3%几率使目标眩晕1回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>封言</color><color=#E0E0E0>：攻击有每级0.3%几率使目标沉默1回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>活血</color><color=#E0E0E0>：受到治疗时额外获得每级0.3%治疗量。</color>
<color=#E0E0E0>· </color><color=#bb77ff>韧骨</color><color=#E0E0E0>：生命首次低于50%时，回复每级0.6%生命上限并净化自身全部负面状态。</color>
<color=#E0E0E0>· </color><color=#bb77ff>背水</color><color=#E0E0E0>：生命低于30%时，物理攻击提升每级0.6%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>绝地</color><color=#E0E0E0>：生命低于30%时，受到的伤害降低每级0.5%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>复仇</color><color=#E0E0E0>：队友阵亡时，自身攻击提升每级0.5%，持续到战斗结束。</color>
<color=#E0E0E0>· </color><color=#bb77ff>激励</color><color=#E0E0E0>：回合开始时为攻击最低的友方提升每级0.4%攻击，持续2回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>庇护</color><color=#E0E0E0>：回合开始时为生命最低的友方附加每级0.4%生命上限的物理结界。</color>
<color=#E0E0E0>· </color><color=#bb77ff>殉义</color><color=#E0E0E0>：自身阵亡时，为全体友方附加每级0.4%减伤，持续1回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>缠斗</color><color=#E0E0E0>：被攻击时有每级0.3%几率使目标下回合速度减半。</color>
<color=#E0E0E0>· </color><color=#bb77ff>挑衅</color><color=#E0E0E0>：战斗开始时吸引敌方攻击自身2回合，并降低每级0.4%所受伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>焚令</color><color=#E0E0E0>：对灼烧目标造成的伤害提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>催毒</color><color=#E0E0E0>：对中毒目标造成的伤害提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>处刑</color><color=#E0E0E0>：对生命低于20%的目标伤害提升每级0.6%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>断筋</color><color=#E0E0E0>：攻击有每级0.4%几率使目标速度降低10%，最多叠加3层。</color>
<color=#E0E0E0>· </color><color=#bb77ff>灵盾</color><color=#E0E0E0>：受击时有每级0.4%几率生成相当于本次受到伤害50%的魔法护盾。</color>
<color=#E0E0E0>· </color><color=#bb77ff>冰魄</color><color=#E0E0E0>：受到法术伤害时有每级0.3%几率完全免疫该次伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>惊雷</color><color=#E0E0E0>：每第3次攻击附加每级0.6%攻击力的真实伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>汲灵</color><color=#E0E0E0>：造成伤害时按每级0.3%回复生命上限（对世界BOSS减半）。</color>
<color=#E0E0E0>· </color><color=#bb77ff>铁骑</color><color=#E0E0E0>：登场时对敌方场上单位造成每级0.8%攻击力的伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>潜行</color><color=#E0E0E0>：登场首回合免疫全部负面状态，并提升每级0.4%攻击。</color>
<color=#E0E0E0>· </color><color=#bb77ff>同心</color><color=#E0E0E0>：每名存活友方为自身提升每级0.2%生命上限（最多4名）。</color>
<color=#E0E0E0>· </color><color=#bb77ff>血性</color><color=#E0E0E0>：生命首次低于10%时，攻击提升每级0.6%，持续2回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>清神</color><color=#E0E0E0>：自身即将被施加负面状态时有每级0.4%几率直接免疫。</color>
<color=#E0E0E0>· </color><color=#bb77ff>净世</color><color=#E0E0E0>：回合开始时清除自身1个负面状态，并获得每级0.4%减伤1回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>反噬</color><color=#E0E0E0>：受到法术伤害后，下回合法术伤害提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>长驱</color><color=#E0E0E0>：连续命中同一目标时伤害递增每级0.2%，最多5层。</color>
<color=#E0E0E0>· </color><color=#bb77ff>鹰视</color><color=#E0E0E0>：攻击未命中后，下回合命中率提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>夺刃</color><color=#E0E0E0>：攻击有每级0.35%几率移除目标1个增益状态。</color>
<color=#E0E0E0>· </color><color=#bb77ff>反诘</color><color=#E0E0E0>：被暴击时有每级0.35%几率立即反击一次。</color>
<color=#E0E0E0>· </color><color=#bb77ff>余震</color><color=#E0E0E0>：攻击有每级0.35%几率对目标相邻单位造成30%攻击力的溅射。</color>
<color=#E0E0E0>· </color><color=#bb77ff>灭法</color><color=#E0E0E0>：攻击有每级0.35%几率使目标受到的治疗量降低30%，持续2回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>夺魂</color><color=#E0E0E0>：暴击时有每级0.3%几率使目标眩晕1回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>春祭</color><color=#E0E0E0>：击杀敌方单位后回复每级0.4%生命上限。</color>
<color=#E0E0E0>· </color><color=#bb77ff>侠义</color><color=#E0E0E0>：队友受到致命伤害时有每级0.35%几率为其代为承受。</color>
<color=#E0E0E0>· </color><color=#bb77ff>灵照</color><color=#E0E0E0>：回合结束时若本回合未受击，回复每级0.2%生命上限。</color>
<color=#E0E0E0>· </color><color=#bb77ff>疾召</color><color=#E0E0E0>：登场时有每级0.4%几率立即获得2层蓄力。</color>
<color=#E0E0E0>· </color><color=#bb77ff>逆潮</color><color=#E0E0E0>：受到治疗时有每级0.35%几率同时获得等量魔法护盾。</color>
<color=#E0E0E0>· </color><color=#bb77ff>焚骨</color><color=#E0E0E0>：攻击灼烧中的目标时有每级0.4%几率引爆灼烧，立即结算剩余伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>蛊惑</color><color=#E0E0E0>：攻击有每级0.35%几率使目标中毒并降低10%攻击，持续3回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>影袭</color><color=#E0E0E0>：未被闪避的攻击有每级0.35%几率附带5%目标生命上限的真实伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>死战</color><color=#E0E0E0>：生命首次低于20%时，攻击与暴击率各提升每级0.4%，本场有效。</color>
<color=#E0E0E0>· </color><color=#bb77ff>先声</color><color=#E0E0E0>：战斗首回合必定先手，且首回合造成的伤害提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>固守</color><color=#E0E0E0>：受到范围伤害时有每级0.3%几率完全免疫该次伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>借势</color><color=#E0E0E0>：攻击带有护盾的目标时有每级0.4%几率一击击碎其全部护盾。</color>
<color=#E0E0E0>· </color><color=#bb77ff>断念</color><color=#E0E0E0>：攻击有每级0.3%几率使目标下回合无法获得增益状态。</color>
<color=#E0E0E0>· </color><color=#bb77ff>噬魂</color><color=#E0E0E0>：每次击杀使自身攻击提升1%，最多每级0.02层（本场有效）。</color>
<color=#E0E0E0>· </color><color=#bb77ff>疗伤</color><color=#E0E0E0>：每次行动后为生命最低的友方回复每级0.2%其生命上限。</color>
<color=#E0E0E0>· </color><color=#bb77ff>鼓舞</color><color=#E0E0E0>：回合开始时若我方已有单位阵亡，全体攻击提升每级0.3%（1回合）。</color>
<color=#E0E0E0>· </color><color=#bb77ff>警戒</color><color=#E0E0E0>：被暴击或被突袭时有每级0.4%几率减免一半伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>缠魂</color><color=#E0E0E0>：攻击有每级0.35%几率使目标本回合速度降低30%且无法换位。</color>
<color=#E0E0E0>· </color><color=#bb77ff>净手</color><color=#E0E0E0>：治疗友方时有每级0.4%几率同时净化其1个负面状态。</color>
<color=#E0E0E0>· </color><color=#bb77ff>燃命</color><color=#E0E0E0>：主动行动前消耗5%生命上限，本回合造成的伤害提升每级0.6%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>护花</color><color=#E0E0E0>：位于最后一排时，为前排友方分担每级0.35%其所受伤害。</color>
<color=#E0E0E0>· </color><color=#bb77ff>破法</color><color=#E0E0E0>：受到法术伤害后，使攻击者法术抗性降低每级0.3%，持续3回合。</color>
<color=#E0E0E0>· </color><color=#bb77ff>连营</color><color=#E0E0E0>：我方每有1名存活单位持有本技能，全体生命上限提升每级0.2%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>扎隙</color><color=#E0E0E0>：攻击有每级0.35%几率命中要害，本次伤害额外无视其50%防御。</color>
<color=#E0E0E0>· </color><color=#bb77ff>伏尸</color><color=#E0E0E0>：击杀敌方单位后，本场战斗攻击提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>镇魂</color><color=#E0E0E0>：免疫首次降临的眩晕，并回复每级0.4%生命上限。</color>
<color=#E0E0E0>· </color><color=#bb77ff>拾星</color><color=#E0E0E0>：每次闪避成功后获得1层蓄力，并提升每级0.3%攻击（2回合）。</color>
<color=#E0E0E0>· </color><color=#bb77ff>血棘</color><color=#E0E0E0>：受到物理伤害时反弹每级0.35%该次伤害给攻击者。</color>
<color=#E0E0E0>· </color><color=#bb77ff>灵启</color><color=#E0E0E0>：战斗开始时随机获得1项属性增益，且增益数值提升每级0.35%。</color>
<color=#E0E0E0>· </color><color=#bb77ff>决堤</color><color=#E0E0E0>：攻击生命高于80%的目标时有每级0.4%几率造成1.5倍伤害。</color>
<br/>
<color=#ffdd77>高级·极品（54 条）</color><br/>
<color=#E0E0E0>· </color><color=#ffdd77>不灭</color><color=#E0E0E0>：受到致命伤害时保留1点生命并提升每级1%防御。</color>
<color=#E0E0E0>· </color><color=#ffdd77>天罡护体</color><color=#E0E0E0>：受击时反弹每级0.6%物理伤害。</color>
<color=#E0E0E0>· </color><color=#ffdd77>致命一击</color><color=#E0E0E0>：攻击有每级1.6%几率造成高额暴击伤害。</color>
<color=#E0E0E0>· </color><color=#ffdd77>万象归一</color><color=#E0E0E0>：回合开始时按每级2%几率净化自身所有负面状态。</color>
<color=#E0E0E0>· </color><color=#ffdd77>天火燎原</color><color=#E0E0E0>：登场时对敌方全体附加灼烧，每回合损失每级0.2%生命上限直到战斗结束。</color>
<color=#E0E0E0>· </color><color=#ffdd77>玄冰锁狱</color><color=#E0E0E0>：攻击有每级0.4%几率冻结目标1回合；对已冻结的目标伤害提升25%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>万剑归宗</color><color=#E0E0E0>：每次攻击有每级2%几率随机生成1把仙剑（等级越高越易触发、封顶100%；身上最多5把、整场不消失，随机到同种可叠加、各把独立结算），攻击后身上全部仙剑齐射目标（目标阵亡则改打其后场单位）。仙剑伤害数值固定、不随等级变（均为攻击力50%）：金剑真实伤害、紫剑毒伤害、火剑火焰伤害、吸血剑造成伤害并等额回复自身、铜剑使目标飞弹抗性降低50%（3回合）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>龙血不灭</color><color=#E0E0E0>：生命降至0时免于死亡并回复每级1%生命上限，每场战斗仅触发1次。</color>
<color=#E0E0E0>· </color><color=#ffdd77>涅槃余烬</color><color=#E0E0E0>：阵亡后于回合结束时以每级0.6%生命复活，每场战斗仅1次，复活后1回合无法行动。</color>
<color=#E0E0E0>· </color><color=#ffdd77>天地同寿</color><color=#E0E0E0>：回合开始时若自身生命已满，全体友方获得每级0.3%生命上限的物理结界。</color>
<color=#E0E0E0>· </color><color=#ffdd77>轮回印</color><color=#E0E0E0>：每经过1个回合，自身全部战斗属性提升每级0.1%（本场战斗内累积）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>星辰之力</color><color=#E0E0E0>：蓄力满4层后释放，对敌方全体造成每级0.8%攻击力的真实伤害。</color>
<color=#E0E0E0>· </color><color=#ffdd77>乾坤挪移</color><color=#E0E0E0>：受击时有每级0.3%几率将该次伤害转移给敌方随机单位（转移不会再触发转移）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>万象森罗</color><color=#E0E0E0>：免疫首次降临的眩晕或沉默，并在3回合内提升每级0.4%全部抗性。</color>
<color=#E0E0E0>· </color><color=#ffdd77>修罗降世</color><color=#E0E0E0>：击杀敌方单位后本回合立即再次行动，攻击提升每级0.5%直到战斗结束。</color>
<color=#E0E0E0>· </color><color=#ffdd77>九幽噬魂</color><color=#E0E0E0>：造成伤害时按每级0.3%抽取目标生命上限转为自身生命上限（目标不低于20%）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>金刚不坏</color><color=#E0E0E0>：受到物理伤害时，将每级0.3%该次伤害转为自身生命上限的永久提升（本场战斗）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>天命所归</color><color=#E0E0E0>：战斗开始时随机获得2项属性增益，且自身增益数值提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>一念成佛</color><color=#E0E0E0>：治疗友方时有每级0.5%几率同时驱散其全部负面状态。</color>
<color=#E0E0E0>· </color><color=#ffdd77>一念成魔</color><color=#E0E0E0>：攻击时有每级0.4%几率附加等量于本次伤害30%的真实伤害。</color>
<color=#E0E0E0>· </color><color=#ffdd77>血战到底</color><color=#E0E0E0>：生命每降低10%，造成的伤害提升每级0.3%（生命高于80%时效果减半）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>身先士卒</color><color=#E0E0E0>：为生命最低的友方承受伤害，并减免每级0.4%该次伤害。</color>
<color=#E0E0E0>· </color><color=#ffdd77>困兽之斗</color><color=#E0E0E0>：处于沉默或眩晕时，对敌方全体反弹每级0.3%自身生命上限的伤害。</color>
<color=#E0E0E0>· </color><color=#ffdd77>借刀杀人</color><color=#E0E0E0>：友方命中目标时，有每级0.3%几率追加一次30%攻击力的飞弹伤害。</color>
<color=#E0E0E0>· </color><color=#ffdd77>草木皆兵</color><color=#E0E0E0>：回合开始时随机使敌方1个单位速度降低10%（持续2回合），并使其受到伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>破釜沉舟</color><color=#E0E0E0>：移除自身全部护盾与增益，本回合造成的伤害提升每级1%（每场战斗可用1次）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>天人感应</color><color=#E0E0E0>：敌方行动时有每级0.4%几率使其沉默1回合，并降低20%速度。</color>
<color=#E0E0E0>· </color><color=#ffdd77>万古长明</color><color=#E0E0E0>：自身增益无法被驱散、持续时间延长1回合，且效果数值提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>归墟一叹</color><color=#E0E0E0>：生命降至0时，对敌方全体造成等同自身生命上限每级0.4%的伤害后阵亡。</color>
<color=#E0E0E0>· </color><color=#ffdd77>业火红莲</color><color=#E0E0E0>：目标无法驱散自身灼烧，且目标每有1层灼烧自身伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>八阵图</color><color=#E0E0E0>：回合开始时为全体友方附加每级0.25%生命上限的物理结界，持续1回合。</color>
<color=#E0E0E0>· </color><color=#ffdd77>山海印</color><color=#E0E0E0>：免疫生命上限下降，并将自身生命上限提升每级0.4%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>回溯</color><color=#E0E0E0>：每经过5个回合，将自身生命回复至每级0.6%生命上限。</color>
<color=#E0E0E0>· </color><color=#ffdd77>帝王术</color><color=#E0E0E0>：队友每阵亡1名，自身全部战斗属性提升每级0.3%（本场累积）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>天罚</color><color=#E0E0E0>：每次暴击叠加1道雷印（最多5层），每层使目标受到伤害提升每级0.3%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>金刚怒目</color><color=#E0E0E0>：受击减伤初始为每级0.6%，每生效一次递减5%直到归零（每次受击都触发）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>万象回春</color><color=#E0E0E0>：对友方的过量治疗转为等量魔法护盾，护盾上限为自身生命每级0.5%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>移花接木</color><color=#E0E0E0>：将所受伤害的每级0.3%转移给攻击者（转移不会再触发转移）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>镜花水月</color><color=#E0E0E0>：受到攻击时有每级0.25%几率将该次伤害复制并反弹给敌方全体。</color>
<color=#E0E0E0>· </color><color=#ffdd77>一指定澜</color><color=#E0E0E0>：免疫首次受到的范围伤害，全体友方回复10%生命，自身减伤提升每级0.4%（2回合）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>吞天噬地</color><color=#E0E0E0>：回合开始时吞噬敌方1个增益，并按其原数值回复自身每级0.3%生命上限。</color>
<color=#E0E0E0>· </color><color=#ffdd77>轮回逆转</color><color=#E0E0E0>：阵亡友方在2回合后以每级0.5%生命复活，每场战斗最多触发1次。</color>
<color=#E0E0E0>· </color><color=#ffdd77>万流归宗</color><color=#E0E0E0>：位于场下时每回合积累每级0.3%攻击（最多5层），登场后前2回合释放。</color>
<color=#E0E0E0>· </color><color=#ffdd77>九天雷池</color><color=#E0E0E0>：敌方行动时有每级0.3%几率降雷，造成80%攻击力的真实伤害并使其眩晕1回合。</color>
<color=#E0E0E0>· </color><color=#ffdd77>修罗血狱</color><color=#E0E0E0>：本场累计受到伤害达到每级1%生命上限后，攻击永久提升50%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>太虚幻境</color><color=#E0E0E0>：受到致命伤害时以1点生命存活，并使下回合所受伤害降低每级0.8%。</color>
<color=#E0E0E0>· </color><color=#ffdd77>龙战于野</color><color=#E0E0E0>：与友方夹击同一目标时伤害提升每级0.4%，暴击时附加1层灼烧。</color>
<color=#E0E0E0>· </color><color=#ffdd77>凤鸣朝阳</color><color=#E0E0E0>：自身增益被驱散时立即重新获得该增益，并提升每级0.4%效果数值。</color>
<color=#E0E0E0>· </color><color=#ffdd77>混沌未分</color><color=#E0E0E0>：免疫首次降临的减益，负面状态持续时间-1回合，并获得每级0.35%减伤（2回合）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>山河社稷</color><color=#E0E0E0>：全体友方生命上限提升每级0.3%，且其受到伤害的10%由自身分担。</color>
<color=#E0E0E0>· </color><color=#ffdd77>一念千年</color><color=#E0E0E0>：蓄力每累计满一次，本场技能伤害提升每级0.5%（最多叠加3次）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>归藏</color><color=#E0E0E0>：回合结束时保存自身生命，2回合内首次阵亡时恢复到保存值并获得每级0.4%减伤（1回合）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>天地为炉</color><color=#E0E0E0>：每经过1个回合，全场灼烧与中毒伤害提升每级0.3%（敌我皆然，本场累积）。</color>
<color=#E0E0E0>· </color><color=#ffdd77>玄武镇海</color><color=#E0E0E0>：位于最后一排时为全体友方承受范围伤害，并减免每级0.4%该次伤害。</color>
<br/>
<color=#E0E0E0>共 212 条（通用 212 条 + 英雄专属 0 条）。</color></size>`;
/* EQ_SKILL_CATALOG_END */

/**
 * 装备技能（炼魂/领悟）面板。
 *
 * UI 结构（场景已搭好）：
 *  - Content(ContentNode)      已学技能容器，放预制体 EqLianHuaItem(skilleName + baocun 替换按钮)
 *  - congCard                  选技能书入口，点击打开 eqJiNengShuSelectCardCtrl
 *  - skilleName                显示“使用中”技能；领悟后显示随机出来的预览技能
 *  - queRenBtn(确认)           消耗 1 本已选技能书，随机领悟一个技能（预览到 skilleName）
 *  - baocunBtn(保存)           消耗凝神石，把预览技能保存到 Content
 *
 * 后端接口：eqSkillList / eqSkillBookList / eqDrawSkill / eqSaveSkill / eqSetActiveSkill
 * 约定：id = 装备 uuid，str = bookItemId / skillId / skillUuid
 * 规则：相同技能无法重复保存；相同技能无法替换（后端已校验，前端做前置提示）。
 */
@ccclass('EqLianHuaCtrl')
export class EqLianHuaCtrl extends Component {
    @property({ type: Node, tooltip: "已学技能容器" }) ContentNode: Node = null;
    @property(Label) skilleName: Label = null;
    @property({ type: Label, tooltip: "技能描述（skilleName 只显示名称+等级，描述走这里；未拖拽则按名字自动查找）" }) skilleDesc: Label = null;
    private skilleDescCache: Label = null;
    @property(Node) congCard: Node = null;
    @property({ type: Node, tooltip: "确认（领悟）按钮" }) queRenBtn: Node = null;
    @property({ type: Node, tooltip: "保存技能按钮" }) baocunBtn: Node = null;
    @property({ type: Node, tooltip: "重置按钮（清空 congCard 选择与预览）" }) resetBtn: Node = null;

    // 当前操作的装备
    create: EquipmentStateCreate = null;
    // 已选中的技能书 itemId（用于“确认”领悟）
    private selectedBookItemId: number = null;
    // 已选中技能书的图标与剩余数量（用于 congCard 展示）
    private selectedBookIcon: string = null;
    private selectedBookCount: number = 0;
    // 未选技能书时 congCard 底图还原路径
    private static readonly EMPTY_BOOK_BG = "image/qianghua/fankuai3/spriteFrame";
    // 领悟出来的预览技能 { skillId, name, tier, description, icon, level }
    private drawnSkill: any = null;
    // 已学技能列表
    private skillList: any[] = [];
    private ningshenCount: any = 0;
    private skillLevel: number = 1;
    private maxSlot: number = 5;
    // tier -> 富文本颜色（0普通绿 / 1优秀紫 / 2极品金，与洗练配色一致）
    private static readonly TIER_COLOR: Record<number, string> = { 0: "#88ff88", 1: "#bb77ff", 2: "#ffdd77" };
    // 当前“洗出技能”弹框节点（动态创建，打开前先销毁旧的）
    private drawPopup: Node = null;
    // 技能发生变化（保存新技能 / 切换使用中）时的回调，用于通知外层详情面板刷新技能显示
    private onSkillChanged: (() => void) = null;

    start() {
        // 代码内绑定按钮点击（无需在编辑器逐个挂事件，只要把节点拖到对应 @property 上）
        if (this.congCard) {
            this.congCard.off('click')
            this.congCard.on('click', this.openCongCard, this)
        }
        if (this.queRenBtn) {
            this.queRenBtn.off('click')
            this.queRenBtn.on('click', this.queRen, this)
        }
        if (this.baocunBtn) {
            this.baocunBtn.off('click')
            this.baocunBtn.on('click', this.baocun, this)
        }
        if (this.resetBtn) {
            this.resetBtn.off('click')
            this.resetBtn.on('click', this.reset, this)
        }
    }

    update(deltaTime: number) {

    }

    /** 面板入口：由“+”按钮处调用，传入目标装备 */
    public async open(create: EquipmentStateCreate, onSkillChanged?: () => void) {
        this.closeDrawnSkillPopup()
        this.onSkillChanged = onSkillChanged || null
        this.create = create
        this.selectedBookItemId = null
        this.selectedBookIcon = null
        this.selectedBookCount = 0
        this.drawnSkill = null
        this.node.active = true
        this.setBaocunBtnVisible(false)
        await this.resetCongCardVisual()
        await this.loadSkillList()
    }

    public goBack() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.closeDrawnSkillPopup()
        this.node.active = false
        // 关闭面板时主动通知外层刷新技能显示，确保“替换/切换使用中”后内外一致
        this.notifySkillChanged()
    }

    /** 重置：清空已选技能书与领悟预览，skilleName 回到使用中技能，congCard 还原成未选状态 */
    private async reset() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.closeDrawnSkillPopup()
        this.selectedBookItemId = null
        this.selectedBookIcon = null
        this.selectedBookCount = 0
        this.drawnSkill = null
        this.setBaocunBtnVisible(false)
        this.showActiveSkill()
        await this.resetCongCardVisual()
    }

    /** 把 congCard 底图设为选中技能书图标，num 显示数量 */
    private async setCongCardBook(icon: string, count: number) {
        if (!this.congCard) return
        const mainBg = this.congCard.getChildByName("main_bg")
        const num = this.congCard.getChildByName("num")
        if (mainBg) {
            mainBg.getComponent(Sprite).spriteFrame = icon
                ? await util.bundle.load(icon, SpriteFrame)
                : await util.bundle.load(EqLianHuaCtrl.EMPTY_BOOK_BG, SpriteFrame)
        }
        if (num) num.getComponent(Label).string = icon ? count + "" : null
    }

    /** congCard 还原成未选技能书状态：底图回退 fankuai + 清空数量 */
    private async resetCongCardVisual() {
        if (!this.congCard) return
        const mainBg = this.congCard.getChildByName("main_bg")
        const num = this.congCard.getChildByName("num")
        if (mainBg) mainBg.getComponent(Sprite).spriteFrame = await util.bundle.load(EqLianHuaCtrl.EMPTY_BOOK_BG, SpriteFrame)
        if (num) num.getComponent(Label).string = null
    }

    /** 统一 POST 封装 */
    private async post(name: string, extra: any): Promise<any> {
        const config = getConfig()
        const token = getToken()
        const postData = Object.assign({
            token: token,
            userId: config.userData.userId,
            id: this.create.uuid + "",
        }, extra)
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        }
        try {
            const response = await fetch(config.ServerUrl.url + name, options)
            if (!response.ok) throw new Error('Network response was not ok')
            return await response.json()
        } catch (error) {
            await util.message.confirm({ message: "服务器异常" })
            return null
        }
    }

    /** 加载该装备已学技能 */
    private async loadSkillList() {
        const data = await this.post("eqSkillList", {})
        if (!data) return
        if (data.success == '1') {
            const d = data.data
            this.skillList = d.skillList || []
            this.ningshenCount = d.ningshenCount
            this.skillLevel = d.skillLevel
            this.maxSlot = d.maxSlot
            this.renderContent()
            this.showActiveSkill()
        } else {
            util.message.confirm({ message: data.errorMsg || "服务器异常" })
        }
    }

    /** skilleName 只显示 名称 Lv等级；skilleDesc 显示技能描述；无使用中则提示 */
    private showActiveSkill() {
        if (!this.skilleName) return
        const desc = this.getDescLabel()
        const active = this.skillList.find(s => s.isActive == 1)
        if (active) {
            const lv = active.skillLevel != null ? active.skillLevel : this.skillLevel
            this.skilleName.string = this.nameLv(active.name, lv)
            if (desc) desc.string = active.description || ""
        } else {
            this.skilleName.string = "尚未领悟技能"
            if (desc) desc.string = ""
        }
    }

    /** 技能名+等级文本（描述单独走 skilleDesc） */
    private nameLv(name: any, lv: any): string {
        return (name || "") + " Lv" + (lv != null ? lv : this.skillLevel)
    }

    /** 取描述 Label：优先 @property，其次按名字在子树里查找并缓存（避免必须手动拖拽） */
    private getDescLabel(): Label {
        if (this.skilleDesc) return this.skilleDesc
        if (this.skilleDescCache && this.skilleDescCache.isValid) return this.skilleDescCache
        const n = this.findDeep(this.node, "skilleDesc")
        this.skilleDescCache = n ? n.getComponent(Label) : null
        return this.skilleDescCache
    }

    /** 递归按名字查找子节点 */
    private findDeep(node: Node, name: string): Node {
        if (!node) return null
        for (const c of node.children) {
            if (c.name === name) return c
            const r = this.findDeep(c, name)
            if (r) return r
        }
        return null
    }

    /** 控制“保存”按钮显隐 */
    private setBaocunBtnVisible(v: boolean) {
        if (this.baocunBtn) this.baocunBtn.active = v
    }

    /** 通知外层：使用中技能已变化（保存新技能/切换替换） */
    private notifySkillChanged() {
        if (this.onSkillChanged) this.onSkillChanged()
    }

    /** 效果数值格式化：整数不带小数，否则保留1位 */
    private fmtVal(v: any): string {
        if (v == null) return ""
        const n = Number(v)
        if (isNaN(n)) return ""
        return Number.isInteger(n) ? (n + "") : n.toFixed(1)
    }

    /** 渲染已学技能列表（Content 下 EqLianHuaItem） */
    private async renderContent() {
        if (!this.ContentNode) return
        const nodePool = util.resource.getNodePool(
            await util.bundle.load("prefab/EqLianHuaItem", Prefab)
        )
        // 回收旧节点
        const childrens = [...this.ContentNode.children]
        for (let i = 0; i < childrens.length; i++) {
            const node = childrens[i]
            const btn = node.getChildByName("baocun")
            if (btn) btn.off('click')
            nodePool.put(node)
        }
        // 生成新节点
        for (let i = 0; i < this.skillList.length; i++) {
            const skill = this.skillList[i]
            const item = nodePool.get()
            const nameLab = item.getChildByName("skilleName")
            if (nameLab) {
                const lv = skill.skillLevel != null ? skill.skillLevel : this.skillLevel
                nameLab.getComponent(Label).string = this.nameLv(skill.name, lv) + (skill.isActive == 1 ? "（使用中）" : "")
            }
            const descLab = item.getChildByName("skilleDesc")
            if (descLab) descLab.getComponent(Label).string = skill.description || ""
            const btn = item.getChildByName("baocun")
            if (btn) {
                btn.off('click')
                // 使用中的技能不能替换，隐藏其替换按钮（节点池复用需两态都显式置位）
                if (skill.isActive == 1) {
                    btn.active = false
                } else {
                    btn.active = true
                    btn.on('click', () => { this.replaceSkill(skill) }, this)
                }
            }
            this.ContentNode.addChild(item)
        }
    }

    /** 点击 congCard → 打开技能书选择面板 */
    private async openCongCard() {
        if (!this.create) return
        AudioMgr.inst.playOneShot("sound/other/click");
        const data = await this.post("eqSkillBookList", {})
        if (!data) return
        if (data.success == '1') {
            // eqJiNengShuSelectCardCtrl 是预制体（prefab/eqJiNengShuSelectCardCtrl），需实例化；
            // 按名字复用已创建的实例，避免重复叠加。
            let panelNode = this.node.parent.getChildByName("eqJiNengShuSelectCardCtrl")
            if (!panelNode) {
                const fab = await util.bundle.load("prefab/eqJiNengShuSelectCardCtrl", Prefab)
                panelNode = instantiate(fab)
                this.node.parent.addChild(panelNode)
            }
            const ctrl = panelNode.getComponent(eqJiNengShuSelectCardCtrl)
            await ctrl.render(data.data, async (book: any) => {
                this.selectedBookItemId = book.bookItemId
                this.selectedBookIcon = book.icon || null
                this.selectedBookCount = Number(book.stackCount) || 0
                await this.setCongCardBook(this.selectedBookIcon, this.selectedBookCount)
            })
        } else {
            util.message.confirm({ message: data.errorMsg || "服务器异常" })
        }
    }

    /** 确认：消耗已选技能书随机领悟一个技能（预览） */
    private async queRen() {
        if (!this.create) return
        if (!this.selectedBookItemId) {
            await util.message.prompt({ message: "请先选择技能书" })
            return
        }
        AudioMgr.inst.playOneShot("sound/other/click");
        const data = await this.post("eqDrawSkill", { str: this.selectedBookItemId + "" })
        if (!data) return
        if (data.success == '1') {
            this.drawnSkill = data.data
            if (this.skilleName) {
                this.skilleName.string = "领悟：" + this.nameLv(this.drawnSkill.name, this.drawnSkill.level)
            }
            const dl = this.getDescLabel()
            if (dl) dl.string = this.drawnSkill.description || ""
            // 每次确认消耗 1 本：刷新 congCard 上的剩余数量；减到 0 还原底图并清空选中
            const remain = Number(data.data.bookRemain)
            this.selectedBookCount = isNaN(remain) ? 0 : remain
            if (this.selectedBookCount <= 0) {
                this.selectedBookItemId = null
                this.selectedBookIcon = null
                this.selectedBookCount = 0
                await this.resetCongCardVisual()
            } else {
                const num = this.congCard ? this.congCard.getChildByName("num") : null
                if (num) num.getComponent(Label).string = this.selectedBookCount + ""
            }
            // 播放 donghua 动画（spine），播完再弹出“洗出技能”弹框
            await this.playDonghua()
            await this.showDrawnSkillPopup(this.drawnSkill)

            // 保存策略：
            // 1) 装备当前无任何技能 -> 第一次领悟直接保存，保持隐藏保存按钮；
            // 2) 已有技能且槽位未满，领悟到的与现有技能不同 -> 出现保存按钮，由玩家决定是否消耗凝神石保存；
            // 3) 槽位已满且非重复 -> 隐藏保存按钮（保存必报“技能栏已满”），改走列表“替换”覆盖旧技能；
            // 4) 与现有技能相同 -> 无法重复领悟，保持隐藏保存按钮。
            const hadSkills = this.skillList.length > 0
            if (!hadSkills) {
                await this.doSaveSkill(false)
            } else {
                const dup = this.skillList.some(s => s.skillId != null && s.skillId == this.drawnSkill.skillId)
                if (dup) {
                    this.setBaocunBtnVisible(false)
                    await util.message.prompt({ message: "已领悟过相同技能，无法重复保存" })
                } else if (this.skillList.length >= this.maxSlot) {
                    this.setBaocunBtnVisible(false)
                    await util.message.prompt({ message: "技能栏已满：点击列表中要舍弃技能上的“替换”，可用新领悟的技能覆盖保存" })
                } else {
                    this.setBaocunBtnVisible(true)
                }
            }
        } else {
            this.drawnSkill = null
            util.message.confirm({ message: data.errorMsg || "服务器异常" })
        }
    }

    /** 保存按钮：消耗凝神石把预览技能写入 Content */
    private async baocun() {
        if (!this.create) return
        if (!this.drawnSkill) {
            await util.message.prompt({ message: "请先点击确认领悟技能" })
            return
        }
        AudioMgr.inst.playOneShot("sound/other/click");
        await this.doSaveSkill(true)
    }

    /** 实际保存逻辑（自动保存与手动保存共用）；成功后隐藏保存按钮 */
    private async doSaveSkill(showMsg: boolean) {
        if (!this.drawnSkill) return
        const data = await this.post("eqSaveSkill", { str: this.drawnSkill.skillId + "" })
        if (!data) return
        if (data.success == '1') {
            this.drawnSkill = null
            // 注意：保存不消耗技能书（书在“确认”抽技时已扣），不能清 selectedBookItemId/selectedBookCount，
            // 否则 congCard 明明还剩很多本，再点“确认”会误提示“请先选择技能书”。
            this.ningshenCount = data.data.ningshenCount
            this.skillList = data.data.skillList || []
            this.renderContent()
            this.showActiveSkill()
            this.setBaocunBtnVisible(false)
            this.notifySkillChanged()
            if (showMsg) await util.message.prompt({ message: "保存成功" })
        } else {
            util.message.confirm({ message: data.errorMsg || "服务器异常" })
        }
    }

    /** 列表条目“替换”按钮：有待保存的领悟技能时 → 覆盖该条目（槽满后的保存入口）；否则 → 设为使用中 */
    private async replaceSkill(skill: any) {
        if (!this.create) return
        if (this.drawnSkill) {
            await this.replaceWithDrawn(skill)
            return
        }
        if (skill.isActive == 1) {
            await util.message.prompt({ message: "该技能已在使用中" })
            return
        }
        AudioMgr.inst.playOneShot("sound/other/click");
        const data = await this.post("eqSetActiveSkill", { str: skill.uuid + "" })
        if (!data) return
        if (data.success == '1') {
            this.skillList = data.data.skillList || []
            this.renderContent()
            this.showActiveSkill()
            this.notifySkillChanged()
        } else {
            util.message.confirm({ message: data.errorMsg || "服务器异常" })
        }
    }

    /** 槽满时的替换保存：confirm 后调 eqReplaceSkill，消耗凝神石用 drawnSkill 覆盖该条目 */
    private async replaceWithDrawn(skill: any) {
        if (skill.isActive == 1) {
            await util.message.prompt({ message: "使用中的技能不能被替换" })
            return
        }
        if (skill.skillId != null && skill.skillId == this.drawnSkill.skillId) {
            await util.message.prompt({ message: "该技能已领悟，无需替换" })
            return
        }
        const ok = await util.message.confirm({
            message: `确定用新领悟的「${this.drawnSkill.name}」覆盖「${skill.name}」吗？（消耗凝神石）`
        })
        if (!ok) return
        AudioMgr.inst.playOneShot("sound/other/click");
        const data = await this.post("eqReplaceSkill", { str: this.drawnSkill.skillId + "," + skill.uuid })
        if (!data) return
        if (data.success == '1') {
            this.drawnSkill = null
            this.ningshenCount = data.data.ningshenCount
            this.skillList = data.data.skillList || []
            this.renderContent()
            this.showActiveSkill()
            this.setBaocunBtnVisible(false)
            this.notifySkillChanged()
            await util.message.prompt({ message: "替换保存成功" })
        } else {
            util.message.confirm({ message: data.errorMsg || "服务器异常" })
        }
    }

    /** 取技能档位（tier）对应的富文本颜色 */
    private tierColor(tier: number): string {
        return EqLianHuaCtrl.TIER_COLOR[tier] || "#ffffff"
    }

    /** 播放 donghua（spine）一次，播完自动隐藏；无该节点/组件时直接 resolve */
    private playDonghua(): Promise<void> {
        return new Promise<void>(resolve => {
            const dNode = this.node.getChildByName("donghua")
            if (!dNode) { resolve(); return }
            const skel = dNode.getComponent(sp.Skeleton)
            if (!skel) { resolve(); return }
            skel.node.active = true
            AudioMgr.inst.playOneShot("sound/other/getcard")
            skel.setAnimation(0, "animation", false)
            skel.setCompleteListener(() => {
                skel.node.active = false
                resolve()
            })
        })
    }

    /** 关闭并销毁“洗出技能”弹框 */
    private closeDrawnSkillPopup() {
        if (this.drawPopup && this.drawPopup.isValid) {
            this.drawPopup.off(Node.EventType.TOUCH_END)
            this.drawPopup.destroy()
        }
        this.drawPopup = null
    }

    /** 动态生成全屏遮罩弹框，用 xilian 预制体渲染刚领悟的技能 */
    private async showDrawnSkillPopup(skill: any) {
        if (!skill) return
        this.closeDrawnSkillPopup()
        const vs = view.getVisibleSize()

        // 全屏半透明遮罩（Graphics 画黑底，无需图片资源）
        const mask = new Node("skillDrawPopup")
        mask.parent = this.node
        mask.layer = this.node.layer
        const mUT = mask.addComponent(UITransform)
        mUT.setContentSize(vs.width, vs.height)
        const g = mask.addComponent(Graphics)
        g.fillColor = new Color(0, 0, 0, 180)
        g.rect(-vs.width / 2, -vs.height / 2, vs.width, vs.height)
        g.fill()
        mask.addComponent(BlockInputEvents)
        this.drawPopup = mask

        // 标题
        const title = new Node("title")
        title.parent = mask
        title.layer = mask.layer
        title.setPosition(0, vs.height * 0.18, 0)
        title.addComponent(UITransform)
        const tl = title.addComponent(Label)
        tl.fontSize = 40
        tl.lineHeight = 46
        tl.color = new Color(255, 215, 120, 255)
        tl.horizontalAlign = Label.HorizontalAlign.CENTER
        tl.string = "领悟技能"

        // 技能行：复用 xilian 预制体（RichText 显示 名称 Lv 数值，隐藏 Toggle/id）
        let rowY = vs.height * 0.04
        const xilianFab = await util.bundle.load("prefab/xilian", Prefab)
        if (xilianFab) {
            const row = instantiate(xilianFab)
            row.parent = mask
            row.layer = mask.layer
            row.setPosition(0, rowY, 0)
            const toggleNode = row.getChildByName("Toggle")
            if (toggleNode) toggleNode.active = false
            const idNode = row.getChildByName("id")
            if (idNode) idNode.active = false
            const rtNode = row.getChildByName("RichText")
            if (rtNode) {
                const rt = rtNode.getComponent(RichText)
                if (rt) {
                    const v = this.fmtVal(skill.effectValue)
                    rt.string = `<color=${this.tierColor(skill.tier)}><size=30>${skill.name || ""} Lv${skill.level}${v ? "  +" + v : ""}</size></color>`
                }
            }
        }

        // 技能描述
        rowY -= 70
        const desc = new Node("desc")
        desc.parent = mask
        desc.layer = mask.layer
        desc.setPosition(0, rowY, 0)
        const dUT = desc.addComponent(UITransform)
        dUT.setContentSize(vs.width * 0.72, 120)
        const dl = desc.addComponent(Label)
        dl.fontSize = 24
        dl.lineHeight = 32
        dl.color = new Color(220, 220, 220, 255)
        dl.overflow = Label.Overflow.RESIZE_HEIGHT
        dl.horizontalAlign = Label.HorizontalAlign.CENTER
        dl.string = skill.description || ""

        // 关闭提示 + 点击任意处关闭
        const hint = new Node("hint")
        hint.parent = mask
        hint.layer = mask.layer
        hint.setPosition(0, -vs.height * 0.28, 0)
        hint.addComponent(UITransform)
        const hl = hint.addComponent(Label)
        hl.fontSize = 22
        hl.lineHeight = 28
        hl.color = new Color(180, 180, 180, 255)
        hl.string = "点击任意处关闭"
        mask.on(Node.EventType.TOUCH_END, () => {
            AudioMgr.inst.playOneShot("sound/other/click")
            this.closeDrawnSkillPopup()
        }, this)

        // 缩放弹入（与“领悟成功”奖励音同步）
        AudioMgr.inst.playOneShot("sound/other/commonLevelUp");
        mask.setScale(new Vec3(0, 0, 0))
        tween(mask)
            .to(0.35, { scale: new Vec3(1, 1, 1) }, { easing: "backOut" })
            .start()
    }

    /** 取最顶层祖先节点 */
    private topAncestor(node: Node): Node {
        let n = node
        while (n.parent) n = n.parent
        return n
    }

    /** 打开帮助说明面板：优先取同级 questionCrtl，找不到则沿祖先树递归查找；仍无则用通用弹框兑底 */
    private async showHelp(message: string) {
        let q = this.node.parent ? this.node.parent.getChildByName("questionCrtl") : null
        if (!q) q = this.findDeep(this.topAncestor(this.node), "questionCrtl")
        const ctrl = q ? q.getComponent(questionCrtl) : null
        if (ctrl) {
            await ctrl.read(message)
        } else {
            await util.message.eqIntroduce({ message })
        }
    }

    /** 玩法介绍：装备炼化（技能领悟） */
    async questry() {
        const slotTip = this.maxSlot && this.maxSlot > 0 ? this.maxSlot : 5
        const message = `<size=28><color=#FFD700>装备炼化（技能领悟）说明</color></size><br/>
<size=24><color=#FFFFFF>一、基本流程</color><br/>
<color=#E0E0E0>1. 点击技能书入口选择一个技能书，再点“确认”随机领悟一个技能（先预览）。</color><br/>
<color=#E0E0E0>2. 每次“确认”消耗 1 本所选技能书。</color><br/>
<color=#E0E0E0>3. 预览到技能后，点“保存”消耗凝神石，将技能写入装备。</color><br/><br/>

<color=#FFFFFF>二、技能书与品质</color><br/>
<color=#88ff88>初级技能书 → 普通（绿）</color><br/>
<color=#bb77ff>中级技能书 → 优秀（紫）</color><br/>
<color=#ffdd77>高级技能书 → 极品（金）</color><br/><br/>

<color=#FFFFFF>三、保存与槽位规则</color><br/>
<color=#E0E0E0>· 装备首次领悟（尚无技能）时自动保存，无需手动点保存。</color><br/>
<color=#E0E0E0>· 已有技能且槽位未满时，领悟到不同技能才会出现“保存”按钮。</color><br/>
<color=#E0E0E0>· 槽位已满（${slotTip} 个）时领悟到新技能：点击列表中要舍弃技能旁的“替换”，即可消耗凝神石用新技能覆盖保存。</color><br/>
<color=#E0E0E0>· 相同技能无法重复领悟或替换。</color><br/>
<color=#E0E0E0>· 技能槽最多 ${slotTip} 个。</color><br/><br/>

<color=#FFFFFF>四、使用中技能</color><br/>
<color=#E0E0E0>· 同一时间只有一个技能生效（标记“使用中”）。</color><br/>
<color=#E0E0E0>· 列表中非使用中技能旁有“替换”按钮：无待保存预览时点击为切换使用中；有领悟预览且槽满时点击为覆盖保存。</color><br/>
<color=#E0E0E0>· 想在有领悟预览时切换使用中，先点“重置”清空预览即可。</color><br/><br/>

<color=#FFFFFF>五、技能等级与数值</color><br/>
<color=#E0E0E0>· 技能等级 = 镶嵌宝石等级合计 ÷ 宝石槽数（最高 50 级），换宝石后等级实时变化。</color><br/>
<color=#E0E0E0>· 宝石槽数随星级增加；升星后新槽是空的，会拉低平均等级，镶满即恢复。</color><br/>
<color=#E0E0E0>· 未镶宝石时按 1 级计算。</color><br/>
<color=#E0E0E0>· 效果数值 = 每级数值 × 技能等级，描述里显示的就是换算后的最终值。</color><br/><br/>

<color=#FFFFFF>六、重置</color><br/>
<color=#E0E0E0>· 点“重置”清空当前选择与预览（不影响已保存技能）。</color><br/><br/>

<color=#E0E0E0>消耗道具：技能书（领悟）、凝神石（保存）。</color></size>
${EQ_SKILL_CATALOG}`
        await this.showHelp(message)
    }
}
