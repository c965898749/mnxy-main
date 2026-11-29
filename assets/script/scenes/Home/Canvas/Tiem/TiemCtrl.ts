import { _decorator, Button, Color, Component, EventTouch, Label, Node, Sprite, SpriteFrame, tween, UIOpacity, v3, Vec3 } from 'cc';
import { getConfig, getToken } from 'db://assets/script/common/config/config';
import { CharacterEnum } from 'db://assets/script/game/fight/character/CharacterEnum';
import { util } from 'db://assets/script/util/util';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
// import { HeroCharacterDetail } from '../../../Hero/Canvas/HeroCharacterDetail';
import { ItemCtrl } from "./ItemCtrl";
import { CharacterState, CharacterStateCreate } from 'db://assets/script/game/fight/character/CharacterState';
const { ccclass, property } = _decorator;

@ccclass('TiemCtrl')
export class TiemCtrl extends Component {

    @property(Node)
    Item: Node
    initialized = false;
    @property(Node)
    Zhanli: Node
    arr = []
    //移动速度
    moveSpeed = 0.15
    //排序x间距
    spacingY = 10

    nodePool: Node[] = []

    tempId = 0
    touchId = null
    lastTouchId = null

    power: number = 0;

    // 阵容切换入口节点（Layout 编号 chip，事件统一用代码绑定）
    Layout: Node = null
    // 阵容选择器染色：选中 / 已解锁未选中 / 未解锁
    COLOR_SELECTED = new Color(255, 255, 255, 255)
    COLOR_UNLOCKED = new Color(150, 150, 150, 255)
    COLOR_LOCKED = new Color(90, 90, 90, 255)

    start() {
        this.initSwitchUI()
        this.refresh()
    }

    onEnable() {
        // 每次进入面板都回到编辑态
        this.initSwitchUI()
        if (!this.initialized) {
            // 初始化代码
            this.initialized = true;
        } else {
            this.refresh()
        }

    }

    /** 缓存 Layout 并绑定编号 chip 点击（点 chip 直接切队/解锁） */
    initSwitchUI() {
        this.Layout = this.node.getChildByName("Layout")
        if (this.Layout) {
            this.Layout.children.forEach((n, i) => {
                n.off(Node.EventType.TOUCH_END)
                n.on(Node.EventType.TOUCH_END, () => { this.onCardIndexTap(i + 1) }, this)
            })
        }
        this.renderFormationSelector()
    }

    /** 当前出战阵容号 */
    get currentFormation(): number {
        return getConfig().userData.currentFormation || 1
    }

    /** 已解锁阵容数 */
    get formationCount(): number {
        return getConfig().userData.formationCount || 2
    }

    /** 阵容选择器：选中位亮、已解锁未选中中灰、未解锁深灰 */
    renderFormationSelector() {
        if (!this.Layout) return
        const showIndex = this.currentFormation
        const count = this.formationCount
        this.Layout.children.forEach((n, i) => {
            const index = i + 1
            const color = index == showIndex ? this.COLOR_SELECTED
                : (index <= count ? this.COLOR_UNLOCKED : this.COLOR_LOCKED)
            n.getComponent(Sprite).color = color
            n.children.forEach(c => {
                const sprite = c.getComponent(Sprite)
                if (sprite) sprite.color = color
            })
        })
    }

    /** 点 Layout 编号 chip：已解锁阵容直接切队，下一套未解锁则触发解锁 */
    async onCardIndexTap(index: number) {
        AudioMgr.inst.playOneShot("sound/other/click")
        const count = this.formationCount
        if (index > count) {
            if (index > count + 1) {
                util.message.confirm({ title: "解锁阵容", message: "请先解锁前一套阵容" })
                return
            }
            const cost = this.unlockCost(index)
            const sure = await util.message.confirm({
                title: "解锁阵容",
                message: `解锁第${index}套阵容需消耗${cost}张阵容券，是否解锁？`
            })
            if (!sure) return
            this.unlockFormation(index)
            return
        }
        // 已解锁：点当前出战阵容无副作用，否则直接切队
        if (index == this.currentFormation) return
        await this.switchTo(index)
    }

    /** 解锁第 index 套阵容需要的阵容券：第3套1张，往后翻倍 */
    unlockCost(index: number) {
        return 1 << (index - 3)
    }

