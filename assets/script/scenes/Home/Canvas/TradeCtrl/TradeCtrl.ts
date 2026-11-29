import { _decorator, BlockInputEvents, Button, Color, Component, EditBox, find, Graphics, Label, Layout, Mask, Node, ScrollView, UITransform } from 'cc';
import { getConfig, getToken, stockConfig } from '../../../../common/config/config';
import { ItemEnum } from '../../../../game/fight/item/ItemEnum';
import { util } from '../../../../util/util';
import { AudioMgr } from '../../../../util/resource/AudioMgr';
const { ccclass } = _decorator;

// 交易挂单类型：与后端 game_trade_order.item_type 对齐
const TYPE_EQUIP = 1
const TYPE_MATERIAL = 2
const TYPE_HERO = 3
// 页签：装备/材料/英雄/我的，前三位映射到 item_type，我的走 tradeMine
const TABS: { name: string, itemType: number }[] = [
    { name: "装备", itemType: TYPE_EQUIP },
    { name: "材料", itemType: TYPE_MATERIAL },
    { name: "英雄", itemType: TYPE_HERO },
    { name: "我的", itemType: 0 },
]
// 价格区间，与后端常量一致，前端先行校验减少无效请求
const PRICE_MIN = 100
const PRICE_MAX = 99999999
const MATERIAL_PRICE_MAX = 10000
// 成交手续费比例（%，与后端 GameServiceServiceImpl.TRADE_FEE_RATE 同值）：买家照标价付款、卖家到手扣除此比例
const FEE_RATE = 20

// 配色（深底面板 + 金标题 + 可点按钮高对比）
const C_PANEL = "#2E2A3F"
const C_TITLE = "#FFD778"
const C_TAB_ON = "#C9A227"
const C_TAB_OFF = "#4A4560"
const C_BTN = "#C0392B"
const C_BTN_SUB = "#5B5470"
const C_ROW = "#3A3550"
const C_HL = "#6E5B1F"
const C_TEXT = "#FFFFFF"
const C_SUB = "#B9B3C8"

/** 上架弹框里一条可选物品的描述 */
type PickItem = {
    itemType: number
    // 装备=eq uuid，材料=item config id，英雄=card 编码 id（后端解析真实 uuid）
    itemUuid: string
    name: string
    desc: string
    // 材料可选数量上限
    maxCount?: number
}

/**
 * 交易广场面板（全代码动态搭建，不依赖预制体/场景编辑）
 * 沿用项目"运行时 addChild 到 Canvas + 代码搭全屏面板"惯例（同 HomeCanvas.wbBanner / MenuCtrl.open）
 * 打开：TradeCtrl.open(tab, focusOrderId)
 */
@ccclass('TradeCtrl')
export class TradeCtrl extends Component {

    $tab = 0
    $focusOrderId = 0
    // 列表数据缓存，重渲染（取消/购买后）不必回源
    $orders: any[] = []
    $buyLogs: any[] = []
    // 材料限价区间：itemId -> {min,max}，由 tradeList 下发（GM 后台配置）
    $priceCfg: { [k: string]: { min: number, max: number } } = {}
    // 成交手续费比例（%），tradeList 下发（与后端 game_trade_config 同源），默认 FEE_RATE
    $feeRate: number = FEE_RATE
    // 上架弹框
    $dialog: Node = null
    $picks: PickItem[] = []
    $picked: PickItem = null
    $priceEdit: EditBox = null
    $countEdit: EditBox = null
    $countRow: Node = null
    // 上架弹框的手续费/预计到手提示 Label 节点
    $feeTip: Node = null
    /**
     * 静态骨架的 Graphics 重画指令（遮罩/底板/头部按钮）
     * close() 只把节点 active=false、open() 复用同一节点，而引擎的 Graphics.onEnable 只换材质不重传顶点
     * （Mask.onEnable 会自己 _updateGraphics，所以裁剪一直正常），原生端二次激活后这些底子就会变空
     */
    private $redraws: { g: Graphics, draw: (g: Graphics) => void }[] = []
    // 尺寸
    private W = 1000
    private H = 1400

    /**
     * 打开面板：已存在则复用并切页签，避免重复实例化
     * @param tab 0装备/1材料/2英雄/3我的
     * @param focusOrderId 需要定位高亮的挂单 id（TRADE_AD 点击带入），0 表示不定位
     */
    static open(tab: number = 0, focusOrderId: number = 0, parent: Node = find('Canvas')): TradeCtrl {
        if (!parent) return null
        const last = parent.getChildByName('TradeCtrl')
        if (last) {
            const ctrl = last.getComponent(TradeCtrl)
            if (ctrl) {
                last.active = true
                last.setSiblingIndex(last.parent.children.length - 1)
                ctrl.enter(tab, focusOrderId)
                return ctrl
            }
            last.destroy()
        }
        const node = new Node('TradeCtrl')
        node.parent = parent
        node.layer = parent.layer
        const ctrl = node.addComponent(TradeCtrl)
        ctrl.enter(tab, focusOrderId)
        return ctrl
    }

