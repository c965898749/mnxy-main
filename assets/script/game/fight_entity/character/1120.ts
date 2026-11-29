import { RegisterCharacter } from "../../fight/character/CharacterEnum";
import { CharacterMetaState } from "../../fight/character/CharacterMetaState";
import { CharacterState } from "../../fight/character/CharacterState";
import { CardSkillLevelUtil } from "../../../util/CardSkillLevelUtil";


@RegisterCharacter({ id: "1120" })
export class Character extends CharacterMetaState {

    // 命名注意：后端 BattleManager 按角色名匹配触发"叽叽歪歪/剑舞"逻辑（g.getName().equals("至尊宝")），
    //   card 表 1120 行的 name 须与此一致
    name: string = "至尊宝"

    AnimationDir: string = "game/fight_entity/character/1120"


    AvatarPath: string = "game/texture/frames/hero/1120/spriteFrame"

    HeaderPath: string = "game/texture/frames/hero/Header/1120/spriteFrame"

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

    叽叽歪歪 lv{skillLv}
    场下时，每回合开始有{chance}%几率对敌方全体护法获得嘲讽:攻击嘲讽的来源单位，且对其攻击时攻击力降低50%。
       `.replace(/ /ig, "")


    PassiveIntroduceTwo: string = `

    剑舞 lv{skillLv}
    受到/躲过伤害或回合结束时位于场下蓄力+1，攻击时消耗蓄力以{healVal}%攻击力额外挥扫多名敌方(目标数量为蓄力层数，最高为10)。
       `.replace(/ /ig, "")

    SkillIntroduce: string = `

    紫霞 协同 lv{skillLv}
    与紫霞在同一队伍时，增加自身{healVal}点生命上限，{healVal2}点攻击，{healVal3}点速度。
    `.replace(/ /ig, "")

    introduce: string = "曾经有一份真挚的爱情摆在我面前，我没有珍惜；若非要加个期限，我希望是——一万年。"

    skillValue: string = `叽叽歪歪 剑舞 紫霞协同`

    public getSkillDesc(state: CharacterState): string {
        const lv = state.lv;
        const star = state.star;
        const [skill1, skill2, skill3] = CardSkillLevelUtil.calculateSkillLevels(lv, star);

        let msg = "";
        // ========== 一技能（叽叽歪歪）：仅场下时，回合开始 min(100,5×skill1)% 几率对敌方全体护法获得嘲讽（吸引普攻改向自己、且对其伤害-50%，持续2回合；后端 processRoundStartEffects 至尊宝块 + eqTauntTarget + applyDefenderDamage） ==========
        if (skill1 > 0) {
            msg += this.PassiveIntroduceOne
                .replace("{skillLv}", skill1 + "")
                .replace("{chance}", Math.min(100, 5 * skill1) + "") + "\n";
        } else {
            msg += this.PassiveIntroduceOne
                .replace("{skillLv}", "未开启")
                .replace("{chance}", "0") + "\n";
        }

        // ========== 二技能（剑舞）：受到/躲过伤害或回合结束位于场下蓄力+1（上限10），攻击时消耗全部蓄力=挥扫次数，每击 skill2×5% 当前攻击力（后端 triggerZunJianWu） ==========
        if (skill2 > 0) {
            msg += this.PassiveIntroduceTwo
                .replace("{skillLv}", skill2 + "")
                .replace("{healVal}", 5 * skill2 + "") + "\n";
        } else {
            msg += this.PassiveIntroduceTwo
                .replace("{skillLv}", "未开启")
                .replace("{healVal}", "5") + "\n";
        }

        // ========== 三技能（紫霞协同）：后端不走战斗逻辑，由 GameServiceServiceImpl 读 card 表 collHp/collAttack/collSpeed × 技能等级 叠面板，需与紫霞同队才生效；数值为占位，待 card 表配置后同步 ==========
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
