import { BlockInputEvents, Button, Color, find, Graphics, instantiate, Label, Layout, Mask, Node, Prefab, ScrollView, UITransform } from 'cc';
import { chatCache, getConfig } from '../../../../common/config/config';
import { ItemEnum } from '../../../../game/fight/item/ItemEnum';
import { util } from '../../../../util/util';
import { AudioMgr } from '../../../../util/resource/AudioMgr';
import { MsgContentType, ChatMsg, ChannelType } from '../../../../common/config/ChatMsg';
import { EquipmentStateCreate } from '../../../../game/fight/equipment/EquipmentState';
import { CharacterStateCreate } from '../../../../game/fight/character/CharacterState';
import { EqHeroCharacterDetail } from '../../../Equipment/Canvas/EqHeroCharacterDetail';
import { HeroCharacterDetail } from '../../../Hero/Canvas/HeroCharacterDetail';

/** 晒物快照：随消息 extData 一起存进 Redis，历史消息展示的是当时快照（快照语义） */
export type ShowoffSnapshot = {
    // 1装备 / 2卡牌
    kind: number
    name: string
    star: number
    lv: number
    profession?: string
    // 装备/卡牌配置 id，取图用
    itemId?: string
    // 洗练（仅装备）
    refine?: { xilian: number, quality: number, value: number | string }[]
    // 宝石（仅装备）
    gems?: { itemId: string }[]
    // 装备完整渲染快照：聊天里点击查看时用 CharacterDetail2 预制体还原详情（老快照无此字段→回退代码面板）
    eq?: Partial<EquipmentStateCreate>
    // 卡牌完整渲染快照：聊天里点击查看时用 CharacterDetail4 预制体还原详情（老快照无此字段→回退代码面板）
    hero?: Partial<CharacterStateCreate>
    // 卡牌四维 + 战力
    power?: number
    atk?: number
    def?: number
    spd?: number
    hp?: number
}

// 配色（沿用交易面板那套深底金字）
const C_PANEL = "#2E2A3F"
const C_TITLE = "#FFD778"
const C_TEXT = "#FFFFFF"
const C_SUB = "#B9B3C8"
const C_BTN_SUB = "#5B5470"
const C_EQUIP = "#E67E22" // 装备橙描边
const C_HERO = "#5DADE2"  // 卡牌蓝描边

// 洗练属性名 / 品质色，与 eqSelectCardCtrl、EqHeroCharacterDetailPorperty 同口径
const SKILL_DICT: Record<number, string> = { 0: "突击", 1: "灵能", 2: "防护", 3: "御灵", 4: "暴击", 5: "暴抗", 6: "闪避", 7: "命中", 8: "速度", 9: "生命" };
const QUALITY_COLOR: Record<number, string> = { 0: "#88ff88", 1: "#bb77ff", 2: "#ffdd77" };

// 同一玩家同类晒物 5 分钟本地冷却（服务端 saveChatMsg 对 contentType>=6 也做了冷却，双重防刷屏）
const SHOWOFF_CD_MS = 300000
const lastSendTs: Record<number, number> = {}

/**
 * 晒装备 / 晒卡牌：入口在聊天快捷面板（ChatCrtl）的装备/卡牌分类，
 * 点击直接调 sendEquip/sendHero 把快照发到世界频道；聊天里点击晒物消息用 open() 弹详情。全代码搭，不编辑场景。
 */
export class Showoff {

    /** 装备快照 → 世界频道 SHOW_EQUIP */
    static sendEquip(eq: EquipmentStateCreate) {
        const snap: ShowoffSnapshot = {
            kind: 1,
            name: eq.name || ("装备" + eq.id),
            star: Math.floor(eq.star || 0),
            lv: eq.lv || 1,
            profession: (eq.profession || "") + "",
            itemId: eq.id,
            refine: (eq.xilianList || []).map(x => ({ xilian: x.xilian, quality: x.quality, value: x.value })),
            gems: (eq.gemList || []).map(g => ({ itemId: g.itemId })),
        }
        // 附带完整渲染快照：goIntoNum 归 0 只读（隐藏出售），不带 uuid（避免拿别人 uuid 去查自号技能/不当修改）
        snap.eq = {
            id: eq.id, name: eq.name, star: eq.star, lv: eq.lv,
            profession: eq.profession, introduce: eq.introduce, flyup: eq.flyup,
            eqType: eq.eqType, camp: eq.camp, img: eq.img,
            wlAtk: eq.wlAtk, hyAtk: eq.hyAtk, dsAtk: eq.dsAtk, fdAtk: eq.fdAtk,
            wlDef: eq.wlDef, hyDef: eq.hyDef, dsDef: eq.dsDef, fdDef: eq.fdDef, zlDef: eq.zlDef,
            xilianList: eq.xilianList || [], gemList: eq.gemList || [],
            goIntoNum: 0, isSuo: eq.isSuo || 0,
        }
        const summary = `<color=${Showoff.showNameColor(snap.star)}>${Showoff.baseName(snap.name)}</color>`
        Showoff.post(MsgContentType.SHOW_EQUIP, summary, snap)
    }