    enter(tab: number, focusOrderId: number) {
        this.buildRoot()
        // 复用旧节点时 buildRoot 会早返回，静态底子必须重画，否则移动端第二次打开背景变透明
        this.redrawStatics()
        this.switchTab(tab, focusOrderId)
    }

    /**
     * 用 draw 在节点上画一次 Graphics；keep=true 时登记重画指令，供面板二次激活时重放。
     * 只有面板存活期不变的静态骨架走 keep=true；每次 renderList 都会重建销毁的列表行走 false，避免指令数组无限增长
     */
    private paint(node: Node, draw: (g: Graphics) => void, keep: boolean = false): Graphics {
        let g = node.getComponent(Graphics)
        if (!g) g = node.addComponent(Graphics)
        if (keep) this.$redraws.push({ g, draw })
        g.clear()
        draw(g)
        return g
    }

    /** 重放全部静态绘制（clear+重画会重新置上顶点的上传标记） */
    private redrawStatics() {
        // 先剔除已随列表行销毁的指令，防数组只增不减
        this.$redraws = this.$redraws.filter(x => x.g && x.g.isValid)
        for (const x of this.$redraws) {
            x.g.clear()
            x.draw(x.g)
        }
    }

    // ==================== 骨架搭建 ====================

    private buildRoot() {
        if (this.node.getChildByName('dim')) return
        const canvasUT = this.node.parent?.getComponent(UITransform)
        this.W = canvasUT ? Math.min(canvasUT.width * 0.94, 1000) : 940
        this.H = canvasUT ? Math.min(canvasUT.height * 0.86, 1500) : 1320

        const layer = this.node.layer
        this.node.addComponent(UITransform).setContentSize(canvasUT ? canvasUT.width : this.W, canvasUT ? canvasUT.height : this.H)
        this.node.addComponent(BlockInputEvents)

        // 全屏半透明遮罩：挡住下层聊天点击
        const dim = new Node('dim')
        dim.parent = this.node
        dim.layer = layer
        dim.addComponent(UITransform).setContentSize(this.node.getComponent(UITransform).width, this.node.getComponent(UITransform).height)
        this.paint(dim, g => {
            const nUT = this.node.getComponent(UITransform)
            g.fillColor = new Color(0, 0, 0, 190)
            g.rect(-nUT.width / 2, -nUT.height / 2, nUT.width, nUT.height)
            g.fill()
        }, true)

        // 主面板
        const panel = new Node('panel')
        panel.parent = this.node
        panel.layer = layer
        const pUT = panel.addComponent(UITransform)
        pUT.setContentSize(this.W, this.H)
        this.paint(panel, g => {
            g.fillColor = new Color().fromHEX(C_PANEL)
            g.roundRect(-this.W / 2, -this.H / 2, this.W, this.H, 24)
            g.fill()
        }, true)

        // 标题
        this.mkLabel('交易广场', 44, C_TITLE, panel, 0, this.H / 2 - 60)

        // 返回按钮
        this.mkButton('返回', 130, 64, () => this.close(), C_BTN_SUB, panel, -this.W / 2 + 90, this.H / 2 - 60, 30, true)
        // 上架按钮（我的页签隐藏）
        const pub = this.mkButton('上架出售', 180, 64, () => this.openDialog(), C_TAB_ON, panel, this.W / 2 - 110, this.H / 2 - 60, 30, true)
        pub.name = 'publishBtn'

        // 页签行
        const tabY = this.H / 2 - 150
        const tabW = (this.W - 80) / TABS.length
        for (let i = 0; i < TABS.length; i++) {
            const x = -this.W / 2 + 40 + tabW * i + tabW / 2
            const btn = this.mkButton(TABS[i].name, tabW - 16, 70, () => this.switchTab(i, 0), C_TAB_OFF, panel, x, tabY, 32)
            btn.name = 'tab_' + i
        }

        // 列表滚动区
        const listTop = tabY - 70
        const listH = listTop - (-this.H / 2 + 40)
        const listW = this.W - 60
        const svNode = new Node('scrollView')
        svNode.parent = panel
        svNode.layer = layer
        svNode.addComponent(UITransform).setContentSize(listW, listH)
        svNode.setPosition(0, listTop - listH / 2, 0)
        const sv = svNode.addComponent(ScrollView)
        const view = new Node('view')
        view.parent = svNode
        view.layer = layer
        view.addComponent(UITransform).setContentSize(listW, listH)
        view.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT
        const content = new Node('content')
        content.parent = view
        content.layer = layer
        const cUT = content.addComponent(UITransform)
        cUT.setContentSize(listW, listH)
        cUT.setAnchorPoint(0.5, 1)
        content.setPosition(0, listH / 2, 0)
        const layout = content.addComponent(Layout)
        layout.type = Layout.Type.VERTICAL
        layout.resizeMode = Layout.ResizeMode.CONTAINER
        layout.spacingY = 14
        layout.paddingTop = 16
        layout.paddingBottom = 16
        sv.content = content
        sv.vertical = true
        sv.inertia = true
        sv.brake = 0.75

        // 空提示
        const empty = this.mkLabel('暂无挂单', 32, C_SUB, panel, 0, 0)
        empty.name = 'emptyTip'
        empty.active = false
    }