    /** 直接切换出战阵容：请求 switchFormation 成功后同步缓存并刷新 */
    async switchTo(index: number) {
        const data = await this.requestServer("switchFormation", { str: index + "" })
        if (!data) return
        if (data.success == '1') {
            this.applyUserInfo(data.data)
            await this.refresh()
        } else {
            util.message.confirm({ message: data.errorMsg || "服务器异常" })
        }
    }

    async unlockFormation(index: number) {
        const data = await this.requestServer("unlockFormation", { str: index + "" })
        if (!data) return
        if (data.success == '1') {
            // 只解锁不上阵，新阵容为空，当前出战阵容不变
            this.applyUserInfo(data.data)
            this.renderFormationSelector()
        } else {
            util.message.confirm({ message: data.errorMsg || "服务器异常" })
        }
    }

    /** POST 到后端并取回响应体，网络异常时返回 null */
    async requestServer(api: string, extra: any) {
        const config = getConfig()
        const postData = {
            token: getToken(),
            userId: config.userData.userId,
            ...extra,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        try {
            const response = await fetch(config.ServerUrl.url + api, options)
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return await response.json()
        } catch (error) {
            console.error('There was a problem with the fetch operation:', error);
            return null
        }
    }

    /** 把后端响应里的用户数据同步进本地缓存 */
    applyUserInfo(userInfo) {
        const config = getConfig()
        config.userData.characters = userInfo.characterList
        config.userData.currentFormation = userInfo.currentFormation || 1
        config.userData.formationCount = userInfo.formationCount || 2
        localStorage.setItem("UserConfigData", JSON.stringify(config))
    }


    async refresh() {
        this.arr = []
        //移动速度
        this.moveSpeed = 0.15
        //排序x间距
        this.spacingY = 10

        this.nodePool = []

        this.tempId = 0
        this.touchId = null
        this.lastTouchId = null
        // 你的刷新逻辑
        const config = getConfig()
        // 编辑态：按上阵位取当前出战阵容成员（go_into_num 由后端据成员表投射）
        const slotOf = (c) => c.goIntoNum
        const create = config.userData.characters.filter(x => x.goIntoNum != 0)
        // 空位先复位（名字/阵营/星级），否则切到另一套阵容时会残留上一套阵容的内容
        this.Item.children.forEach(n => {
            n.getChildByName("tiemHeader").children[0].getComponent(Sprite).spriteFrame = null
            const nameLabel = n.children[2] && n.children[2].getComponent(Label)
            if (nameLabel) nameLabel.string = ""
            const campLabel = n.children[3] && n.children[3].getComponent(Label)
            if (campLabel) campLabel.string = ""
            if (n.children[4]) {
                n.children[4].children.forEach(s => {
                    s.active = false
                    if (s.children.length > 0) s.children[0].active = false
                })
                n.children[4].active = false
            }
        })
        //初始化战力
        this.power = 0
        for (let i = 0; i < create.length; i++) {
            const meta = CharacterEnum[create[i].id]
            var goIntoNum = slotOf(create[i])
            this.Item.children[goIntoNum - 1].getChildByName("tiemHeader").children[0].getComponent(Sprite).spriteFrame =
                await util.bundle.load(`game/texture/frames/hero/Header/${create[i].id}/spriteFrame`, SpriteFrame)
            // 渲染星级
            this.Item.children[goIntoNum - 1].children[4].active = true
            this.Item.children[goIntoNum - 1].children[3].active = true
            this.Item.children[goIntoNum - 1].children[2].active = true
            this.Item.children[goIntoNum - 1].children[4].children.forEach(n => n.active = false)
            for (let j = 0; j < create[i].star; j++) {
                this.Item.children[goIntoNum - 1].children[4].children[j].active = true
                if (j + 0.5 < create[i].star) {
                    this.Item.children[goIntoNum - 1].children[4].children[j].children[0].active = true
                }
            }
            this.Item.children[goIntoNum - 1].children[2].getComponent(Label).string = create[i].name + (create[i].flyup > 0 ? "+" + create[i].flyup : "") + "  Lv" + create[i].lv + "/" + create[i].maxLv
            // 仙、佛、圣、魔、妖、兽
            const cmp = new Map([
                ['sacred', '仙界'],
                ['nature', '兽界'],
                ['machine', '人界'],
                ['dark', '妖界'],
            ]);
            this.power = this.power + parseInt(this.getZhanli(create[i]).toString())
            const position = ["仙灵", "神将", "武圣"]
            this.Item.children[goIntoNum - 1].children[3].getComponent(Label).string = cmp.get(create[i].camp) + "." + create[i].profession
            // // 绑定事件
            // this.Item.children[goIntoNum - 1].on("click", () => { this.clickFun(create[i]) })
            continue
        }
        this.Zhanli.getComponent(Label).string = this.power + ""
        this.Item.children.forEach(element => {

            let node: Node = element
            // node.opacity = 0;
            // node.scale = 1
            console.log(this.tempId, 33333)
            let pos = v3(0, 0)
            if (this.tempId == 0) {
                pos = v3(-40, 310)
            } else if (this.tempId == 1) {
                pos = v3(0, 155)
            } else if (this.tempId == 2) {
                pos = v3(50, 0)
            } else if (this.tempId == 3) {
                pos = v3(0, -155)
            } else if (this.tempId == 4) {
                pos = v3(-40, -310)
            }
            // let pos = this.getItemPos(this.tempId, this.tempId + 1)
            console.log(pos)
            let id = this.tempId
            var aa = create.filter(x => slotOf(x) - 1 == id)
            let data = {
                name: id,
                id: id,
                index: id,
                node: node,
                originPos: pos,
                checkPos: pos,
                create: aa && aa.length > 0 ? aa[0] : null
            }
            this.arr.push(data);
            node.getComponent(ItemCtrl).initData(data, this)
            this.tempId++
        });
        this.renderFormationSelector()
    }
    public getZhanli(create: CharacterStateCreate) {
        // let zhanli = propts[PART_PROPTS.GongJi] * 25 + propts[PART_PROPTS.FangYu] * 25 + propts[PART_PROPTS.XueLiang] + propts[PART_PROPTS.BaoJi] * 2 + 500 * propts[PART_PROPTS.ShanBi] + 300 * (propts[PART_PROPTS.HuoGong] + propts[PART_PROPTS.HuoKang] + propts[PART_PROPTS.BingGong] + propts[PART_PROPTS.BingKang])
        let zhanli = create.attack * 25 + create.defence ? create.defence * 25 : 0 + create.maxHp + 300 * create.speed
        return zhanli;
    }

    update(deltaTime: number) {

    }

    async itemUpdate() {
        var item = this.arr.sort(this.sortDataf)
        var str = [];
        for (var i = 0; i < item.length; i++) {
            item[i].node.getChildByName("1").getComponent(Sprite).spriteFrame =
                await util.bundle.load(`image/number/${i + 1}/spriteFrame`, SpriteFrame)
            if (item[i].create) {
                str.push(item[i].create.id)
            } else {
                str.push("@")
            }
        }
        //更新战队
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            str: str.join(','),
            userId: config.userData.userId
        };
        console.log(item, 555)
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "itemUpdate", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                console.log(data); // 处理响应数据
                if (data.success == '1') {
                    var userInfo = data.data;
                    config.userData.characters = userInfo.characterList
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );
    }


    getItemPos(i, totalCount) {
        let startY = -(totalCount - 1) * (145 + this.spacingY) / 2
        let startX = -40
        if (i == 0 || i == 4) {
            startX = -40
        } else if (i == 1 || i == 3) {
            startX = 0
        } else {
            startX = 50
        }
        let pos = v3(0, 0)
        pos.y = startY + (145 + this.spacingY) * i
        pos.x = startX
        return pos
    }

    upDateIndexByX(isEnd = false) {
        this.arr.sort(this.sortData)
        let count = this.arr.length;
        for (let i = 0; i < count; i++) {
            let data = this.arr[i]
            if (!isEnd && data.index == i) continue;
            data.index = i
            let pos = this.getItemPos(i, count)
            data.originPos = pos
            if (data.node.getComponent(ItemCtrl).isTouch) {
                continue;
            }
            data.checkPos = pos
            tween(data.node)
                .to(this.moveSpeed, { position: pos })
                .start()
        }
    }
    //获取按照x轴大小
    sortData(a, b) {
        return a.checkPos.y - b.checkPos.y
    }

    sortDataf(a, b) {
        return b.checkPos.y - a.checkPos.y
    }


    // 返回

}