    /** 卡牌快照 → 世界频道 SHOW_HERO */
    static sendHero(c: CharacterStateCreate) {
        const snap: ShowoffSnapshot = {
            kind: 2,
            name: c.name || ("英雄" + c.id),
            star: Math.floor(c.star || 0),
            lv: c.lv || 1,
            profession: (c.profession || "") + "",
            itemId: c.id,
            power: Showoff.heroPower(c),
            atk: c.attack, def: c.defence, spd: c.speed, hp: c.maxHp,
        }
        // 附带完整渲染快照：goIntoNum 归 0、不带 uuid（只读查看，避免对别人卡牌做上阵/锁定/升级等写操作）
        snap.hero = {
            id: c.id, name: c.name, star: c.star, lv: c.lv,
            profession: c.profession, camp: c.camp,
            attack: c.attack, defence: c.defence, speed: c.speed, maxHp: c.maxHp,
            flyup: c.flyup, isSuo: c.isSuo || 0, goIntoNum: 0,
        }
        const summary = `<color=${Showoff.showNameColor(snap.star)}>${snap.name}</color>`
        Showoff.post(MsgContentType.SHOW_HERO, summary, snap)
    }

    /** 冷却判定 + 组装 ChatMsg 走 chatMsgSave（与 ChatCrtl.sendMsg 同管道），本地回显 */
    private static post(contentType: MsgContentType, content: string, snap: ShowoffSnapshot) {
        const last = lastSendTs[contentType] || 0
        if (Date.now() - last < SHOWOFF_CD_MS) {
            util.message.prompt({ message: "发送太快，请5分钟后再晒" })
            return
        }
        AudioMgr.inst.playOneShot("sound/other/click")
        const config = getConfig()
        const chatMsg: ChatMsg = {
            channelType: ChannelType.WORLD,
            content,
            contentType,
            senderId: config.userData.userId,
            senderName: config.userData.nickname,
            targetId: 0,
            msgId: Date.now(),
            itemId: 0,
            sendTime: new Date().toLocaleString(),
            senderPower: Showoff.myPower(),
            senderImg: config.userData.gameImg || "",
            extData: JSON.stringify(snap),
        }
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(chatMsg),
        }
        fetch(config.ServerUrl.url + "chatMsgSave", options)
            .then(r => r.json())
            .then(data => {
                if (data.success != '1') {
                    util.message.prompt({ message: data.errorMsg || "分享失败" })
                    return
                }
                lastSendTs[contentType] = Date.now()
                chatCache.saveChatItem2(chatMsg)
                util.message.prompt({ message: "已分享到世界频道" })
            })
            .catch(() => util.message.prompt({ message: "网络异常，分享失败" }))
    }

    /** 星级串：整星用★，半星补·（前端 star 可能带 0.5） */
    private static starText(star: number): string {
        const full = Math.floor(star)
        let s = ""
        for (let i = 0; i < full; i++) s += "★"
        return s || "—"
    }

    /** 晒物名字染色（装备/卡牌同口径）：与交易物品统一四档——<3星绿、>=3星紫、>=4星 #E2A451、>=5星紫红（star 已取整，边界落在整数上不会错档） */
    private static showNameColor(star: number): string {
        if (star >= 5) return "#E23AC7"
        if (star >= 4) return "#E2A451"
        if (star >= 3) return "#BB77FF"
        return "#3AA63A"
    }

    /** 装备基础名：name 为“属性.属性.基础名”点号格式，取最后一段作展示名 */
    private static baseName(name: string): string {
        if (!name) return ""
        return name.split(".").pop() || name
    }

    // ==================== 详情弹窗（聊天点击入口） ====================

    static open(snap: ShowoffSnapshot, senderName?: string, senderPower?: number, parent: Node = null) {
        if (!snap) return
        // 装备详情优先用 CharacterDetail2 预制体还原（与背包/装备消息同款外观）；
        // 老快照没带 eq 渲染数据的回退到下面的代码面板
        if (snap.kind == 1 && snap.eq) {
            Showoff.openEquipByPrefab(snap, parent)
            return
        }
        // 卡牌详情优先用 CharacterDetail4 预制体还原（只读）；老快照没带 hero 数据的回退代码面板
        if (snap.kind == 2 && snap.hero) {
            Showoff.openHeroByPrefab(snap, parent)
            return
        }
        const canvas = parent || find('Canvas')
        if (!canvas) return
        const exist = canvas.getChildByName('ShowoffPopup')
        if (exist) exist.destroy()
        const node = new Node('ShowoffPopup')
        node.parent = canvas
        node.layer = canvas.layer
        const cUT = node.addComponent(UITransform)
        const cw = canvas.getComponent(UITransform)?.width || 1080
        const ch = canvas.getComponent(UITransform)?.height || 1920
        cUT.setContentSize(cw, ch)
        node.addComponent(BlockInputEvents)
        const dim = node.addComponent(Graphics)
        dim.fillColor = new Color(0, 0, 0, 200)
        dim.rect(-cw / 2, -ch / 2, cw, ch)
        dim.fill()

        const pw = Math.min(cw * 0.82, 720)
        const ph = Math.min(ch * 0.6, 900)
        const panel = new Node('panel')
        panel.parent = node
        panel.layer = node.layer
        panel.addComponent(UITransform).setContentSize(pw, ph)
        const pg = panel.addComponent(Graphics)
        pg.fillColor = new Color().fromHEX(C_PANEL)
        pg.lineWidth = 3
        pg.strokeColor = new Color().fromHEX(snap.kind == 2 ? C_HERO : C_EQUIP)
        pg.roundRect(-pw / 2, -ph / 2, pw, ph, 22)
        pg.fill()
        pg.stroke()

        const layer = node.layer
        Showoff.label(snap.kind == 1 ? "装备详情" : "卡牌详情", 40, C_TITLE, panel, 0, ph / 2 - 56, layer)
        Showoff.button('返回', 120, 58, () => node.destroy(), C_BTN_SUB, panel, -pw / 2 + 80, ph / 2 - 56, layer)
        Showoff.button('分享', 120, 58, () => Showoff.reShare(snap), "#C9A227", panel, pw / 2 - 80, ph / 2 - 56, layer)

        // 名称 + 星级 + 等级
        Showoff.label(`${snap.name}`, 34, snap.kind == 1 ? C_EQUIP : C_HERO, panel, 0, ph / 2 - 120, layer)
        let line2 = `${Showoff.starText(snap.star)}  Lv.${snap.lv}`
        if (snap.profession) line2 = `${snap.profession}  ` + line2
        Showoff.label(line2, 26, C_TEXT, panel, 0, ph / 2 - 162, layer)

        // 滚动内容区
        const bodyTop = ph / 2 - 195
        const bodyH = bodyTop - (-ph / 2 + 90)
        const view = new Node('view')
        view.parent = panel
        view.layer = layer
        view.addComponent(UITransform).setContentSize(pw - 40, bodyH)
        view.setPosition(0, bodyTop - bodyH / 2, 0)
        view.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT
        const sv = view.addComponent(ScrollView)
        sv.vertical = true
        const content = new Node('content')
        content.parent = view
        content.layer = layer
        const ctUT = content.addComponent(UITransform)
        ctUT.setContentSize(pw - 40, bodyH)
        ctUT.setAnchorPoint(0.5, 1)
        content.setPosition(0, bodyH / 2, 0)
        const layout = content.addComponent(Layout)
        layout.type = Layout.Type.VERTICAL
        layout.resizeMode = Layout.ResizeMode.CONTAINER
        layout.spacingY = 8
        layout.paddingTop = 10
        layout.paddingBottom = 10
        sv.content = content

        if (snap.kind == 1) {
            if (snap.refine && snap.refine.length) {
                Showoff.label("洗练属性", 26, C_TITLE, content, 0, 0, layer, true)
                for (const r of snap.refine) {
                    const attrName = SKILL_DICT[r.xilian] || ("属性" + r.xilian)
                    const qColor = QUALITY_COLOR[r.quality] || C_TEXT
                    let valStr = (r.xilian >= 4 && r.xilian <= 7) ? Number(r.value).toFixed(1) + '%' : String(r.value)
                    Showoff.rich(`${attrName} +${valStr}`, qColor, content, layer)
                }
            } else {
                Showoff.rich("无洗练属性", C_SUB, content, layer)
            }
            Showoff.label("镶嵌宝石", 26, C_TITLE, content, 0, 0, layer, true)
            if (snap.gems && snap.gems.length) {
                const names = snap.gems.map(g => (ItemEnum as any)[g.itemId]?.name || ("宝石" + g.itemId))
                Showoff.rich(names.join("、"), C_TEXT, content, layer)
            } else {
                Showoff.rich("无", C_SUB, content, layer)
            }
        } else {
            Showoff.rich(`战力：<color=#FFD777>${snap.power || 0}</color>`, C_TEXT, content, layer)
            Showoff.rich(`攻击：${snap.atk || 0}    防御：${snap.def || 0}`, C_TEXT, content, layer)
            Showoff.rich(`速度：${snap.spd || 0}    生命：${snap.hp || 0}`, C_TEXT, content, layer)
        }
        if (senderName) {
            Showoff.label("分享者：" + senderName + (senderPower ? `  战力 ${senderPower}` : ""), 24, C_SUB, content, 0, 0, layer, true)
        }
    }

    /** 聊天里点晒装备：实例化 CharacterDetail2，用快照还原装备详情（预制体自带返回按钮，goBack 会销毁自身） */
    private static async openEquipByPrefab(snap: ShowoffSnapshot, parent?: Node) {
        const canvas = parent || find('Canvas')
        if (!canvas) return
        const create = { ...(snap.eq || {}) } as EquipmentStateCreate
        // 快照属性可能缺省，补齐数组与数值避免渲染器读 undefined
        create.xilianList = create.xilianList || []
        create.gemList = create.gemList || []
        create.star = create.star || 0
        const detail = await util.bundle.load("prefab/CharacterDetail2", Prefab)
        if (!detail) return
        const node = instantiate(detail)
        canvas.addChild(node)   // 追加为最后一个子节点=渲染在最上层
        node.active = true
        await node.getComponent(EqHeroCharacterDetail)?.setCharacter(create, async () => { })
    }

    /** 聊天里点晒卡牌：实例化 CharacterDetail4，只读还原卡牌详情 */
    private static async openHeroByPrefab(snap: ShowoffSnapshot, parent?: Node) {
        const canvas = parent || find('Canvas')
        if (!canvas) return
        const create = { ...(snap.hero || {}) } as CharacterStateCreate
        // 快照可能缺省，补齐数值避免渲染器读 undefined
        create.star = create.star || 0
        create.attack = create.attack || 0
        create.defence = create.defence || 0
        create.speed = create.speed || 0
        create.maxHp = create.maxHp || 0
        const detail = await util.bundle.load("prefab/CharacterDetail4", Prefab)
        if (!detail) return
        const node = instantiate(detail)
        canvas.addChild(node)   // 追加为最后一个子节点=渲染在最上层
        node.active = true
        const comp = node.getComponent(HeroCharacterDetail)
        // 预制体返回按钮绑的是 goBack2（依赖父级 TiemCtrl/Floor），在聊天里会崩 → 重定向为销毁自身
        if (comp) {
            ;(comp as any).goBack = () => { AudioMgr.inst.playOneShot("sound/other/click"); node.destroy() }
            ;(comp as any).goBack2 = () => { AudioMgr.inst.playOneShot("sound/other/click"); node.destroy() }
            // 只读预览：不展对方装备，屏蔽写操作
            await comp.setCharacter(create, { readOnly: true, equipments: [] })
        }
    }

    /** 详情里"分享"：把自己这条快照按同类型再晒一次（会走冷却） */
    private static reShare(snap: ShowoffSnapshot) {
        if (snap.kind == 1) {
            const summary = `<color=${Showoff.showNameColor(snap.star)}>${Showoff.baseName(snap.name)}</color>`
            Showoff.post(MsgContentType.SHOW_EQUIP, summary, snap)
        } else {
            const summary = `<color=${Showoff.showNameColor(snap.star)}>${snap.name}</color>`
            Showoff.post(MsgContentType.SHOW_HERO, summary, snap)
        }
    }

    // ==================== 轻量控件工厂（无 Component 依赖） ====================

    private static label(text: string, fontSize: number, colorHex: string, parent: Node, x: number, y: number, layer: number, left = false): Node {
        const n = new Node('label')
        n.parent = parent
        n.layer = layer
        const ut = n.addComponent(UITransform)
        ut.setContentSize(Math.min(Showoff.estW(text, fontSize) + 10, parent.getComponent(UITransform)?.width || 600), fontSize + 12)
        const l = n.addComponent(Label)
        l.fontSize = fontSize
        l.lineHeight = fontSize + 6
        l.color = new Color().fromHEX(colorHex)
        l.string = text
        l.overflow = Label.Overflow.NONE
        l.horizontalAlign = left ? Label.HorizontalAlign.LEFT : Label.HorizontalAlign.CENTER
        n.setPosition(x, y, 0)
        return n
    }

    private static rich(text: string, colorHex: string, parent: Node, layer: number): Node {
        const n = new Node('rich')
        n.parent = parent
        n.layer = layer
        const ut = n.addComponent(UITransform)
        ut.setContentSize(parent.getComponent(UITransform)?.width || 600, 34)
        const l = n.addComponent(Label)
        l.fontSize = 24
        l.lineHeight = 30
        // 富文本用简单色标注：Label 不支持 <color>，这里退化为纯文本+着色，取首个色值或用传入色
        const m = /<color=(#[0-9A-Fa-f]+)>(.*?)<\/color>/.exec(text)
        l.color = new Color().fromHEX(m ? m[1] : colorHex)
        l.string = text.replace(/<\/?color[^>]*>/g, '').replace(/<\/?size[^>]*>/g, '')
        l.horizontalAlign = Label.HorizontalAlign.LEFT
        return n
    }

    private static button(text: string, w: number, h: number, onClick: () => void, colorHex: string, parent: Node, x: number, y: number, layer: number): Node {
        const n = new Node('btn_' + text)
        n.parent = parent
        n.layer = layer
        const ut = n.addComponent(UITransform)
        ut.setContentSize(w, h)
        n.setPosition(x, y, 0)
        const g = n.addComponent(Graphics)
        g.fillColor = new Color().fromHEX(colorHex)
        g.roundRect(-w / 2, -h / 2, w, h, 12)
        g.fill()
        const label = new Node('lb')
        label.parent = n
        label.layer = layer
        label.addComponent(UITransform).setContentSize(w, h)
        const l = label.addComponent(Label)
        l.fontSize = 26
        l.lineHeight = 30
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

    /** 粗略估算文本像素宽度：CJK 全角按 1 字宽，其余 0.55 */
    private static estW(str: string, fontSize: number): number {
        if (!str) return 0
        let w = 0
        for (const ch of String(str)) w += (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.55) * fontSize
        return w
    }

    /** 卡牌战力：与 ChatCrtl/TradeCtrl myPower 同口径（单卡） */
    private static heroPower(c: CharacterStateCreate): number {
        const zhanli = (c.attack || 0) * 25 + (c.defence ? c.defence * 25 : 0) + (c.maxHp || 0) + 300 * (c.speed || 0)
        return parseInt(zhanli.toString())
    }

    /** 全队战力：与 TradeCtrl.myPower 同口径，勿单独"修正" */
    private static myPower(): number {
        const config = getConfig()
        const create = (config.userData.characters || []).filter((x: any) => x.goIntoNum != 0)
        let power = 0
        for (let i = 0; i < create.length; i++) {
            let zhanli = create[i].attack * 25 + create[i].defence ? create[i].defence * 25 : 0 + create[i].maxHp + 300 * create[i].speed
            power += parseInt(zhanli.toString())
        }
        return power
    }
}
