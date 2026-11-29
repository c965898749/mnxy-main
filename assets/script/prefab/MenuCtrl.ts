import { _decorator, Component, EventTouch, find, instantiate, Label, Node, Prefab, UITransform, Vec2, Vec3 } from 'cc';
import { battleCache, BattleLogItem, chatCache, getConfig, getToken } from '../common/config/config';
import { ChannelType } from '../common/config/ChatMsg';
import { util } from '../util/util';
import { AudioMgr } from '../util/resource/AudioMgr';
import { DzDetailCtrl } from './DzDetailCtrl';
import { ChatCrtl } from '../scenes/Home/Canvas/ChatCrtl/ChatCrtl';
import { FightMap } from '../scenes/Fight/Canvas/FightMap';
import { HomeCanvas } from '../scenes/Home/HomeCanvas';
const { ccclass } = _decorator;

// 菜单操作的对象：本服好友
export type MenuFriend = {
    userId: number
    nickname?: string
}

// 菜单条目组：friend = 好友面板（聊天/查看/邀请/断交），chat = 聊天名字（私聊/加好友/切磋/查看）
export type MenuMode = 'friend' | 'chat'

export type MenuOption = {
    // 断交成功后的回调，好友面板用它刷新列表和顶部好友数
    onDelFriend?: () => void
    // 菜单条目组，不传按 friend（好友面板语义）
    mode?: MenuMode
}

/**
 * 玩家操作菜单（prefab/menu）
 * Layout 下 4 个同名 btn 按顺序对应一组条目，文字运行时按 mode 重设：
 * friend：聊天/查看/邀请/断交（好友面板）；chat：私聊/加好友/切磋/查看（聊天消息点名字）；
 * 点菜单以外的任何地方收掉菜单
 */
@ccclass('MenuCtrl')
export class MenuCtrl extends Component {

    private $friend: MenuFriend = null
    private $option: MenuOption = null
    // 点外部关闭挂在父节点上，销毁时必须解绑，否则残留回调会去操作已销毁的节点
    private $outsideNode: Node = null
    private $onOutside: (event: EventTouch) => void = null

    /**
     * 打开菜单，同一屏只保留一个
     * @param friend 操作对象
     * @param parent 挂载父节点，默认 Canvas（挂最后一层保证盖在业务面板上）
     * @param uiPoint 菜单位置，传 UI 坐标（一般用点击事件的 getUILocation），不传就居中
     * @param option 回调/条目组模式等附加信息
     */
    static async open(friend: MenuFriend, parent: Node = find('Canvas'), uiPoint: Vec2 = null, option: MenuOption = null) {
        if (!friend || friend.userId == null) return
        if (!parent) return
        // 列表里带过来的 id 可能是字符串形式，统一成数字再往下用（断交、私聊 key 都按数字算）
        const userId = Number(friend.userId)
        if (!userId) return
        friend = { userId: userId, nickname: friend.nickname }
        const last = parent.getChildByName('menu')
        if (last) last.destroy()
        const prefab = await util.bundle.load('prefab/menu', Prefab)
        const node = instantiate(prefab)
        parent.addChild(node)
        // 预制体上没挂脚本也能用，挂了则复用
        const ctrl = node.getComponent(MenuCtrl) ?? node.addComponent(MenuCtrl)
        ctrl.setup(friend, option, uiPoint)
        return node
    }

    private setup(friend: MenuFriend, option: MenuOption, uiPoint: Vec2) {
        this.$friend = friend
        this.$option = option ?? null
        this.place(uiPoint)
        this.bindButtons()
        this.bindOutsideClose()
    }

    /**
     * 摆到点击处并夹在父节点范围内，靠边的列表项不会把菜单甩出屏幕
     */
    private place(uiPoint: Vec2) {
        const parentUT = this.node.parent?.getComponent(UITransform)
        if (!parentUT) return
        if (!uiPoint) {
            this.node.setPosition(0, 0, 0)
            return
        }
        const selfUT = this.node.getComponent(UITransform)
        const p = parentUT.convertToNodeSpaceAR(new Vec3(uiPoint.x, uiPoint.y, 0))
        const halfW = (selfUT ? selfUT.width : 200) / 2
        const halfH = (selfUT ? selfUT.height : 300) / 2
        const x = Math.min(Math.max(p.x, -parentUT.width / 2 + halfW), parentUT.width / 2 - halfW)
        const y = Math.min(Math.max(p.y, -parentUT.height / 2 + halfH), parentUT.height / 2 - halfH)
        this.node.setPosition(x, y, 0)
    }

