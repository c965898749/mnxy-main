import { _decorator, Component, find, instantiate, Label, Node, Prefab, RichText, Sprite, SpriteFrame } from 'cc';
import { battleCache, getConfig, getToken } from 'db://assets/script/common/config/config';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { FightMap } from '../../../Fight/Canvas/FightMap';
import { HomeCanvas } from '../../HomeCanvas';
import { DzDetailCtrl } from 'db://assets/script/prefab/DzDetailCtrl';
import { Rewards } from '../../rewards/Rewards';
import { MessageBadge } from './MessageBadge';
const { ccclass, property } = _decorator;

@ccclass('MessageCrtl')
export class MessageCrtl extends Component {
    @property({ type: Node, tooltip: "任务列表" }) ContentNode: Node = null;
    @property(Node)
    zhan: Node
    @property(Node)
    find: Node
    @property(Node)
    rew: Node
    initialized: boolean = false
    type = 1;
    isChongzhi=false
    
    start() {
        this.refresh()
    }
    onEnable() {
        if (!this.initialized) {
            // 初始化代码
            this.initialized = true;
        } else {
            this.refresh()
        }

    }
    refresh() {
        // 三个页签的角标数量与当前列表同步刷新（领取/同意后也会走这里）
        this.refreshNums()
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            str: this.type
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "messageList", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                let messageDetails = data.data
                this.node.active = true
                const nodePool = util.resource.getNodePool(
                    await util.bundle.load("prefab/messageDetail", Prefab)
                )
                const childrens = [...this.ContentNode.children]
                for (let i = 0; i < childrens.length; i++) {
                    const node = childrens[i];
                    node.getChildByName("regitPlaye").off("click")
                    node.getChildByName("savePlay").off("click")
                    node.getChildByName("getRewards").off("click")
                    node.getChildByName("fEsmZCGbB").off("click")
                    node.getChildByName("fEsnbpxoT").off("click")
                    // 头像上挂的是 TOUCH_END，不跟着 off 掉，回收后再取给类型 1/3 的行就会残留上一位申请人的回调
                    const oldHeader = node.getChildByName("yxjm_df_txk")
                    if (oldHeader) oldHeader.off(Node.EventType.TOUCH_END)
                    nodePool.put(node)
                }

                for (let i = 0; i < messageDetails.length; i++) {
                    let messageDetail = messageDetails[i]
                    let item = nodePool.get()

                    if (this.type == 1) {
                        item.getChildByName("regitPlaye").active = true
                        item.getChildByName("savePlay").active = true
                        item.getChildByName("fEsmZCGbB").active = false
                        item.getChildByName("fEsnbpxoT").active = false
                        item.getChildByName("getRewards").active = false
                        item.getChildByName("regitPlaye").on("click", () => { this.clickFun(messageDetail.battleId) })
                        item.getChildByName("savePlay").on("click", () => { this.clickFun2(messageDetail.battleId) })
                        item.getChildByName("yxjm_df_txk").children[0].getComponent(Sprite).spriteFrame =
                            await util.bundle.load(messageDetail.img, SpriteFrame)

                        let content = null;
                        if (messageDetail.type == "0") {
                            //副本pk
                            content = `<color=#E36F1A>${messageDetail.timeStr} <color=#EEE365>我 </color>探索了关卡<color=#EEE365>${messageDetail.toUserName}</color>，激烈战斗后最终<color=#00BCD4>${messageDetail.isWin == 0 ? '获胜' : '落败'}</color>。</color>`
                        } else if (messageDetail.type == "1") {
                            if (config.userData.userId != messageDetail.userId) {
                                content = `<color=#E36F1A>${messageDetail.timeStr}  <color=#EEE365>我 </color>在<color=#EEE365>竞技场</color>遭到<color=#EEE365>${messageDetail.userName}</color>偷袭，毫无防备最终<color=#00BCD4>${messageDetail.isWin == 1 ? '获胜' : '落败'}</color>。</color>`

                            } else {
                                content = `<color=#E36F1A>${messageDetail.timeStr}  <color=#EEE365>我 </color>在<color=#EEE365>竞技场</color>攻击了<color=#EEE365>${messageDetail.toUserName}</color>，激烈战斗后最终<color=#00BCD4>${messageDetail.isWin == 0 ? '获胜' : '落败'}</color>。</color>`
                            }
                        } else if (messageDetail.type == "3") {
                            if (config.userData.userId != messageDetail.userId) {
                                content = `<color=#E36F1A>${messageDetail.timeStr}  <color=#EEE365>我 </color>在<color=#EEE365>好友挑战</color>遭到<color=#EEE365>${messageDetail.userName}</color>偷袭，毫无防备最终<color=#00BCD4>${messageDetail.isWin == 1 ? '获胜' : '落败'}</color>。</color>`

                            } else {
                                content = `<color=#E36F1A>${messageDetail.timeStr}  <color=#EEE365>我 </color>在<color=#EEE365>好友挑战</color>攻击了<color=#EEE365>${messageDetail.toUserName}</color>，激烈战斗后最终<color=#00BCD4>${messageDetail.isWin == 0 ? '获胜' : '落败'}</color>。</color>`
                            }
                        } else if (messageDetail.type == "4") {
                            content = `<color=#E36F1A>${messageDetail.timeStr}  <color=#EEE365>${messageDetail.userName}</color>在<color=#EEE365>擂台赛</color>攻击了<color=#EEE365>${messageDetail.toUserName}</color>，激烈战斗后最终<color=#00BCD4>${messageDetail.isWin == 0 ? '获胜' : '落败'}</color>。</color>`

                        } else if (messageDetail.type == "7") {
                            if (config.userData.userId != messageDetail.userId) {
                                content = `<color=#E36F1A>${messageDetail.timeStr}  <color=#EEE365>我 </color>在<color=#EEE365>矿场抢夺</color>遭到<color=#EEE365>${messageDetail.userName}</color>偷袭，毫无防备最终<color=#00BCD4>${messageDetail.isWin == 1 ? '获胜' : '落败'}</color>。</color>`

                            } else {
                                content = `<color=#E36F1A>${messageDetail.timeStr}  <color=#EEE365>我 </color>在<color=#EEE365>矿场抢夺</color>攻击了<color=#EEE365>${messageDetail.toUserName}</color>，激烈战斗后最终<color=#00BCD4>${messageDetail.isWin == 0 ? '获胜' : '落败'}</color>。</color>`
                            }

                        }
                        item.getChildByName("RichText").getComponent(RichText).string = content
                    } else if (this.type == 2) {
                        item.getChildByName("regitPlaye").active = false
                        item.getChildByName("savePlay").active = false
                        item.getChildByName("getRewards").active = false
                        item.getChildByName("fEsmZCGbB").active = true
                        item.getChildByName("fEsnbpxoT").active = true
                        item.getChildByName("fEsmZCGbB").on("click", () => { this.fEsmZCGbB(messageDetail.id) })
                        item.getChildByName("fEsnbpxoT").on("click", () => { this.fEsnbpxoT(messageDetail.id) })
                        item.getChildByName("yxjm_df_txk").children[0].getComponent(Sprite).spriteFrame =
                            await util.bundle.load(messageDetail.gameImg, SpriteFrame)
                        // 点头像先看申请人上阵的战队，合不合眼再决定通过还是拒绝；
                        // 好友申请只在本服流转（messageList 直接查的主库），不用带 server
                        const header = item.getChildByName("yxjm_df_txk")
                        header.off(Node.EventType.TOUCH_END)
                        header.on(Node.EventType.TOUCH_END, () => {
                            DzDetailCtrl.open(messageDetail.userId)
                        })

                        let content = null;
                        content = `<color=#E36F1A>主人，我们收到<color=#EEE365>${messageDetail.nickname}</color>好友申请！</color>`
                        item.getChildByName("RichText").getComponent(RichText).string = content
                    } else if (this.type == 3) {
                        item.getChildByName("regitPlaye").active = false
                        item.getChildByName("savePlay").active = false
                        item.getChildByName("fEsmZCGbB").active = false
                        item.getChildByName("fEsnbpxoT").active = false
                        item.getChildByName("getRewards").active = true
                        item.getChildByName("getRewards").on("click", () => { this.clickRewards(messageDetail.giftCode) })
                        item.getChildByName("yxjm_df_txk").children[0].getComponent(Sprite).spriteFrame =
                            await util.bundle.load('image/MessageCrtl/rewads/meg/spriteFrame', SpriteFrame)

                        let content = null;
                        content = `<color=#E36F1A>主人，我们收到<color=#EEE365>${messageDetail.giftName}</color>:${messageDetail.description}</color>`
                        item.getChildByName("RichText").getComponent(RichText).string = content
                    }
                    // // 绑定事件

                    this.ContentNode.addChild(item)
                    continue
                }
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    async clickFun(id) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const holAnimationPrefab = await util.bundle.load("prefab/FightMap", Prefab)
        const holAnimationNode = instantiate(holAnimationPrefab)
        this.node.parent.addChild(holAnimationNode)
        await holAnimationNode
            .getComponent(FightMap)
            .render(id, null, null)
        find('Canvas').getComponent(HomeCanvas).audioSource.pause()
        this.node.parent.getChildByName("FightMap").active = true
    }
    async clickFun2(fightId) {
        AudioMgr.inst.playOneShot("sound/other/click");
        if (!this.isChongzhi) {
            const result = await util.message.confirm({
                message: "确定使用100灵石留影吗?"
            })
            // 是否确定
            if (result === false) return
        }
        this.isChongzhi = true
        const battleInfo = await battleCache.getBattleFullInfo(fightId);
        const config = getConfig()
        const postData = {
            token: battleInfo.name0,
            str: JSON.stringify(battleInfo),
            userId: config.userData.userId,
            id: fightId,
            finalLevel: battleInfo.isWin,
            difficultyLevel: battleInfo.name1
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "savePlay", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    let userInfo = data.data;
                    config.userData.diamond = userInfo.diamond
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
                this.refresh()
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );
    }
    fEsmZCGbB(id) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            id: id,
            str: "1",
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "invitationHandle", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    // let userInfo = data.data;
                    // config.userData.gold = userInfo.gold
                    // config.userData.diamond = userInfo.diamond
                    // config.userData.soul = userInfo.soul
                    // config.userData.characters = userInfo.characterList
                    // localStorage.setItem("UserConfigData", JSON.stringify(config))
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
                this.refresh()
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );
    }
    fEsnbpxoT(id) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            id: id,
            str: "2",
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "invitationHandle", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    // let userInfo = data.data;
                    // config.userData.gold = userInfo.gold
                    // config.userData.diamond = userInfo.diamond
                    // config.userData.soul = userInfo.soul
                    // config.userData.characters = userInfo.characterList
                    // localStorage.setItem("UserConfigData", JSON.stringify(config))
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
                this.refresh()
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    clickRewards(giftCode) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            str: giftCode,
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "receive", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    // 后端改为 { rewards, user } 结构下发，与 DailyView 领取一致：弹 Rewards 窗口直观展示礼包内容
                    let map = data.data;
                    let userInfo = map['user'];
                    let reward = map["rewards"];
                    config.userData.gold = userInfo.gold
                    config.userData.diamond = userInfo.diamond
                    config.userData.soul = userInfo.soul
                    config.userData.characters = userInfo.characterList
                    config.userData.bronze = userInfo.bronze
                    config.userData.darkSteel = userInfo.darkSteel
                    config.userData.purpleGold = userInfo.purpleGold
                    // 礼包中的功勋（后端已累加并随 userInfo.gongxun 下发）
                    config.userData.gongxun = (userInfo.gongxun == null ? config.userData.gongxun : userInfo.gongxun)
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    const rewardsFab = await util.bundle.load("prefab/rewards", Prefab)
                    const rewards = instantiate(rewardsFab)
                    this.node.parent.addChild(rewards)
                    await rewards
                        .getComponent(Rewards)
                        .read(reward)
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
                this.refresh()
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );

    }
    /** 拉取三类消息数量，填到 SpriteSplash 下三个 lian 的 num 角标上，并同步主界面消息入口角标 */
    async refreshNums() {
        // MessageBadge.refresh 内部会顺便刷新一级入口的红点数字角标
        const counts = await MessageBadge.refresh()
        this.setNumLabel(this.zhan, counts[0])
        this.setNumLabel(this.find, counts[1])
        this.setNumLabel(this.rew, counts[2])
    }
    // 场景里角标节点叫 Label-001，预留 num 命名兼容
    private setNumLabel(lian: Node, count: number) {
        const num = lian?.getChildByName("num") || lian?.getChildByName("Label-001")
        if (!num) return
        num.active = count > 0
        num.getComponent(Label).string = count > 99 ? "99+" : `${count}`
    }
    update(deltaTime: number) {


    }
    async goBack2() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("MessageCrtl").active = false
    }
    async zhanbao() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.zhan.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian/spriteFrame', SpriteFrame)
        this.find.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.rew.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.type = 1;
        this.refresh()
    }
    async frineds() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.zhan.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.find.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian/spriteFrame', SpriteFrame)
        this.rew.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.type = 2;
        this.refresh()
    }
    async rewads() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.zhan.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.find.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.rew.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian/spriteFrame', SpriteFrame)
        this.type = 3;
        this.refresh()
    }
}


