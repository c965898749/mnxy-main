import { _decorator, AudioSource, Color, Component, find, instantiate, Label, Node, Prefab, sp, Sprite, SpriteFrame, UITransform, Vec2 } from 'cc';
import { CharacterState, CharacterStateCreate } from '../../../../game/fight/character/CharacterState';
import { util } from '../../../../util/util';
import { getConfig, getToken, updateConfig } from '../../../../common/config/config';
import { HolUserResource } from '../../../../prefab/HolUserResource';
import { CharacterEnum } from '../../../../game/fight/character/CharacterEnum';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { EqHeroCharacterDetail } from '../../../Equipment/Canvas/EqHeroCharacterDetail';
import { EquipmentStateCreate } from 'db://assets/script/game/fight/equipment/EquipmentState';
import { SelectEqCardCtrl } from '../../../Home/Canvas/qianghua/SelectEqCardCtrl';
const { ccclass, property } = _decorator;

// 渲染选项：查看他人卡牌时传 readOnly，屏蔽所有写操作
export type RenderPropertyOption = {
    // 只读：不绑装备槽点击，上阵/升级/出售/重生直接早退
    readOnly?: boolean
    // 装备数据源，默认取本地 config.userData.equipments；查看对方卡牌时必须传对方的装备，否则会显示成我自己的装备
    equipments?: EquipmentStateCreate[]
}
enum Style { 纯色描边, 透明衰减, 明暗衰减 }
// 升级所需金币
function levelUpNeedGold(create: CharacterStateCreate): number {
    return Math.ceil(
        CharacterEnum[create.id].CharacterQuality * create.lv * (create.lv / (create.lv + 80) + 1) * 100
    )
}

// 升级所需灵石
function levelUpNeedSoule(create: CharacterStateCreate): number {
    return Math.ceil(
        CharacterEnum[create.id].CharacterQuality * create.lv * (create.lv / (create.lv + 80) + 1) * 100 * 0.5
    )
}

@ccclass('HeroCharacterDetailPorperty')
export class HeroCharacterDetailPorperty extends Component {

    @property(Node)
    empNode: Node
    @property(Node)
    heroNode: Node
    // 角色状态
    private $state: CharacterState

    // 是否询问升级
    private $answerLevelUp: boolean = true
    // 是否询问升级
    private $answerSell: boolean = true

    // 是否询问重生
    private $answerCS: boolean = true

    // 只读模式（查看他人卡牌）
    private $readOnly: boolean = false
    // 上阵/升级/出售入口进场景时的默认显示状态，退出只读时按它还原
    private $actionDefaults: { levelUp: boolean, sell: boolean, state: boolean } = null

    rankDict: Record<number, string> = {
        0: "",
        1: "法",
        2: "灵",
        3: "宝",
        4: "古",
        5: "造",
        6: "珍",
        7: "通",
        8: "玄",
        9: "仙"
    };
    // 品级对应色值，品级越高越鲜艳
    rankColorDict: Record<number, string> = {
        0: "#888888", // 凡器 灰
        1: "#7399FF", // 法器 浅蓝
        2: "#33CCFF", // 灵器 天蓝
        3: "#66FFCC", // 法宝 青碧
        4: "#33FF88", // 古宝 翠绿
        5: "#FFFF33", // 造物 亮金
        6: "#FFCC00", // 灵宝 橙金
        7: "#FF6633", // 通天 橙红
        8: "#FF3366", // 玄天 玫红
        9: "#FF00FF"  // 仙器 亮紫最高阶
    };