    // ==================== 页签 & 数据 ====================

    switchTab(tab: number, focusOrderId: number = 0) {
        AudioMgr.inst.playOneShot("sound/other/click")
        this.$tab = tab
        this.$focusOrderId = focusOrderId || 0
        const panel = this.node.getChildByName('panel')
        for (let i = 0; i < TABS.length; i++) {
            const b = panel.getChildByName('tab_' + i)
            const g = b?.getComponentInChildren(Graphics)
            if (g) {
                g.clear()
                g.fillColor = new Color().fromHEX(i == tab ? C_TAB_ON : C_TAB_OFF)
                g.roundRect(-(this.W - 80) / TABS.length / 2 + 8, -35, (this.W - 80) / TABS.length - 16, 70, 12)
                g.fill()
            }
        }
        const pub = panel.getChildByName('publishBtn')
        if (pub) pub.active = tab != 3
        this.loadData()
    }

    private loadData() {
        const config = getConfig()
        const tab = TABS[this.$tab]
        const postData: any = { token: getToken(), userId: config.userData.userId }
        let url = 'tradeList'
        if (this.$tab == 3) {
            url = 'tradeMine'
        } else {
            postData.itemType = tab.itemType
        }
        const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) }
        fetch(config.ServerUrl.url + url, options)
            .then(r => r.json())
            .then(data => {
                if (data.success != '1') {
                    this.renderList([], [])
                    util.message.prompt({ message: data.errorMsg || "加载失败" })
                    return
                }
                if (data.data.priceConfigs) {
                    const m: { [k: string]: { min: number, max: number } } = {}
                    for (const pc of data.data.priceConfigs) {
                        if (pc && pc.itemId != null) m[String(pc.itemId)] = { min: Number(pc.minPrice) || 0, max: Number(pc.maxPrice) || 0 }
                    }
                    this.$priceCfg = m
                }
                // 手续费比例：后端下发为准（GM 可调），同时刷新已打开的上架弹框提示
                if (data.data.feeRate != null) {
                    this.$feeRate = Math.max(0, Math.min(100, Number(data.data.feeRate) || 0))
                    this.updFee()
                }
                if (this.$tab == 3) {
                    this.renderList(data.data.orders || [], data.data.buyLogs || [])
                } else {
                    this.renderList(data.data.orders || [], [])
                }
            })
            .catch(() => {
                this.renderList([], [])
                util.message.prompt({ message: "网络异常" })
            })
    }

    private renderList(orders: any[], buyLogs: any[]) {
        this.$orders = orders
        this.$buyLogs = buyLogs
        const content = this.getContent()
        if (!content) return
        // 回收旧行
        const old = [...content.children]
        for (const n of old) {
            n.off('click')
            n.getChildByName('action')?.off('click')
            n.destroy()
        }
        const empty = this.node.getChildByName('panel')?.getChildByName('emptyTip')
        if (empty) empty.active = orders.length == 0 && buyLogs.length == 0

        let focusNode: Node = null
        if (this.$tab == 3) {
            if (orders.length) this.mkSection(content, "我的挂单")
            for (const o of orders) {
                const row = this.mkOrderRow(o, true)
                content.addChild(row)
                if (+row.name == this.$focusOrderId) focusNode = row
            }
            if (buyLogs.length) this.mkSection(content, "我的购买")
            for (const b of buyLogs) content.addChild(this.mkBuyRow(b))
        } else {
            for (const o of orders) {
                const row = this.mkOrderRow(o, false)
                content.addChild(row)
                if (+row.name == this.$focusOrderId) focusNode = row
            }
        }
        this.scheduleOnce(() => {
            if (focusNode) this.scrollTo(focusNode)
            else this.getContent().parent.parent.getComponent(ScrollView).scrollToTop(0)
        }, 0)
    }

    private getContent(): Node {
        return this.node.getChildByName('panel')?.getChildByName('scrollView')?.getChildByName('view')?.getChildByName('content')
    }

    // ==================== 列表行 ====================

    /** 在售/我的挂单行：名称+星级+卖家+价格+操作按钮 */
    private mkOrderRow(o: any, mine: boolean): Node {
        const snap = this.parseSnap(o.snapshot)
        const row = new Node(String(o.id))
        const layer = this.node.layer
        row.layer = layer
        const listW = this.W - 60
        const h = 128
        const ut = row.addComponent(UITransform)
        ut.setContentSize(listW, h)
        const g = row.addComponent(Graphics)
        g.fillColor = new Color().fromHEX(+o.id == this.$focusOrderId ? C_HL : C_ROW)
        g.roundRect(-listW / 2, -h / 2, listW, h, 14)
        g.fill()

        // 名称 + 星级
        const star = snap.star ? ` ${"★".repeat(Math.min(Number(snap.star), 10))}` : ""
        const titleTxt = `${snap.name || "未知"}${star}`
        this.mkLabel(titleTxt, 30, this.itemColor(snap), row, -listW / 2 + 20 + this.estW(titleTxt, 30) / 2, 34, false, true)
        // 副信息：等级/数量 + 卖家
        let sub = ""
        if (o.itemType == TYPE_MATERIAL) sub += `x${snap.count || 0}  `
        else if (snap.lv) sub += `Lv.${snap.lv}  `
        if (!mine && o.sellerName) sub += `卖家：${o.sellerName}`
        if (mine) sub += `状态：${this.statusText(o.status)}`
        this.mkLabel(sub, 24, C_SUB, row, -listW / 2 + 20 + this.estW(sub, 24) / 2, -14, false, true)
        // 价格
        const priceTxt = `${o.price} 钻`
        this.mkLabel(priceTxt, 30, C_TITLE, row, listW / 2 - 150, -14, false, true)

        // 操作按钮
        let actNode: Node = null
        if (mine) {
            if (o.status == 0) actNode = this.mkButton('取消', 120, 62, () => this.doCancel(o), C_BTN_SUB, row, listW / 2 - 80, 30)
        } else {
            actNode = this.mkButton('购买', 120, 62, () => this.doBuy(o), C_BTN, row, listW / 2 - 80, 30)
        }
        if (actNode) actNode.name = 'action'
        return row
    }

    /** 我的购买记录行：只读 */
    private mkBuyRow(b: any): Node {
        const snap = this.parseSnap(b.snapshot)
        const row = new Node('log_' + b.id)
        row.layer = this.node.layer
        const listW = this.W - 60
        const h = 92
        const ut = row.addComponent(UITransform)
        ut.setContentSize(listW, h)
        const g = row.addComponent(Graphics)
        g.fillColor = new Color().fromHEX("#332F45")
        g.roundRect(-listW / 2, -h / 2, listW, h, 12)
        g.fill()
        const star = snap.star ? ` ${"★".repeat(Math.min(Number(snap.star), 10))}` : ""
        this.mkLabel(`${snap.name || "物品"}${star}  成交价 ${b.price} 钻`, 28, C_SUB, row, 0, 0, true)
        return row
    }

    private mkSection(content: Node, text: string): Node {
        const n = new Node('section_' + text)
        n.layer = this.node.layer
        const listW = this.W - 60
        n.addComponent(UITransform).setContentSize(listW, 50)
        this.mkLabel(text, 28, C_TITLE, n, -listW / 2 + 20 + this.estW(text, 28) / 2, 0, false, true)
        content.addChild(n)
        return n
    }

    private statusText(s: number): string {
        return s == 0 ? "在售" : s == 1 ? "已售出" : s == 2 ? "已取消" : "已过期"
    }

    // ==================== 购买 / 取消 ====================

    private async doBuy(o: any) {
        AudioMgr.inst.playOneShot("sound/other/click")
        const snap = this.parseSnap(o.snapshot)
        const ok = await util.message.confirm({ message: `花费 ${o.price} 钻石购买【${snap.name || "该物品"}】？` })
        if (!ok) return
        const config = getConfig()
        if (config.userData.diamond < Number(o.price)) {
            util.message.prompt({ message: "钻石不足" })
            return
        }
        const postData = { token: getToken(), userId: config.userData.userId, orderId: o.id }
        const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) }
        fetch(config.ServerUrl.url + "tradeBuy", options)
            .then(r => r.json())
            .then(data => {
                if (data.success == '1') {
                    // 后端回传买家 User，以其 diamond 为准同步本地
                    if (data.data && data.data.diamond != null) {
                        config.userData.diamond = Number(data.data.diamond)
                        stockConfig()
                    }
                    util.message.prompt({ message: "购买成功" })
                    this.loadData()
                } else {
                    util.message.prompt({ message: data.errorMsg || "购买失败" })
                }
            })
            .catch(() => util.message.prompt({ message: "网络异常" }))
    }

    private async doCancel(o: any) {
        AudioMgr.inst.playOneShot("sound/other/click")
        const ok = await util.message.confirm({ message: "取消该挂单？物品将退回背包/解除锁定" })
        if (!ok) return
        const config = getConfig()
        const postData = { token: getToken(), userId: config.userData.userId, orderId: o.id }
        const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) }
        fetch(config.ServerUrl.url + "tradeCancel", options)
            .then(r => r.json())
            .then(data => {
                if (data.success == '1') {
                    util.message.prompt({ message: "已取消挂单" })
                    this.loadData()
                } else {
                    util.message.prompt({ message: data.errorMsg || "取消失败" })
                }
            })
            .catch(() => util.message.prompt({ message: "网络异常" }))
    }

    // ==================== 上架弹框 ====================

    private openDialog() {
        AudioMgr.inst.playOneShot("sound/other/click")
        if (this.$tab == 3) return
        const itemType = TABS[this.$tab].itemType
        this.$picks = this.collectOwned(itemType)
        this.$picked = null

        const layer = this.node.layer
        const dialog = new Node('dialog')
        dialog.parent = this.node
        dialog.layer = layer
        dialog.addComponent(UITransform).setContentSize(this.node.getComponent(UITransform).width, this.node.getComponent(UITransform).height)
        dialog.addComponent(BlockInputEvents)
        const dg = dialog.addComponent(Graphics)
        dg.fillColor = new Color(0, 0, 0, 200)
        const rw = this.node.getComponent(UITransform).width, rh = this.node.getComponent(UITransform).height
        dg.rect(-rw / 2, -rh / 2, rw, rh)
        dg.fill()
        this.$dialog = dialog

        const pw = Math.min(this.W * 0.86, 760)
        const ph = Math.min(this.H * 0.82, 1100)
        const p = new Node('pbody')
        p.parent = dialog
        p.layer = layer
        p.addComponent(UITransform).setContentSize(pw, ph)
        const pg = p.addComponent(Graphics)
        pg.fillColor = new Color().fromHEX(C_PANEL)
        pg.roundRect(-pw / 2, -ph / 2, pw, ph, 22)
        pg.fill()

        this.mkLabel(TABS[this.$tab].name + "上架", 40, C_TITLE, p, 0, ph / 2 - 56)
        this.mkButton('关闭', 120, 60, () => this.closeDialog(), C_BTN_SUB, p, pw / 2 - 80, ph / 2 - 56)

        // 选择列表
        const selListH = ph - 56 - 60 - 210
        const sview = new Node('sview')
        sview.parent = p
        sview.layer = layer
        sview.addComponent(UITransform).setContentSize(pw - 50, selListH)
        sview.setPosition(0, ph / 2 - 56 - 30 - selListH / 2, 0)
        sview.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT
        const sv = sview.addComponent(ScrollView)
        sv.vertical = true
        const scontent = new Node('scontent')
        scontent.parent = sview
        scontent.layer = layer
        const scUT = scontent.addComponent(UITransform)
        scUT.setContentSize(pw - 50, selListH)
        scUT.setAnchorPoint(0.5, 1)
        scontent.setPosition(0, selListH / 2, 0)
        const sl = scontent.addComponent(Layout)
        sl.type = Layout.Type.VERTICAL
        sl.resizeMode = Layout.ResizeMode.CONTAINER
        sl.spacingY = 12
        sl.paddingTop = 10
        sv.content = scontent

        if (this.$picks.length == 0) {
            this.mkLabel("没有可上架的物品", 30, C_SUB, p, 0, sview.position.y)
        }
        for (const item of this.$picks) {
            scontent.addChild(this.mkPickRow(item, p))
        }

        // 价格输入行
        const priceY = -ph / 2 + 150
        this.mkLabel("标价(钻石)", 30, C_TEXT, p, -pw / 2 + 90, priceY, false, true)
        this.$priceEdit = this.mkEditBox(p, "100 ~ 99999999", 300, 66, pw / 2 - 200, priceY)
        // 手续费提示：买家照标价付款、卖家到手扣 FEE_RATE%，标价变化时实时刷新预计到手
        this.$feeTip = this.mkLabel(`成交收 ${this.$feeRate}% 手续费`, 22, C_SUB, p, 0, priceY + 62)
        this.$priceEdit.node.on(EditBox.EventType.TEXT_CHANGED, () => this.updFee(), this)
        this.$priceEdit.node.on(EditBox.EventType.EDITING_DID_ENDED, () => this.updFee(), this)
        // 数量输入行（仅材料）
        this.$countRow = new Node('countRow')
        this.$countRow.parent = p
        this.$countRow.layer = layer
        const countY = -ph / 2 + 78
        this.mkLabel("数量", 30, C_TEXT, this.$countRow, -pw / 2 + 70, 0, false, true)
        this.$countEdit = this.mkEditBox(this.$countRow, "材料数量", 300, 66, pw / 2 - 200, 0)
        this.$countRow.setPosition(0, countY, 0)
        this.$countRow.active = itemType == TYPE_MATERIAL

        this.mkButton("确认上架", 220, 72, () => this.doPublish(), C_TAB_ON, p, 0, -ph / 2 + 30)
    }

    /** 手续费到手提示：买家照标价付款、卖家到手扣 $feeRate%（GM 可调），随标价实时刷新预计到手 */
    private updFee() {
        if (!this.$feeTip || !this.$feeTip.isValid) return
        const lab = this.$feeTip.getComponent(Label)
        if (!lab) return
        const rate = this.$feeRate
        const price = Math.floor(Number(this.$priceEdit?.string ?? "0")) || 0
        const net = price - Math.floor(price * rate / 100)
        lab.string = price > 0 ? `成交收 ${rate}% 手续费，预计到手 ${net} 钻` : `成交收 ${rate}% 手续费`
    }

    private mkPickRow(item: PickItem, parent: Node): Node {
        const row = new Node('pick_' + item.itemUuid)
        row.layer = this.node.layer
        const pw = this.$dialog.getChildByName('pbody').getComponent(UITransform).width - 50
        const h = 82
        row.addComponent(UITransform).setContentSize(pw, h)
        const g = row.addComponent(Graphics)
        g.fillColor = new Color().fromHEX(C_ROW)
        g.roundRect(-pw / 2, -h / 2, pw, h, 12)
        g.fill()
        row.name = 'pickrow_' + item.itemUuid
        this.mkLabel(item.name + "   " + item.desc, 28, C_TEXT, row, 0, 0, true)
        // 点击选中：整行加 Button，回调里复位其它行底色
        const btn = row.addComponent(Button)
        btn.transition = Button.Transition.NONE
        row.on('click', () => this.pickItem(item, row, g, pw, h))
        return row
    }

    private pickItem(item: PickItem, row: Node, g: Graphics, pw: number, h: number) {
        AudioMgr.inst.playOneShot("sound/other/click")
        this.$picked = item
        // 材料：选中后把价格框占位提示改为该材料的限价区间（所见即所校验）
        if (item.itemType == TYPE_MATERIAL && this.$priceEdit) {
            const r = this.matRange(item.itemUuid)
            this.$priceEdit.placeholder = `区间 ${r.min}~${r.max}`
        }
        // 复位同弹框其它行底色
        const scontent = this.$dialog.getChildByName('pbody').getChildByName('sview').getChildByName('scontent')
        for (const c of scontent.children) {
            if (c.name.indexOf('pickrow_') !== 0) continue
            const cg = c.getComponent(Graphics)
            cg.clear()
            cg.fillColor = new Color().fromHEX(c === row ? C_TAB_ON : C_ROW)
            cg.roundRect(-pw / 2, -h / 2, pw, h, 12)
            cg.fill()
        }
    }

    /** 材料单价区间：命中 GM 配置用配置值，否则回退默认[PRICE_MIN, MATERIAL_PRICE_MAX] */
    private matRange(itemUuid: string): { min: number, max: number } {
        const c = this.$priceCfg[String(itemUuid)]
        if (c && c.max > 0) return { min: c.min > 0 ? c.min : PRICE_MIN, max: c.max }
        return { min: PRICE_MIN, max: MATERIAL_PRICE_MAX }
    }

    private doPublish() {
        const config = getConfig()
        if (!this.$picked) {
            util.message.prompt({ message: "请选择要上架的物品" })
            return
        }
        const price = Math.floor(Number(this.$priceEdit?.string ?? "0"))
        if (!price || price < PRICE_MIN || price > PRICE_MAX) {
            util.message.prompt({ message: `价格需为 ${PRICE_MIN}~${PRICE_MAX} 的整数钻石` })
            return
        }
        if (this.$picked.itemType == TYPE_MATERIAL) {
            const r = this.matRange(this.$picked.itemUuid)
            if (price < r.min || price > r.max) {
                util.message.prompt({ message: `该材料单价需在 ${r.min}~${r.max} 钻石` })
                return
            }
        }
        const postData: any = {
            token: getToken(),
            userId: config.userData.userId,
            itemType: this.$picked.itemType,
            itemUuid: this.$picked.itemUuid,
            price: price,
            // 挂单时卖家战力快照，交易列表/聊天广告展示用
            sellerPower: this.myPower(),
        }
        if (this.$picked.itemType == TYPE_MATERIAL) {
            const count = Math.floor(Number(this.$countEdit?.string ?? "0"))
            if (!count || count <= 0 || count > (this.$picked.maxCount || 0)) {
                util.message.prompt({ message: `数量需在 1~${this.$picked.maxCount || 0}` })
                return
            }
            postData.count = count
        }
        const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) }
        fetch(config.ServerUrl.url + "tradePublish", options)
            .then(r => r.json())
            .then(data => {
                if (data.success == '1') {
                    this.syncLocalAfterPublish(postData)
                    util.message.prompt({ message: "挂单成功" })
                    this.closeDialog()
                    this.switchTab(this.$tab, 0)
                } else {
                    util.message.prompt({ message: data.errorMsg || "挂单失败" })
                }
            })
            .catch(() => util.message.prompt({ message: "网络异常" }))
    }

    /** 上架成功后本地扣减，避免列表还显示已托管物品（下次登录/刷新以服务端为准） */
    private syncLocalAfterPublish(post: any) {
        const config = getConfig()
        if (post.itemType == TYPE_MATERIAL) {
            const bag = config.userData.backpack
            for (let i = 0; i < bag.length; i++) {
                if (bag[i].id == post.itemUuid) {
                    bag[i].number -= post.count
                    if (bag[i].number <= 0) { bag.splice(i, 1) }
                    break
                }
            }
        } else if (post.itemType == TYPE_EQUIP) {
            config.userData.equipments = config.userData.equipments.filter(e => String(e.uuid) != String(post.itemUuid))
        } else if (post.itemType == TYPE_HERO) {
            config.userData.characters = config.userData.characters.filter(c => String(c.id) != String(post.itemUuid))
        }
        stockConfig()
    }

    private closeDialog() {
        if (this.$dialog) {
            this.$dialog.destroy()
            this.$dialog = null
        }
        this.$picked = null
    }

    /** 按类型从本地数据收集可上架物品 */
    private collectOwned(itemType: number): PickItem[] {
        const config = getConfig()
        const list: PickItem[] = []
        if (itemType == TYPE_EQUIP) {
            for (const e of config.userData.equipments || []) {
                if (e.goIntoNum != 0) continue          // 已穿戴
                if (e.isSuo == 1) continue              // 已锁定
                list.push({ itemType, itemUuid: String(e.uuid), name: e.name || ("装备" + e.id), desc: `Lv.${e.lv || 1} ${"★".repeat(Math.min(e.star || 0, 10))}` })
            }
        } else if (itemType == TYPE_HERO) {
            for (const c of config.userData.characters || []) {
                if (c.goIntoNum != 0) continue          // 已上阵
                list.push({ itemType, itemUuid: String(c.id), name: c.name || ("英雄" + c.id), desc: `Lv.${c.lv || 1} ${"★".repeat(Math.min(c.star || 0, 10))}` })
            }
        } else {
            for (const b of config.userData.backpack || []) {
                if (b.number <= 0) continue
                const meta = (ItemEnum as any)[b.id]
                list.push({ itemType, itemUuid: String(b.id), name: meta?.name || ("材料" + b.id), desc: `持有 ${b.number}`, maxCount: b.number })
            }
        }
        return list
    }

    // ==================== 通用控件工厂 ====================

    private mkLabel(text: string, fontSize: number, colorHex: string, parent: Node, x: number, y: number, center = true, left = false): Node {
        const n = new Node('label')
        n.parent = parent
        n.layer = this.node.layer
        const ut = n.addComponent(UITransform)
        const w = Math.min(this.estW(text, fontSize) + 8, parent.getComponent(UITransform)?.width || this.W)
        ut.setContentSize(w, fontSize + 12)
        const l = n.addComponent(Label)
        l.fontSize = fontSize
        l.lineHeight = fontSize + 6
        l.color = new Color().fromHEX(colorHex)
        l.string = text
        l.overflow = Label.Overflow.NONE
        l.horizontalAlign = center && !left ? Label.HorizontalAlign.CENTER : Label.HorizontalAlign.LEFT
        n.setPosition(x, y, 0)
        return n
    }

    private mkButton(text: string, w: number, h: number, onClick: () => void, colorHex: string, parent: Node, x: number, y: number, fontSize: number = 30, keepDraw: boolean = false): Node {
        const n = new Node('btn_' + text)
        n.parent = parent
        n.layer = this.node.layer
        const ut = n.addComponent(UITransform)
        ut.setContentSize(w, h)
        n.setPosition(x, y, 0)
        this.paint(n, g => {
            g.fillColor = new Color().fromHEX(colorHex)
            g.roundRect(-w / 2, -h / 2, w, h, 12)
            g.fill()
        }, keepDraw)
        const label = new Node('lb')
        label.parent = n
        label.layer = n.layer
        const lut = label.addComponent(UITransform)
        lut.setContentSize(w, h)
        const l = label.addComponent(Label)
        l.fontSize = fontSize
        l.lineHeight = fontSize + 4
        l.color = new Color().fromHEX(C_TEXT)
        l.string = text
        l.horizontalAlign = Label.HorizontalAlign.CENTER
        l.verticalAlign = Label.VerticalAlign.CENTER
        const btn = n.addComponent(Button)
        btn.transition = Button.Transition.SCALE
        btn.zoomScale = 0.92
        n.on('click', () => { AudioMgr.inst.playOneShot("sound/other/click"); onClick() })
        return n
    }

    private mkEditBox(parent: Node, placeholder: string, w: number, h: number, x: number, y: number): EditBox {
        const n = new Node('edit')
        n.parent = parent
        n.layer = this.node.layer
        const ut = n.addComponent(UITransform)
        ut.setContentSize(w, h)
        ut.setAnchorPoint(0.5, 0.5)
        n.setPosition(x, y, 0)
        // 边框画在子节点上：EditBox onEnable 时引擎会往自身节点补一个 Sprite，与 Graphics 同节点就是「一个节点两个可渲染组件」，Web 只告警、移动端闪退
        const bg = new Node('bg')
        bg.parent = n
        bg.layer = n.layer
        const but = bg.addComponent(UITransform)
        but.setContentSize(w, h)
        but.setAnchorPoint(0.5, 0.5)
        const g = bg.addComponent(Graphics)
        g.lineWidth = 2
        g.strokeColor = new Color().fromHEX(C_SUB)
        g.roundRect(-w / 2, -h / 2, w, h, 10)
        g.stroke()

        // 先置非激活再挂 EditBox，避免 addComponent 立即触发 _init 自动建占位/文本 Label（否则 eb.placeholder 赋值会显示成 [object Object]）
        n.active = false
        const eb = n.addComponent(EditBox)
        // 先不碰 inputMode/maxLength：其 setter 会调 _updateTextLabel/_updatePlaceholderLabel，若此时 textLabel/placeholderLabel 未挂，引擎会自动建默认文字为 "label" 的孤儿节点。先挂好自建 Label 再设。

        const tl = new Node('TEXT')
        tl.parent = n
        tl.layer = n.layer
        tl.addComponent(UITransform).setContentSize(w - 20, h)
        const tlab = tl.addComponent(Label)
        tlab.fontSize = 28
        tlab.lineHeight = 32
        tlab.color = new Color().fromHEX(C_TEXT)
        tlab.horizontalAlign = Label.HorizontalAlign.LEFT
        tlab.verticalAlign = Label.VerticalAlign.CENTER
        tlab.string = ""

        const ph = new Node('PH')
        ph.parent = n
        ph.layer = n.layer
        ph.addComponent(UITransform).setContentSize(w - 20, h)
        const phlab = ph.addComponent(Label)
        phlab.fontSize = 26
        phlab.lineHeight = 30
        phlab.color = new Color().fromHEX(C_SUB)
        phlab.horizontalAlign = Label.HorizontalAlign.LEFT
        phlab.verticalAlign = Label.VerticalAlign.CENTER
        phlab.string = placeholder

        eb.textLabel = tlab
        // 用 placeholderLabel 挂自建占位 Label（placeholder 是字符串属性，直接赋 Label 会变成 [object Object]）
        eb.placeholderLabel = phlab
        // Label 挂好之后再设 inputMode/maxLength，避免引擎自动建孤儿 "label" 节点
        eb.inputMode = EditBox.InputMode.NUMERIC
        eb.maxLength = 9
        n.active = true
        return eb
    }

    private scrollTo(target: Node) {
        const sv = this.getContent()?.parent?.parent?.getComponent(ScrollView)
        if (!sv) return
        // 手动把 content 顶对齐到目标行上方一点
        const content = sv.content
        const view = content.parent
        const viewH = view.getComponent(UITransform).height
        const cH = content.getComponent(UITransform).height
        const top = target.position.y // content 顶为 0，向下为负
        let offset = -top - 20
        offset = Math.max(0, Math.min(offset, cH - viewH))
        sv.scrollToOffset(0, offset, 0.2)
    }

    private parseSnap(s: string): any {
        if (!s) return {}
        try { return JSON.parse(s) } catch { return {} }
    }

    /** 交易物品名染色：材料看 quality、装备/英雄看 star，绿/紫/#E2A451/紫红 四档（>=5 紫红、>=4 橙、>=3 紫、其余绿） */
    private itemColor(snap: any): string {
        const v = snap.quality != null ? Number(snap.quality) : Number(snap.star || 0)
        if (v >= 5) return "#E23AC7"
        if (v >= 4) return "#E2A451"
        if (v >= 3) return "#BB77FF"
        return "#3AA63A"
    }

    /** 粗略估算文本像素宽度：CJK 全角按 1 字宽，其余 0.55 */
    private estW(str: string, fontSize: number): number {
        if (!str) return 0
        let w = 0
        for (const ch of String(str)) w += (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.55) * fontSize
        return w
    }

    /** 与 ChatCrtl.myPower 同口径，勿单独"修正"，否则与主界面战力对不上 */
    private myPower(): number {
        const config = getConfig()
        const create = (config.userData.characters || []).filter(x => x.goIntoNum != 0)
        let power = 0
        for (let i = 0; i < create.length; i++) {
            let zhanli = create[i].attack * 25 + create[i].defence ? create[i].defence * 25 : 0 + create[i].maxHp + 300 * create[i].speed
            power += parseInt(zhanli.toString())
        }
        return power
    }

    close() {
        AudioMgr.inst.playOneShot("sound/other/click")
        this.closeDialog()
        this.node.active = false
    }

    onDestroy() {
        this.$dialog = null
        // 节点销毁后重画指令里引的 Graphics 全部失效，清空避免残留引用
        this.$redraws = []
    }
}

// 物品名映射见 collectOwned：读 ItemEnum[b.id]?.name，取不到时回退"材料+id"