    /**
     * 4 个 btn 同名，只能按 Layout 子节点顺序绑；菜单节点走节点池复用时也要先 off 再 on
     * 预制体里烤死的是好友组文字，chat 组整行换掉
     */
    private bindButtons() {
        const layout = this.node.getChildByName('Layout')
        if (!layout) return
        const isChat = this.$option?.mode == 'chat'
        const handlers = isChat
            ? [
                () => this.clickChatFun(),
                () => this.clickAddFriendFun(),
                () => this.clickFightFun(),
                () => this.clickLookFun(),
            ]
            : [
                () => this.clickChatFun(),
                () => this.clickLookFun(),
                () => this.clickInviteFun(),
                () => this.clickDelFun(),
            ]
        const labels = isChat ? ["私聊", "加好友", "切磋", "查看"] : ["聊天", "查看", "邀请", "断交"]
        const btns = layout.children
        for (let i = 0; i < btns.length && i < handlers.length; i++) {
            const labelNode = btns[i].getChildByName('Label')
            if (labelNode) {
                const label = labelNode.getComponent(Label)
                if (label) label.string = labels[i]
            }
            btns[i].off('click')
            btns[i].on('click', () => {
                AudioMgr.inst.playOneShot("sound/other/click");
                // 不管点哪个都先收菜单：查看/聊天会盖上来，断交后菜单里的对象已经不存在了
                this.close(false)
                handlers[i]()
            }, this)
        }
    }

    // 点菜单外面（父节点收到没冒泡自本菜单的触摸）就收掉
    private bindOutsideClose() {
        const root = this.node.parent
        if (!root) return
        this.$outsideNode = root
        this.$onOutside = (event: EventTouch) => {
            let node: Node = event?.target as Node
            while (node && node !== this.node) node = node.parent
            if (node === this.node) return
            this.close()
        }
        root.on(Node.EventType.TOUCH_START, this.$onOutside, this)
    }

    /** 聊天：切到与该好友的私聊会话 */
    private clickChatFun() {
        const chat = find('Canvas/ChatCrtl')
        const ctrl = chat?.getComponent(ChatCrtl)
        if (!ctrl) {
            util.message.prompt({ message: "聊天界面未就绪" })
            return
        }
        ctrl.openPrivate(this.$friend.userId, this.$friend.nickname)
    }

    /** 查看：对方战队面板，好友都是本服玩家，不用带 server */
    private clickLookFun() {
        DzDetailCtrl.open(this.$friend.userId)
    }

    /** 邀请：本期不做 */
    private clickInviteFun() {
        util.message.prompt({ message: "功能暂未开放" })
    }

    /** 加好友（结伴）：与战队面板/好友面板手动输 ID 走同一个 invitationSend，重复结伴/上限由后端拦截 */
    private clickAddFriendFun() {
        const config = getConfig()
        // 后端约定：id=发起人（我），userId=对方（与 DzDetailCtrl.clickJiebanFun 同一格式）
        const postData = {
            token: getToken(),
            userId: this.$friend.userId + '',
            id: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "invitationSend", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                // 成功时后端也把“结伴中”放在 errorMsg 返回，统一透出即可
                util.message.confirm({ message: data.errorMsg || (data.success == '1' ? "结伴中" : "服务器异常") })
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            });
    }

    /** 切磋：和好友面板“挑战”同一个 battle3 */
    private clickFightFun() {
        MenuCtrl.spar(this.$friend.userId)
    }

    /**
     * 好友切磋：battle3 开战 → 战报存本地缓存 → 挂 FightMap 播开打动画；
     * 好友面板“挑战”按钮和菜单“切磋”共用，battle3 后端约定 id=对方、userId=我
     */
    static async spar(userId: number, onSuccess?: () => void) {
        const config = getConfig()
        const postData = {
            token: getToken(),
            id: userId,
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "battle3", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(async data => {
                if (data.success == '1') {
                    const saveItem: BattleLogItem = {
                        battleId: data.data.id,
                        saveTime: Date.now(),
                        battleData: data.data.json
                    };
                    battleCache.saveBattleItem(saveItem);
                    const canvas = find('Canvas')
                    const holAnimationPrefab = await util.bundle.load("prefab/FightMap", Prefab)
                    const holAnimationNode = instantiate(holAnimationPrefab)
                    canvas.addChild(holAnimationNode)
                    await holAnimationNode
                        .getComponent(FightMap)
                        .render(data.data.id, null, null)
                    canvas.getComponent(HomeCanvas).audioSource.pause()
                    canvas.getChildByName("FightMap").active = true
                    onSuccess?.()
                } else {
                    util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            });
    }

    /** 断交：后端双向删 friend_relation，本地只清这一个会话的缓存 */
    private async clickDelFun() {
        const ok = await util.message.confirm({ message: `确定与 ${this.$friend.nickname || this.$friend.userId} 断交？` })
        if (!ok) return
        const config = getConfig()
        // 后端约定：id=对方，userId=我
        const postData = {
            token: getToken(),
            userId: config.userData.userId,
            id: this.$friend.userId + ''
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "delFriend", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                if (data.success == '1') {
                    chatCache.clearSingleChannel(ChannelType.PRIVATE, this.$friend.userId)
                    this.$option?.onDelFriend?.()
                }
                util.message.confirm({ message: data.errorMsg || "服务器异常" })
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            });
    }

    private close(playSound = true) {
        if (playSound) AudioMgr.inst.playOneShot("sound/other/click");
        this.node.destroy()
    }

    onDestroy() {
        if (this.$outsideNode && this.$onOutside) {
            this.$outsideNode.off(Node.EventType.TOUCH_START, this.$onOutside, this)
        }
        this.$outsideNode = null
        this.$onOutside = null
    }
}
