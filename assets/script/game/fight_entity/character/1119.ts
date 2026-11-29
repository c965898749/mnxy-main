import { RegisterCharacter } from "../../fight/character/CharacterEnum";
import { CharacterMetaState } from "../../fight/character/CharacterMetaState";
import { CharacterState } from "../../fight/character/CharacterState";
import { CardSkillLevelUtil } from "../../../util/CardSkillLevelUtil";


@RegisterCharacter({ id: "1119" })
export class Character extends CharacterMetaState {

    // 命名注意：后端 BattleManager 按角色名匹配触发"朝紫慕青/紫青宝剑/仙剑齐射"逻辑（g.getName().equals("青霞")），
    //   card 表 1119 行的 name 须与此一致；勿与旧卡“青霞仙子”(1042) 混淆
    name: string = "青霞"

    AnimationDir: string = "game/fight_entity/character/1119"


    AvatarPath: string = "game/texture/frames/hero/1119/spriteFrame"

    HeaderPath: string = "game/texture/frames/hero/Header/1119/spriteFrame"

    AnimationType: "DrangonBones" | "Spine" = "Spine"

    AnimationScale: number = 1

    HpGrowth: number = 45

    AttackGrowth: number = 30

    DefenceGrowth: number = 15

    PierceGrowth: number = 15

    SpeedGrowth: number = 17

    Energy: number = 90

    CharacterCamp: "ordinary" | "nature" | "abyss" | "dark" | "machine" | "sacred" = "sacred"

    position = 2

    CharacterQuality: number = 5

    PassiveIntroduceOne: string = `

    朝紫慕青 lv{skillLv}
    场下时，每回合开始有{chance}%几率召唤1把仙剑（身上最多5把）。我方场上带仙剑的护法攻击时，每持有1把仙剑有{combo}%几率召唤己方场下所有仙剑合击。
       `.replace(/ /ig, "")


    PassiveIntroduceTwo: string = `

    紫青宝剑 lv{skillLv}
    登场时，按身上仙剑数量提升攻击力：每持有1把仙剑，攻击力提升{atkPret}%。
       `.replace(/ /ig, "")

    SkillIntroduce: string = `

    通天教主 协同 lv{skillLv}
    与通天教主在同一队伍时，增加自身{healVal}点生命上限，{healVal2}点攻击，{healVal3}点速度。
    `.replace(/ /ig, "")

    introduce: string = "姐姐，该换班了！"

    skillValue: string = `朝紫慕青 紫青宝剑 通天教主协同`

    public getSkillDesc(state: CharacterState): string {
        const lv = state.lv;
        const star = state.star;
        const [skill1, skill2, skill3] = CardSkillLevelUtil.calculateSkillLevels(lv, star);

        let msg = "";
        // ========== 一技能（朝紫慕青）：仅场下时，回合开始 min(100, 5×skill1)% 几率召唤一把仙剑（与后端 processRoundStartEffects 青霞召唤一致；齐射为通用机制，不属本技能） ==========
        if (skill1 > 0) {
            msg += this.PassiveIntroduceOne
                .replace("{skillLv}", skill1 + "")
                .replace("{chance}", Math.min(100, 5 * skill1) + "")
                .replace("{combo}", Math.min(100, 5 * skill1) + "") + "\n";
        } else {
            msg += this.PassiveIntroduceOne
                .replace("{skillLv}", "未开启")
                .replace("{chance}", "0")
                .replace("{combo}", "0") + "\n";
        }

        // ========== 二技能（紫青宝剑）：登场时按身上仙剑数量一次性加攻，每持有1把 +skill2%（后端 triggerOnEnterSkills case"青霞"：attack += attack×skill2%×lingjianCount） ==========
        if (skill2 > 0) {
            msg += this.PassiveIntroduceTwo
                .replace("{skillLv}", skill2 + "")
                .replace("{atkPret}", skill2 + "") + "\n";
        } else {
            msg += this.PassiveIntroduceTwo
                .replace("{skillLv}", "未开启")
                .replace("{atkPret}", "0") + "\n";
        }

        // ========== 三技能（通天教主协同）：后端不走战斗逻辑，由 GameServiceServiceImpl 读 card 表 collHp/collAttack/collSpeed × 技能等级 叠面板，需与通天教主同队才生效 ==========
        if (skill3 > 0) {
            msg += this.SkillIntroduce
                .replace("{skillLv}", skill3 + "")
                .replace("{healVal}", Math.floor(423 * skill3) + "")
                .replace("{healVal2}", Math.floor(141 * skill3) + "")
                .replace("{healVal3}", Math.floor(151 * skill3) + "") + "\n";
        } else {
            msg += this.SkillIntroduce
                .replace("{skillLv}", "未开启")
                .replace("{healVal}", Math.floor(423) + "")
                .replace("{healVal2}", Math.floor(141) + "")
                .replace("{healVal3}", Math.floor(151) + "") + "\n";
        }
        return msg;
    }

}