    // 渲染属性
    async renderProperty(create: CharacterStateCreate, option?: RenderPropertyOption) {
        this.$readOnly = !!option?.readOnly
        console.log(create, 444);
        // 炫耀入口已迁到聊天快捷面板，卡牌详情不再挂“炫耀一下”按钮（清掉历史注入残留）
        const oldBtn = this.node.getChildByName('showoff_btn')
        if (oldBtn) oldBtn.destroy()

        var cc = [
            // 1. 普通（浅灰）- 与银白背景区分开，不泛白
            new Color(200, 200, 200, 200),
            // 2. 优秀（翠绿）- 高饱和绿，避开金/银色调
            new Color(0, 230, 0, 200),
            // 3. 稀有（宝蓝）- 深饱和蓝，对比金/银极强
            new Color(0, 100, 255, 200),
            // 4. 史诗（深紫）- 暗紫不反光，与金/银反差大
            new Color(120, 0, 220, 200),
            // 5. 传说（橙红）- 亮橙红，避开金色的黄调
            new Color(255, 80, 0, 200),
            // 6. 神器（正红）- 高饱和红，视觉冲击强
            new Color(255, 0, 0, 200),
            // 7. 传奇（亮金）- 比背景金更亮，加了红调区分
            new Color(255, 220, 30, 200),
            // 8. 幻彩（玫紫）- 高饱和玫红，不与金/银混淆
            new Color(230, 0, 200, 200),
            // 9. 暗金（古铜）- 深铜色，与亮金背景拉开层次
            new Color(180, 100, 0, 200),
            // 10. 神级（亮白）- 加了极浅蓝调，避开银白背景泛白
            new Color(255, 255, 255, 200),
            // 11. 冰晶（冰青）- 清冷浅青蓝，通透冷调
            new Color(80, 220, 240, 200),
            // 12. 幽翠（墨绿）- 暗调森林绿，沉稳高级
            new Color(0, 110, 60, 200),
            // 13. 琥珀（橘棕）- 暖调琥珀，区别橙红古铜
            new Color(240, 130, 20, 200),
            // 14. 星紫（薰衣草紫）- 浅柔紫，和深紫分层
            new Color(180, 100, 255, 200),
            // 15. 焰金（赤金）- 红调鎏金，区分亮金暗金
            new Color(255, 160, 40, 200),
            // 16. 苍蓝（深海蓝）- 暗藏青，比宝蓝更深沉
            new Color(0, 40, 160, 200),
            // 17. 桃绯（水蜜桃粉）- 柔和粉调，区别玫紫
            new Color(255, 100, 160, 200),
            // 18. 墨银（冷灰银）- 冷调深灰，区分浅普通灰
            new Color(130, 140, 160, 200),
            // 19. 碧玺（青柠绿）- 浅亮嫩绿，和翠绿分层
            new Color(100, 240, 80, 200),
            // 20. 曜黑（暗曜）- 深哑光黑，高对比稀有深色
            new Color(20, 20, 30, 200)
        ];
        this.$state = new CharacterState(create, null)

        this.heroNode.getComponent(Sprite).spriteFrame =
            await util.bundle.load('game/texture/frames/hero/' + create.id + '/spriteFrame', SpriteFrame)
        let material = this.heroNode.getComponent(Sprite).getMaterialInstance(0);
        if (create.flyup == 0) {
            material.setProperty('enable', 0);
        } else {
            material.setProperty('enable', 1);
            material.setProperty('outerActive', 1);
            material.setProperty('outerStyle', Style.透明衰减);
            // 野怪等 flyup 可能超出 cc 的 20 档范围，夹到合法下标，避免 cc[flyup-1] 为 undefined 导致 outerColor(FLOAT4) 上传崩溃
            material.setProperty('outerColor', cc[Math.min(Math.max(create.flyup, 1), cc.length) - 1]);
            material?.setProperty('outerWidth', 0.5);
            material.setProperty('innerActive', 0);
            material.setProperty('brightness', 1);
            let ut = this.heroNode.getComponent(UITransform);
            material.setProperty('texSize', new Vec2(ut.width, ut.height));
            material.setProperty('centerScale', 1);
        }

        this.node.getChildByName("Name").getComponent(Label).string = "名称: " + create.name + (create.flyup > 0 ? "+" + create.flyup : "");
        this.node.getChildByName("Lv").getComponent(Label).string = "Lv: " + this.$state.lv
        this.node.getChildByName("Hp").getChildByName("Value").getComponent(Label).string = Math.ceil(create.maxHp) + ''
        this.node.getChildByName("Attack").getChildByName("Value").getComponent(Label).string = Math.ceil(create.attack) + ''
        this.node.getChildByName("Defence").getChildByName("Value").getComponent(Label).string = Math.ceil(create.defence) + ''
        this.node.getChildByName("Speed").getChildByName("Value").getComponent(Label).string = Math.ceil(create.speed) + ''
        this.node.getChildByName("introduce").getComponent(Label).string = this.$state.meta.introduce + ''
        this.node.getChildByName("skill").getChildByName("Value").getComponent(Label).string = this.$state.meta.skillValue + ''
        // 仙、佛、圣、魔、妖、兽
        const cmp = new Map([
            ['sacred', '仙界'],
            ['nature', '兽界'],
            ['machine', '人界'],
            ['dark', '妖界'],
        ]);

        // const position = ["仙灵", "神将", "武圣"]
        const nameNode = ["兵刃", "防具", "宝具", "法器"]
        this.node.getChildByName("Zhongzu").getComponent(Label).string = cmp.get(create.camp) + "." + create.profession

        // 渲染星级
        const starNode = this.node.getChildByName("Star")
        starNode.children.forEach(n => n.active = false)
        starNode.children.forEach(n => n.children[0].active = false)
        starNode.children.forEach(n => n.children[1].active = false)
        for (let i = 0; i < 5; i++)
            starNode.children[i].active = true
        for (let i = 0; i < create.star; i++) {
            starNode.children[i].children[0].active = true
            if (i + 0.5 == create.star) {
                starNode.children[i].children[1].active = true
            }
        }

        if (create.goIntoNum != 0) {
            this.node.getChildByName("State").getChildByName("shanzhen").children[0].active = true
        } else {
            this.node.getChildByName("State").getChildByName("shanzhen").children[0].active = false
        }
        let eqCharactersList = option?.equipments ?? getConfig().userData.equipments
        // 只读时隐藏上阵/升级/出售入口；场景里的 CharacterDetail 是长期复用的节点，非只读时要还原成进场景时的默认值
        const stateNode = this.node.getChildByName("State")
        const levelUpNode = this.node.getChildByName("LevelUp")
        const sellNode = this.node.getChildByName("sell")
        if (!this.$actionDefaults) {
            this.$actionDefaults = {
                levelUp: levelUpNode ? levelUpNode.active !== false : true,
                sell: sellNode ? sellNode.active !== false : true,
                state: stateNode ? stateNode.active !== false : true,
            }
        }
        if (levelUpNode) levelUpNode.active = this.$readOnly ? false : this.$actionDefaults.levelUp
        if (sellNode) sellNode.active = this.$readOnly ? false : this.$actionDefaults.sell
        if (stateNode) stateNode.active = this.$readOnly ? false : this.$actionDefaults.state
        // suo 锁定按钮（与装备详情同款）：切换卡牌锁定，锁定后不可出售/强化；只读查看他人卡牌时隐藏
        // 注意：场景里 suo 挂在 CharacterDetail 节点下、与 Property(this.node) 平级，直接 this.node.getChildByName 取不到，需回退到父节点找兄弟
        const suoNode = this.node.getChildByName("suo") || (this.node.parent && this.node.parent.getChildByName("suo"))
        if (suoNode) {
            suoNode.off("click")
            suoNode.active = !this.$readOnly
            const suoSpr = suoNode.getComponent(Sprite)
            if (suoSpr) suoSpr.spriteFrame = await util.bundle.load(
                create.isSuo == 1 ? "image/ui/suo_g/spriteFrame" : "image/ui/suo_k/spriteFrame", SpriteFrame)
            if (!this.$readOnly) {
                suoNode.on("click", async () => {
                    AudioMgr.inst.playOneShot("sound/other/click");
                    const cfg = getConfig()
                    const postData = { token: getToken(), id: create.id, userId: cfg.userData.userId };
                    const opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) };
                    fetch(cfg.ServerUrl.url + "toggleCardSuo", opts)
                        .then(r => r.json())
                        .then(async data => {
                            if (data.success == 1) {
                                create.isSuo = data.data;
                                // 同步缓存中同一卡牌编码的锁定态
                                const card = cfg.userData.characters.find(c => c.id === create.id);
                                if (card) card.isSuo = data.data;
                                localStorage.setItem("UserConfigData", JSON.stringify(cfg));
                                if (suoSpr) suoSpr.spriteFrame = await util.bundle.load(
                                    data.data == 1 ? "image/ui/suo_g/spriteFrame" : "image/ui/suo_k/spriteFrame", SpriteFrame);
                            } else {
                                util.message.confirm({ message: data.errorMsg || "服务器异常" })
                            }
                        })
                        .catch(error => console.error('toggleCardSuo error:', error));
                });
            }
        }
        this.empNode.children.forEach(async (n, index) => {
            n.off("click")
            let eqCharacters = eqCharactersList.find(x => x.eqType == index && x.goIntoNum + "" == create.id)
            if (eqCharacters) {
                n.getChildByName("Label").getComponent(Label).string = ""
                const flyupNode = n.getChildByName("header_qitiandashen")?.getChildByName("flyup");
                if (flyupNode) {
                    flyupNode.getComponent(Label).string = this.rankDict[eqCharacters.flyup] || ""
                    flyupNode.getComponent(Label).color = new Color(this.rankColorDict[eqCharacters.flyup]);
                }
                n.getChildByName("header_qitiandashen").getComponent(Sprite).spriteFrame =
                    await util.bundle.load(`game/texture/frames/emp/${eqCharacters.id.split('_')[0]}/spriteFrame`, SpriteFrame)
                // 飞9以上装备显示并循环播放特效（gf），否则隐藏
                const gfNode = n.getChildByName("gf");
                if (gfNode) {
                    if (eqCharacters.flyup >= 9) {
                        gfNode.active = true;
                        gfNode.getComponent(sp.Skeleton)?.setAnimation(0, "animation", true);
                    } else {
                        gfNode.active = false;
                    }
                }
                // 渲染装备星级
                this.renderSlotStar(n, eqCharacters.star);
            } else {
                n.getChildByName("Label").getComponent(Label).string = nameNode[index]
                n.getChildByName("header_qitiandashen").getComponent(Sprite).spriteFrame = null
                const label = n.getChildByName("header_qitiandashen")?.getChildByName("flyup")?.getComponent(Label);
                if (label) label.string = "";
                const gfNode = n.getChildByName("gf");
                if (gfNode) gfNode.active = false;
                const starNode = n.getChildByName("Star");
                if (starNode) starNode.active = false;


            }
            if (!this.$readOnly)
                n.on("click", () => this.empOnclick(create, index))
        })
    }

    // 渲染装备槽位星级（参考面板 Star：满星 children[0]、半星 children[1]）
    private renderSlotStar(slot: Node, star: number) {
        const starNode = slot.getChildByName("Star");
        if (!starNode) return;
        starNode.active = true;
        starNode.children.forEach(sn => {
            sn.active = false;
            if (sn.children[0]) sn.children[0].active = false;
            if (sn.children[1]) sn.children[1].active = false;
        });
        const max = Math.min(5, starNode.children.length);
        for (let i = 0; i < max; i++)
            starNode.children[i].active = true
        for (let i = 0; i < star; i++) {
            if (i >= starNode.children.length) break;
            starNode.children[i].children[0].active = true
            if (i + 0.5 == star) {
                starNode.children[i].children[1].active = true
            }
        }
    }

    async empOnclick(create, empType) {
        // 只读查看他人卡牌时不允许换装
        if (this.$readOnly) return
        // AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        var cahracterQueue = []
        cahracterQueue = config.userData.equipments
        cahracterQueue = cahracterQueue.filter(x => x.goIntoNum == create.id && x.eqType == empType)
        if (cahracterQueue.length > 0) {
            let eqCharacters = cahracterQueue[0]
            const holAnimationPrefab = await util.bundle.load("prefab/CharacterDetail", Prefab)
            const holAnimationNode = instantiate(holAnimationPrefab)
            this.node.parent.addChild(holAnimationNode)
            await holAnimationNode
                .getComponent(EqHeroCharacterDetail)
                .setCharacter(eqCharacters, async (c, n) => {
                    // n.removeFromParent();
                    // n.destroy()
                    this.clickFun1(c.uuid, n, empType)
                    return
                })
            this.node.parent.getChildByName("CharacterDetail").active = true
        } else {
            var cahracterQueue2 = []
            cahracterQueue2 = config.userData.equipments
            cahracterQueue2 = cahracterQueue2.filter(x => x.goIntoNum == 0 && x.eqType == empType && x.profession == create.profession)
            await this.render(cahracterQueue2, create.id, empType)
        }
    }
    async render(characterQueue: EquipmentStateCreate[], itemId: string, empType: number) {
        // 复用已有弹层节点，避免反复打开时每次 instantiate 新实例；关闭时由 SelectEqCardCtrl 自己隐藏并回收卡节点
        let holAnimationNode = this.node.parent.getChildByName("SelectEqCardCtrl")
        if (!holAnimationNode || !holAnimationNode.getComponent(SelectEqCardCtrl)) {
            const holAnimationPrefab = await util.bundle.load("prefab/SelectEqCardCtrl", Prefab)
            holAnimationNode = instantiate(holAnimationPrefab)
            this.node.parent.addChild(holAnimationNode)
        }
        await holAnimationNode
            .getComponent(SelectEqCardCtrl)
            .render(characterQueue, async (c, n) => {
                // 选中后只隐藏不销毁：该节点要留给下次打开复用（内部 paint 重绘时会先回收旧卡）
                n.active = false
                this.clickFun2(c, itemId, empType)
                return
            })
    }
    // 上阵
    public async clickFun1(itemId, node, empType) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            id: itemId,
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "changeEqState", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    var userInfo = data.data;
                    const nameNode = ["兵刃", "防具", "宝具", "法器"]
                    config.userData.equipments = userInfo.eqCharactersList
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    this.empNode.children[empType].getChildByName("Label").getComponent(Label).string = nameNode[empType]
                    this.empNode.children[empType].getChildByName("header_qitiandashen").getComponent(Sprite).spriteFrame = null
                    this.empNode.children[empType].getChildByName("header_qitiandashen").getChildByName("flyup").getComponent(Label).string = ""
                    // 卸下装备：隐藏特效
                    const gfNode1 = this.empNode.children[empType].getChildByName("gf");
                    if (gfNode1) gfNode1.active = false;
                    const starNode1 = this.empNode.children[empType].getChildByName("Star");
                    if (starNode1) starNode1.active = false;
                    node.getChildByName("sell").active = false
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    public async clickFun2(create, itemId, empType) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            id: create.uuid,
            str: itemId,
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "changeEqState2", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    var userInfo = data.data;
                    config.userData.equipments = userInfo.eqCharactersList
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    let cahracterQueue = userInfo.eqCharactersList.filter(x => x.goIntoNum == itemId && x.eqType == empType)
                    this.empNode.children[empType].getChildByName("Label").getComponent(Label).string = ""
                    this.empNode.children[empType].getChildByName("header_qitiandashen").getChildByName("flyup").getComponent(Label).string = this.rankDict[cahracterQueue[0].flyup] || ""
                    this.empNode.children[empType].getChildByName("header_qitiandashen").getChildByName("flyup").getComponent(Label).color = new Color(this.rankColorDict[cahracterQueue[0].flyup]);
                    this.empNode.children[empType].getChildByName("header_qitiandashen").getComponent(Sprite).spriteFrame =
                        await util.bundle.load(`game/texture/frames/emp/${cahracterQueue[0].id.split('_')[0]}/spriteFrame`, SpriteFrame)
                    // 穿上装备：飞9以上显示并循环播放特效（gf），否则隐藏
                    const gfNode2 = this.empNode.children[empType].getChildByName("gf");
                    if (gfNode2) {
                        if (cahracterQueue[0].flyup >= 9) {
                            gfNode2.active = true;
                            gfNode2.getComponent(sp.Skeleton)?.setAnimation(0, "animation", true);
                        } else {
                            gfNode2.active = false;
                        }
                    }
                    // 渲染装备星级
                    this.renderSlotStar(this.empNode.children[empType], cahracterQueue[0].star);

                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );


    }

    // 显示所有的属性
    async showAllProperty() {
        const message = this.$state.meta?.getSkillDesc?.(this.$state) ?? "";
        await util.message.introduce({ message })
    }


    // 上阵
    async changeState() {
        if (this.$readOnly) return
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            id: this.$state.create.id,
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "changeState", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    var userInfo = data.data;
                    config.userData.characters = userInfo.characterList
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    this.node.getChildByName("State").getChildByName("shanzhen").children[0].active = !this.node.getChildByName("State").getChildByName("shanzhen").children[0].active
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );


    }

    // 英雄升级
    async characterLevelUp() {
        if (this.$readOnly) return
        this.node.getChildByName("Name").getComponent(Label).string = "名称: " + this.$state.meta.name
        const config = getConfig()
        // 是否询问
        if (this.$answerLevelUp) {
            const result = await util.message.confirm({
                message: "确定要升级吗?",
                selectBoxMessage: "不再询问",
                selectBoxCallback: (b: boolean) => { this.$answerLevelUp = !b }
            })
            // 是否确定
            if (result === false) return
        }
        // 资源不足
        if (
            config.userData.gold < levelUpNeedGold(this.$state.create)
            ||
            config.userData.soul < levelUpNeedSoule(this.$state.create)
        ) return await util.message.prompt({ message: "资源不足" })
        // 资源减少
        config.userData.gold -= levelUpNeedGold(this.$state.create)
        config.userData.soul -= levelUpNeedSoule(this.$state.create)
        // 角色等级提升
        this.$state.create.lv++
        // 重新渲染
        await this.renderProperty(this.$state.create)
        find("Canvas/HolUserResource").getComponent(HolUserResource).render() // 资源渲染
        const levelUpEffectSkeleton = this.node.getChildByName("LevelUp").getChildByName("LevelUpEffect").getComponent(sp.Skeleton)
        //播放声音
        const audioSource = levelUpEffectSkeleton.node.getComponent(AudioSource)
        audioSource.volume = config.volume * config.volumeDetail.character
        audioSource.play()
        // 播放动画
        levelUpEffectSkeleton.node.active = true
        levelUpEffectSkeleton.node.children[0]?.getComponent(sp.Skeleton).setAnimation(0, "animation", false)
        levelUpEffectSkeleton.setAnimation(0, "animation", false)
        levelUpEffectSkeleton.setCompleteListener(() => levelUpEffectSkeleton.node.active = false)
    }

    async touchCancel() {
        // if (this.data.create) {
        //     this.clickFun(this.data.create)
        // } else {
        //     const config = getConfig()
        //     var cahracterQueue = []
        //     cahracterQueue = config.userData.characters
        //     cahracterQueue = cahracterQueue.filter(x => x.goIntoNum == 0)
        //     await this.render(cahracterQueue)
        // }
    }

    async characteSell() {
        if (this.$readOnly) return
        // 玩家锁定：已锁定的卡牌不可出售（后端同步拦截）
        if (this.$state.create.isSuo == 1) {
            return await util.message.prompt({ message: "该护法已锁定，无法出售" })
        }
        // 是否询问
        if (this.$answerSell) {
            const result = await util.message.confirm({
                message: "确定要出售吗?",
                selectBoxMessage: "不再询问",
                selectBoxCallback: (b: boolean) => { this.$answerSell = !b }
            })
            // 是否确定
            if (result === false) return
        }
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            id: this.$state.create.id
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "characteSell", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    var map = data.data;
                    let dto = map['dto'];
                    let user = map['user'];
                    let gold = map['gold'];
                    config.userData.characters = dto.characters
                    config.userData.gold = user.gold
                    // 出售英雄可能连带解绑其穿戴装备，回填刷新后的装备列表，避免同一会话内 hero 显示残留
                    if (user.eqCharactersList) config.userData.equipments = user.eqCharactersList
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    AudioMgr.inst.playOneShot("sound/other/getCoin");
                    await util.message.prompt({ message: "获得金币：" + gold })
                } else {
                    AudioMgr.inst.playOneShot("sound/other/tantdoor");
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );

    }

    async characterCS() {
        if (this.$readOnly) return
        // 是否询问
        if (this.$answerCS) {
            const result = await util.message.confirm({
                message: "确定要重生吗?消耗洗髓丹重置初始状态（返还20%的经验和飞升丹）",
                selectBoxMessage: "不再询问",
                selectBoxCallback: (b: boolean) => { this.$answerCS = !b }
            })
            // 是否确定
            if (result === false) return
        }
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            id: this.$state.create.id
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "characterCS", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    var map = data.data;
                    let dto = map['dto'];
                    config.userData.characters = dto.characters
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    AudioMgr.inst.playOneShot("sound/other/getCoin");
                    await util.message.prompt({ message: "重置成功" })
                } else {
                    AudioMgr.inst.playOneShot("sound/other/tantdoor");
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );

    }
}

