import { RegisterCharacter } from "../../fight/character/CharacterEnum";
import { CharacterMetaState } from "../../fight/character/CharacterMetaState";
import { CharacterState } from "../../fight/character/CharacterState";
import { CardSkillLevelUtil } from "../../../util/CardSkillLevelUtil";


@RegisterCharacter({ id: "1118" })
export class Character extends CharacterMetaState {

    // 命名注意：后端 BattleManager 按角色名匹配触发"反击/剑歌"逻辑（g.getName().equals("紫霞")），
    // card 表 1118 行的 name 须与此一致
    name: string = "紫霞"

    AnimationDir: string = "game/fight_entity/character/1118"


    AvatarPath: string = "game/texture/frames/hero/1118/spriteFrame"

    HeaderPath: string = "game/texture/frames/hero/Header/1118/spriteFrame"

    AnimationType: "DrangonBones" | "Spine" = "Spine"

    AnimationScale: number = 1

    HpGrowth: number = 45

    AttackGrowth: number = 30

    DefenceGrowth: number = 15

    PierceGrowth: number = 15

    SpeedGrowth: number = 17

    Energy: number = 90

    CharacterCamp: "ordinary" | "nature" | "abyss" | "dark" | "machine" | "sacred" = "machine"

    position = 2

    CharacterQuality: number = 5

    PassiveIntroduceOne: string = `

    反击 lv{skillLv}
    受任意伤害后有{healVal}%概率进行一次还击。
       `.replace(/ /ig, "")


    PassiveIntroduceTwo: string = `
   
    剑歌 lv{skillLv}
    受到/躲过伤害或回合结束时位于后阵每次蓄力+1、另有50%概率额外+1，攻击时消耗全部蓄力，每层提升{healVal}%当前攻击力(攻击后清除)。另有100%概率将消耗的层数转给另一位蓄力队友。(蓄力上限为5)
       `.replace(/ /ig, "")

    SkillIntroduce: string = `
   
    至尊宝 协同 lv{skillLv}
    与至尊宝在同一队伍时，增加自身{healVal}点生命上限，{healVal2}点攻击，{healVal3}点速度。
    `.replace(/ /ig, "")

    introduce: string = "我的意中人是个盖世英雄，会踩七色剑光来娶我——他若敢躲我的反击，就罚他听一整夜的剑歌。"

    skillValue: string = `反击 剑歌 至尊宝协同`

    public getSkillDesc(state: CharacterState): string {
        const lv = state.lv;
        const star = state.star;
        const [skill1, skill2, skill3] = CardSkillLevelUtil.calculateSkillLevels(lv, star);

        let msg = "";
        // ========== 一技能（反击）：受任意伤害后 skill1×5% 概率进行一次普通物理还击（与后端 triggerOnAttackedSkills 反击 case 一致） ==========
        if (skill1 > 0) {
            msg += this.PassiveIntroduceOne
                .replace("{skillLv}", skill1 + "")
                .replace("{healVal}", 5 * skill1 + "") + "\n";
        } else {
            msg += this.PassiveIntroduceOne
                .replace("{skillLv}", "未开启")
                .replace("{healVal}", "5") + "\n";
        }

        // ========== 二技能（剑歌）：蓄力上限5，攻击时消耗全部蓄力，每层提升 skill2×8% 当前攻击力（与后端 triggerZiXiaJianGe 一致） ==========
        if (skill2 > 0) {
            msg += this.PassiveIntroduceTwo
                .replace("{skillLv}", skill2 + "")
                .replace("{healVal}", 8 * skill2 + "") + "\n";
        } else {
            msg += this.PassiveIntroduceTwo
                .replace("{skillLv}", "未开启")
                .replace("{healVal}", "8") + "\n";
        }

        // ========== 三技能（至尊宝协同）：后端不走战斗逻辑，由 GameServiceServiceImpl 读 card 表 collHp/collAttack/collSpeed × 技能等级 叠面板，需与至尊宝同队才生效，此处数值须与表内配置一致 ==========
        if (skill3 > 0) {
            msg += this.SkillIntroduce
                .replace("{skillLv}", skill3 + "")
                .replace("{healVal}", Math.floor(352 * skill3) + "")
                .replace("{healVal2}", Math.floor(176 * skill3) + "")
                .replace("{healVal3}", Math.floor(176 * skill3) + "") + "\n";
        } else {
            msg += this.SkillIntroduce
                .replace("{skillLv}", "未开启")
                .replace("{healVal}", Math.floor(352) + "")
                .replace("{healVal2}", Math.floor(176) + "")
                .replace("{healVal3}", Math.floor(176) + "") + "\n";
        }
        return msg;
    }

}
