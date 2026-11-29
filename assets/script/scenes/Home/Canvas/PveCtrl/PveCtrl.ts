import { _decorator, Component, EditBox, Graphics, Label, Node, tween, v3, sp, director, Prefab, instantiate, find, Sprite, SpriteFrame, Button, Toggle, UITransform, Color, view, BlockInputEvents } from 'cc';
import { L } from 'db://assets/script/common/common/Language';
import { battleCache, BattleLogItem, getConfig, getToken, updateTiAndHuoli } from 'db://assets/script/common/config/config';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { FightMap } from '../../../Fight/Canvas/FightMap';
import { HomeCanvas } from '../../HomeCanvas';
import { Rewards } from '../../rewards/Rewards';
const { ccclass, property } = _decorator;

@ccclass('PveCtrl')
export class PveCtrl extends Component {
    @property(Button)
    btnUpdate: Button
    @property(Node)
    Tili: Node
    @property(Node)
    Exp: Node
    @property(Node)
    ExpBar: Node
    @property(Node)
    progress: Node
    @property(Node)
    PvE_default: Node
    index: number = 0
    initialized: boolean = false
    timer = 0
    @property(Node)
    bossComing: Node
    @property(Node)
    SpriteSplash: Node
    @property(Node)
    mapTitle: Node
    @property(Node)
    introduce: Node
    @property(Node)
    progressBar: Node
    @property(Node)
    page1: Node
    @property(Node)
    page2: Node
    @property(Node)
    BossList: Node
    chapter: string
    @property({ tooltip: "固定尺寸" })
    MaxEnergy = 5000//最大体力值
    @property({ tooltip: "固定尺寸" })
    energy = 0
    huoliEnergy = 0
    @property(Node)
    introduceBack: Node
    @property(Node)
    numNode: Node
    @property(Node)
    useNumNode: Node
    @property(Node)
    jiangliNode: Node
    num = 0;
    baoCount = 20
    // 扫荡券“直接输入数量”用的运行时输入框（懒创建、默认隐藏）
    $sweepEdit: EditBox = null
    // 扫荡弹窗背后的全屏灰色遮罩（懒创建，压暗地图并挡住背景误点）
    private $sweepMask: Node = null
    @property(Node)
    shangxianNode: Node
    @property(Toggle)
    zidong: Toggle
    start() {
        this.refresh()
        // 点击扫荡券已选数量可直接输入数字
        if (this.useNumNode) {
            this.useNumNode.on(Node.EventType.TOUCH_END, this.openSweepInput, this)
        }
    }
    onEnable() {
        if (!this.initialized) {
            // 初始化代码
            this.initialized = true;
        } else {
            this.refresh()
        }

    }
    render(mapId) {
        this.chapter = mapId;
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            id: mapId,
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "pveDetail", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                //console.log(data); // 处理响应数据
                if (data.success == '1') {
                    var data = data.data
                    this.chapter = data.id;
                    for (let i = 0; i < data["pveBossDetails"].length; i++) {
                        let pveBossDetails = data["pveBossDetails"][i];
                        let bossNode = this.BossList.children[i];
                        bossNode.getChildByName("Node").getComponent(Sprite).spriteFrame =
                            await util.bundle.load('game/texture/frames/hero/Header/' + pveBossDetails.bossId + '/spriteFrame', SpriteFrame)
                    }
                    const [chapter, tribulation, level] = data.id.split('-');
                    if (chapter == "1") {
                        this.page1.getComponent(Sprite).spriteFrame =
                            await util.bundle.load("image/PveCtrl/PvE_1_" + tribulation + "/spriteFrame", SpriteFrame)
                        this.page2.getComponent(Sprite).spriteFrame =
                            await util.bundle.load("image/PveCtrl/PvE_1_" + tribulation + "/spriteFrame", SpriteFrame)
                    } else {
                        this.page1.getComponent(Sprite).spriteFrame =
                            await util.bundle.load("image/PveCtrl/PvE_" + chapter + "/spriteFrame", SpriteFrame)
                        this.page2.getComponent(Sprite).spriteFrame =
                            await util.bundle.load("image/PveCtrl/PvE_" + chapter + "/spriteFrame", SpriteFrame)
                    }
                    var chapters = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"]
                    this.mapTitle.getComponent(Label).string = "第" + chapters[tribulation - 1] + "章·" + data.jieName
                    this.SpriteSplash.getComponent(Label).string = level + "/10" + "  " + data.guanName
                    this.introduce.getComponent(Label).string = data.introduce
                    this.progress.getChildByName("ExpCount").getComponent(Label).string = level + "0%"
                    this.progressBar.setScale(
                        level / 10,
                        1,
                        1
                    )
                    if (level == 10) {
                        this.jiangliNode.active = true
                        this.jiangliNode.getChildByName("boss").getChildByName("hero").getComponent(Sprite).spriteFrame =
                            await util.bundle.load('image/ui/icon_69/spriteFrame', SpriteFrame)
                        this.jiangliNode.getChildByName("boss").getChildByName("Label").getComponent(Label).string = '100'
                    } else if (level == 5 && data["reward"]) {
                        this.jiangliNode.active = true
                        this.jiangliNode.getChildByName("boss").getChildByName("hero").getComponent(Sprite).spriteFrame =
                            await util.bundle.load('game/texture/frames/hero/Header/' + data["reward"] + '/spriteFrame', SpriteFrame)
                        this.jiangliNode.getChildByName("boss").getChildByName("Label").getComponent(Label).string = '1'
                    } else {
                        this.jiangliNode.active = false
                    }
                    this.Exp.getChildByName("ExpCount").getComponent(Label).string = "还需" + (1000 - config.userData.exp)
                    this.ExpBar.setScale(
                        config.userData.exp / 1000,
                        1,
                        1
                    )
                    this.num = data.num
                    this.baoCount = data.baoCount
                    this.node.active = true
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );

    }
    //体力获取时间
    GetLeaveEnergyTime() {
        var key = 'Leave_EnergyTimes1';
        var str = localStorage.getItem(key);
        if (str) {
            return parseInt(str);
        }
        return 600;
    }
    SetLeaveEnergyTime(i) {
        var key = 'Leave_EnergyTimes1';
        var value = i + "";
        localStorage.setItem(key, value);
    }
    CheckLoginDate(time) {
        var lastTime = new Date(time);
        var now = new Date();
        if (now.getFullYear() !== lastTime.getFullYear() ||
            now.getMonth() !== lastTime.getMonth() ||
            now.getDate() !== lastTime.getDate()) {
            // this.needReset = true;
            return true;
        }
        // cc.log("不需要重置", lastTime.toDateString(), now.toDateString())
        return false;
    }
    refresh() {
        var EnergyReturnTime = 300
        this.energy = this.GetLeaveEnergy();
        //cc.log(this.energy);
        var LeaveEnergy = this.GetLeaveEnergy();
        var lastTime = parseInt(localStorage.getItem('LastGetTime1'));
        if (!lastTime) {
            lastTime = 0;
        }
        let nowTime = new Date().getTime();
        var tiliCount = Math.floor((nowTime - lastTime) / 1000 / EnergyReturnTime)
        // 修正问题2：移除多余的 Math.round，保证剩余秒数精确性
        var passedEnergySeconds = (nowTime - lastTime) / 1000; // 体力已流逝秒数
        var EnergyTime = EnergyReturnTime - (passedEnergySeconds % EnergyReturnTime); // 下次体力恢复剩余秒数
        this.SetLeaveEnergyTime(EnergyTime);
        if (tiliCount < 0) {
            tiliCount = 0;
        }
        if (this.energy > this.MaxEnergy) {
            let lastDate = this.GetLeaveEnergyTime();
            if (this.CheckLoginDate(lastDate)) {
                this.energy = this.MaxEnergy;
                this.SetLeaveEnergy(this.MaxEnergy);
            }
        } else if ((tiliCount + LeaveEnergy) >= this.MaxEnergy) {
            this.energy = this.MaxEnergy;
            localStorage.setItem('LastGetTime1', nowTime + "");
            this.SetLeaveEnergy(this.energy);
        } else if (tiliCount > 0) {
            this.energy = tiliCount + LeaveEnergy;
            localStorage.setItem('LastGetTime1', nowTime + "");
            this.SetLeaveEnergy(this.energy);
        }
        const config = getConfig()
        var LeaveEnergy = this.GetLeaveEnergy();
        this.Tili.getChildByName("TiliCount").getComponent(Label).string = LeaveEnergy + "/" + this.MaxEnergy;
        this.Tili.getChildByName("user_tl").getChildByName("Bar").setScale(
            LeaveEnergy / this.MaxEnergy,
            1,
            1
        )
        this.Exp.getChildByName("ExpCount").getComponent(Label).string = "还需" + (1000 - config.userData.exp);
        this.Exp.getChildByName("user_tl").getChildByName("Bar").setScale(
            config.userData.exp / 1000,
            1,
            1
        )
    }
    update(deltaTime: number) {
        if (this.timer >= 50) {
            this.refresh();
            this.timer = 0;
        }
        else {
            this.timer++;
        }
    }
    async goBack() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("PveCtrl").active = false
    }

    async tanSuo() {

        this.btnUpdate.interactable = false
        let time = 5
        let self = this
        this.schedule(function () {
            time--
        }, 1, 5)
        this.scheduleOnce(function () {
            self.btnUpdate.interactable = true
        }, 10)
        let [chapter, tribulation, level] = this.chapter.split('-');
        if (Number(level) > 10) {
            return await util.message.prompt({ message: "关卡已探索完" })
        }

        const config = getConfig()
        const token = getToken()
        var LeaveEnergy = this.GetLeaveEnergy();
        if (LeaveEnergy - 2 < 0) {
            return await util.message.prompt({ message: "体力不足" })
        }
        this.SetLeaveEnergy(LeaveEnergy - 2)

        tween(this.PvE_default.children[this.index])
            .to(2, { position: v3(-640, 0) })
            .start();
        this.index++
        if (this.index >= 2) {
            this.index = 0
        }
        this.PvE_default.children[this.index].setPosition(640, 0, 0)
        tween(this.PvE_default.children[this.index])
            .to(2, { position: v3(0, 0) })
            .call(async () => {
                AudioMgr.inst.playOneShot("sound/other/daojian");
                let bossComing = this.bossComing.getComponent(sp.Skeleton)
                bossComing.node.active = true
                bossComing.setAnimation(0, "animation", false)
                bossComing.setCompleteListener(() => {
                    bossComing.node.active = false
                    const postData = {
                        token: token,
                        str: chapter + "-" + tribulation + "-" + level,
                        userId: config.userData.userId,
                    };
                    const options = {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(postData),
                    };
                    fetch(config.ServerUrl.url + "battle2", options)
                        .then(response => {
                            if (!response.ok) {
                                throw new Error('Network response was not ok');
                            }
                            return response.json(); // 解析 JSON 响应
                        })
                        .then(async data => {
                            if (data.success == '1') {
                                var map = data.data;
                                var user = map['user'];
                                const battle = map['battle'];
                                // 3. 存入本地缓存
                                const saveItem: BattleLogItem = {
                                    battleId: battle.id,
                                    saveTime: Date.now(),
                                    battleData: battle.json
                                };
                                battleCache.saveBattleItem(saveItem);
                                updateTiAndHuoli(user);
                                const pveDetail = map['pveDetail'];
                                const rewards = map["rewards"];
                                const reward = map["reward"];
                                const levelUp = map["levelUp"]
                                this.baoCount = user.baoCount
                                const holAnimationPrefab = await util.bundle.load("prefab/FightMap", Prefab)
                                const holAnimationNode = instantiate(holAnimationPrefab)
                                this.node.parent.addChild(holAnimationNode)
                                const fightMapComp = holAnimationNode.getComponent(FightMap)
                                // 自动探索：把开关传入 FightMap，胜利后由其自身延迟复用手动"确定"路径干净结算并销毁，销毁后回调继续下一关；失败/通关/体力不足自然中断
                                fightMapComp.autoExplore = !!(this.zidong && this.zidong.isChecked)
                                fightMapComp.onAutoExploreNext = () => this.tanSuo()
                                await fightMapComp
                                    .render(battle.id, rewards, levelUp)
                                find('Canvas').getComponent(HomeCanvas).audioSource.pause()
                                this.node.parent.getChildByName("FightMap").active = true
                                if (battle.isWin == 0) {
                                    this.BossList.children.forEach((bossNode) => {
                                        bossNode.getChildByName("Node").getComponent(Sprite).spriteFrame = null;
                                    })
                                    for (let i = 0; i < pveDetail["pveBossDetails"].length; i++) {
                                        let pveBossDetails = pveDetail["pveBossDetails"][i];
                                        let bossNode = this.BossList.children[i];
                                        bossNode.getChildByName("Node").getComponent(Sprite).spriteFrame =
                                            await util.bundle.load('game/texture/frames/hero/Header/' + pveBossDetails.bossId + '/spriteFrame', SpriteFrame)
                                    }
                                    const [chapter, tribulation, level] = pveDetail.id.split('-');
                                    var chapters = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
                                    this.mapTitle.getComponent(Label).string = "第" + chapters[tribulation - 1] + "章·" + pveDetail.jieName
                                    this.SpriteSplash.getComponent(Label).string = level + "/10" + "  " + pveDetail.guanName
                                    this.introduce.getComponent(Label).string = pveDetail.introduce
                                    this.progress.getChildByName("ExpCount").getComponent(Label).string = level + "0%"
                                    this.progressBar.setScale(
                                        level / 10,
                                        1,
                                        1
                                    )
                                    if (level == 10) {
                                        this.jiangliNode.active = true
                                        this.jiangliNode.getChildByName("boss").getChildByName("hero").getComponent(Sprite).spriteFrame =
                                            await util.bundle.load('image/ui/icon_69/spriteFrame', SpriteFrame)
                                        this.jiangliNode.getChildByName("boss").getChildByName("Label").getComponent(Label).string = '100'
                                    } else if (level == 5 && reward) {
                                        this.jiangliNode.active = true
                                        this.jiangliNode.getChildByName("boss").getChildByName("hero").getComponent(Sprite).spriteFrame =
                                            await util.bundle.load('game/texture/frames/hero/Header/' + reward + '/spriteFrame', SpriteFrame)
                                        this.jiangliNode.getChildByName("boss").getChildByName("Label").getComponent(Label).string = ''
                                    } else {
                                        this.jiangliNode.active = false
                                    }
                                    config.userData.characters = user.characterList
                                }
                                config.userData.exp = user.exp
                                config.userData.diamond = user.diamond
                                config.userData.lv = user.lv
                                config.userData.chapter = user.chapter
                                this.Exp.getChildByName("ExpCount").getComponent(Label).string = "还需" + (1000 - config.userData.exp)
                                this.ExpBar.setScale(
                                    config.userData.exp / 1000,
                                    1,
                                    1
                                )
                                this.chapter = battle.chapter
                                localStorage.setItem("UserConfigData", JSON.stringify(config))

                            } else {
                                const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                            }
                        })
                        .catch(error => {
                            console.error('There was a problem with the fetch operation:', error);
                        }
                        );

                })
            })
            .start();

    }
    //体力
    GetLeaveEnergy() {
        var key = 'Leave_EnergyNumber2';
        var str = localStorage.getItem(key);
        if (str) {
            return parseInt(str);
        }
        return 0;
    }
    SetLeaveEnergy(i) {
        var key = 'Leave_EnergyNumber2';
        var value = i + "";
        localStorage.setItem(key, value);
    }
    openIntroduceBack() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack.active = true
        this.showSweepMask()
        this.numNode.getComponent(Label).string = this.num + ""
        this.useNumNode.getComponent(Label).string = "0"
        this.shangxianNode.getComponent(Label).string = "今日扫荡宝石：" + this.baoCount + "/20"
        this.resetSweepInput()
    }
    closeIntroduceBack() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack.active = false
        this.hideSweepMask()
        this.resetSweepInput()
    }

    // 在扫荡弹窗下层铺一层全屏半透明黑遮罩，并拦截背景点击（参照 TradeCtrl 的 dim 做法）
    private showSweepMask() {
        if (!this.introduceBack) return
        const p = this.introduceBack.parent || this.node
        if (this.$sweepMask && this.$sweepMask.isValid) {
            this.$sweepMask.active = true
            this.$sweepMask.setSiblingIndex(this.introduceBack.getSiblingIndex())
            // 原生端 Graphics 在节点 disable→enable 后不会重传顶点，不重画第二次打开遮罩就是空的（同 TradeCtrl 的 dim）
            this.drawSweepMask()
            return
        }
        const vs = view.getVisibleSize()
        const mask = new Node('sweepMask')
        mask.parent = p
        mask.layer = this.introduceBack.layer
        mask.addComponent(UITransform).setContentSize(vs.width, vs.height)
        mask.addComponent(Graphics)
        mask.addComponent(BlockInputEvents)
        // 插到 introduceBack 之前：渲染在弹窗下一层（弹窗仍可交互），同时遮住并拦截下方地图的点击
        mask.setSiblingIndex(this.introduceBack.getSiblingIndex())
        this.$sweepMask = mask
        this.drawSweepMask()
    }

    /** 重画遮罩黑底：clear+重画会重新置上顶点的上传标记 */
    private drawSweepMask() {
        const mask = this.$sweepMask
        if (!mask || !mask.isValid) return
        const g = mask.getComponent(Graphics)
        const ut = mask.getComponent(UITransform)
        if (!g || !ut) return
        g.clear()
        g.fillColor = new Color(0, 0, 0, 150)
        g.rect(-ut.width / 2, -ut.height / 2, ut.width, ut.height)
        g.fill()
    }
    private hideSweepMask() {
        if (this.$sweepMask && this.$sweepMask.isValid) this.$sweepMask.active = false
    }

    // 点击已选数量(useNumNode)时浮出输入框，省去一张张点 +
    openSweepInput() {
        const eb = this.ensureSweepEditBox()
        if (!eb) return
        const cur = Number(this.useNumNode.getComponent(Label).string) || 0
        this.useNumNode.active = false
        eb.node.active = true
        eb.node.setSiblingIndex(9999)
        // 占位文案走字符串属性 placeholder（placeholderLabel 已挂上，会写入其 string）
        eb.placeholder = '最多' + (this.num > 0 ? this.num : 0)
        eb.string = cur > 0 ? cur + '' : ''
    }

    // 输入结束：按持有扫荡券数夹紧，同步回写已选/剩余
    commitSweepInput() {
        if (!this.$sweepEdit || !this.$sweepEdit.node.active) return
        const owned = Number(this.num) || 0
        let v = Math.floor(Number(this.$sweepEdit.string))
        if (!v || v < 0) v = 0
        if (v > owned) v = owned
        this.useNumNode.getComponent(Label).string = v + ''
        // numNode(剩余) = 持有总数 - 已选，与 +/− 步进器的联动口径一致
        this.numNode.getComponent(Label).string = (owned - v) + ''
        this.resetSweepInput()
    }

    // 复位输入态，避免残留输入框盖住数量文本
    resetSweepInput() {
        if (this.useNumNode) this.useNumNode.active = true
        if (this.$sweepEdit && this.$sweepEdit.isValid) this.$sweepEdit.node.active = false
    }

    // 懒创建与 useNumNode 重叠的数字输入框（参照商店/交易的动态 EditBox，无需改场景）
    ensureSweepEditBox(): EditBox {
        if (this.$sweepEdit && this.$sweepEdit.isValid) return this.$sweepEdit
        const anchor = this.useNumNode
        if (!anchor) return null
        const parent = anchor.parent || this.introduceBack
        const w = 140, h = 52
        const n = new Node('numEdit')
        n.parent = parent
        n.layer = anchor.layer
        n.setPosition(anchor.position)
        n.addComponent(UITransform).setContentSize(w, h)
        // 边框画在子节点上：EditBox onEnable 时引擎会往自身节点补一个 Sprite，与 Graphics 同节点就是「一个节点两个可渲染组件」，Web 只告警、移动端闪退
        const bg = new Node('bg')
        bg.parent = n
        bg.layer = n.layer
        bg.addComponent(UITransform).setContentSize(w, h)
        const g = bg.addComponent(Graphics)
        g.lineWidth = 2
        g.strokeColor = new Color().fromHEX('#d89954')
        g.roundRect(-w / 2, -h / 2, w, h, 8)
        g.stroke()
        // 先置为非激活再挂 EditBox：避免 addComponent 立即触发 onLoad->_init 自动创建占位/文本 Label，
        // 否则后续对 eb.placeholder 赋值会写进引擎自动建的 Label，把占位显示成 [object Object]
        n.active = false
        const eb = n.addComponent(EditBox)
        // 先不碰 inputMode/maxLength：它们的 setter 会调 _updateTextLabel/_updatePlaceholderLabel，若此时 textLabel/placeholderLabel 未挂，
        // 引擎会自动建 TEXT_LABEL/PLACEHOLDER_LABEL 两个默认文字为 "label" 的孤儿节点且残留在子节点里。先挂好自建 Label 再设。
        const tl = new Node('TEXT')
        tl.parent = n
        tl.layer = n.layer
        tl.addComponent(UITransform).setContentSize(w - 12, h)
        const tlab = tl.addComponent(Label)
        tlab.fontSize = 26; tlab.lineHeight = 30
        tlab.color = new Color().fromHEX('#ffffff')
        tlab.horizontalAlign = Label.HorizontalAlign.CENTER
        tlab.verticalAlign = Label.VerticalAlign.CENTER
        tlab.string = ''  // 新建 Label 默认字符串为 'label'，必须显式置空，否则输入框会显示 label 字样
        const ph = new Node('PH')
        ph.parent = n
        ph.layer = n.layer
        ph.addComponent(UITransform).setContentSize(w - 12, h)
        const phlab = ph.addComponent(Label)
        phlab.fontSize = 18; phlab.lineHeight = 22
        phlab.color = new Color().fromHEX('#8a8a8a')
        phlab.horizontalAlign = Label.HorizontalAlign.CENTER
        phlab.verticalAlign = Label.VerticalAlign.CENTER
        phlab.string = '数量'
        eb.textLabel = tlab
        // 用 placeholderLabel 把自建占位 Label 挂给引擎（placeholder 是字符串属性，直接赋 Label 会变成 [object Object]）
        eb.placeholderLabel = phlab
        // Label 挂好之后再设 inputMode/maxLength，避免引擎自动建孤儿 "label" 节点
        eb.inputMode = EditBox.InputMode.NUMERIC
        eb.maxLength = 5
        eb.node.on(EditBox.EventType.EDITING_DID_ENDED, this.commitSweepInput, this)
        eb.node.on(EditBox.EventType.EDITING_RETURN, this.commitSweepInput, this)
        this.$sweepEdit = eb
        return eb
    }

    async saoDan() {

        var useNum = Number(this.useNumNode.getComponent(Label).string)
        if (Number(useNum) <= 0) {
            return await util.message.prompt({ message: "请选择扫荡券" })
        }
        var LeaveEnergy = this.GetLeaveEnergy();
        if (LeaveEnergy - 2 * useNum < 0) {
            return await util.message.prompt({ message: "体力不足" })
        }
        let [chapter, tribulation, level] = this.chapter.split('-');
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            str: chapter + "-" + tribulation + "-" + level,
            userId: config.userData.userId,
            totalSilverSpent: useNum
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "saodan", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    var map = data.data;
                    var user = map['user'];
                    this.useNumNode.getComponent(Label).string = "0"
                    const reward = map["rewards"];
                    config.userData.bronze1 = user.bronze1
                    config.userData.gold = user.gold
                    config.userData.diamond = user.diamond
                    config.userData.bronze = user.bronze
                    config.userData.darkSteel = user.darkSteel
                    config.userData.purpleGold = user.purpleGold
                    config.userData.crystal = user.crystal
                    config.userData.characters = user.characterList
                    config.userData.exp = user.exp
                    config.userData.lv = user.lv
                    this.baoCount = user.baoCount
                    this.shangxianNode.getComponent(Label).string = "今日扫荡宝石：" + this.baoCount + "/20"
                    this.Exp.getChildByName("ExpCount").getComponent(Label).string = "还需" + (1000 - config.userData.exp)
                    this.ExpBar.setScale(
                        config.userData.exp / 1000,
                        1,
                        1
                    )
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    this.SetLeaveEnergy(LeaveEnergy - 2 * useNum)
                    const rewardsFab = await util.bundle.load("prefab/rewards", Prefab)
                    const rewards = instantiate(rewardsFab)
                    this.node.parent.addChild(rewards)
                    await rewards
                        .getComponent(Rewards)
                        .read(reward)

                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );


    }
}


