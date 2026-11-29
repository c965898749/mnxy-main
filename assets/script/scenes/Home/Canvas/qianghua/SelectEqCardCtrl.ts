import { _decorator, Button, Color, Component, instantiate, Label, Node, Prefab, RichText, Sprite, SpriteFrame } from 'cc';
import { getConfig } from 'db://assets/script/common/config/config';
import { EquipmentState, EquipmentStateCreate, xilianInfo } from 'db://assets/script/game/fight/equipment/EquipmentState';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { menuView } from 'db://assets/script/common/common/menuView';
const { ccclass, property } = _decorator;

@ccclass('SelectEqCardCtrl')
export class SelectEqCardCtrl extends Component {
    @property({ type: Node, tooltip: "任务列表" }) ContentNode: Node = null;
    initialized = false;
    $qianghuaCtrl: Node
    $state: EquipmentState;

    // 四个下拉选项（首项“全部”复位）：menuView1 星级 / menuView2 类型 / menuView3 职业 / menuView4 属性
    private static readonly STAR_OPTIONS = ['全部', '5星', '4.5星', '4星', '3.5星', '3星', '2.5星', '2星', '1.5星', '1星'];
    private static readonly TYPE_OPTIONS = ['全部', '兵刃', '防具', '宝具', '法器'];
    private static readonly PROFESSION_OPTIONS = ['全部', '仙灵', '神将', '武圣'];
    private static readonly ATTR_OPTIONS = ['全部', '锋利', '坚韧', '火焰', '火抗', '毒素', '毒抗', '飞弹', '弹抗', '治愈'];
    // 属性名 → 装备字段（该字段值 > 0 即视为拥有此属性）
    private static readonly ATTR_FIELD: Record<string, keyof EquipmentStateCreate> = {
        '锋利': 'wlAtk', '坚韧': 'wlDef', '火焰': 'hyAtk', '火抗': 'hyDef',
        '毒素': 'dsAtk', '毒抗': 'dsDef', '飞弹': 'fdAtk', '弹抗': 'fdDef', '治愈': 'zlDef',
    };

    // 各维度当前筛选值（null 表示“全部”）
    private $star: number = null
    private $type: number = null
    private $profession: string = null
    private $attr: string = null

    // 外部传入的原始列表与点击回调（过滤基于原始列表，点击仍用原回调）
    private $sourceList: EquipmentStateCreate[] = []
    private $clickFun: (characters: EquipmentStateCreate, node: Node) => any = null

    // 下拉接线状态
    private $bound: boolean = false
    private $boundList: { node: Node, handler: (text: string) => void }[] = []

    // paint 世代号：过滤条件快速切换时，只有最新一次 paint 允许写列表，避免并发渲染节点混挂/悬空
    private $paintSeq: number = 0
    // 当前使用的卡节点池（paint 拿到后记下，backQianhua 回收时同步使用，不再等 load）
    private $nodePool: ReturnType<typeof util.resource.getNodePool> = null

    start() {
        this.ensureBound()
    }

    // 幂等接线：start 与首次 render 都会调用
    private ensureBound() {
        if (this.$bound) return
        this.$bound = true
        this.bindMenu("menuView1", SelectEqCardCtrl.STAR_OPTIONS, (t) => this.onStar(t))
        this.bindMenu("menuView2", SelectEqCardCtrl.TYPE_OPTIONS, (t) => this.onType(t))
        this.bindMenu("menuView3", SelectEqCardCtrl.PROFESSION_OPTIONS, (t) => this.onProfession(t))
        this.bindMenu("menuView4", SelectEqCardCtrl.ATTR_OPTIONS, (t) => this.onAttr(t))
    }

    private bindMenu(name: string, items: string[], handler: (text: string) => void) {
        const node = this.node.getChildByName(name)
        if (!node) { console.warn("[SelectEqCardCtrl] 未找到下拉节点:", name, "（请确认预制体已保存且节点名正确）"); return }
        const comp = node.getComponent(menuView)
        if (comp) comp.setItems(items)
        node.on('menu-selected', handler, this)
        this.$boundList.push({ node, handler })
    }

    protected onDestroy() {
        this.$boundList.forEach(b => {
            if (b.node && b.node.isValid) b.node.off('menu-selected', b.handler, this)
        })
        this.$boundList = []
        this.$bound = false
    }

    private onStar(text: string) { this.$star = (!text || text === '全部') ? null : parseFloat(text.replace('星', '')); this.refresh() }
    private onType(text: string) { this.$type = (!text || text === '全部') ? null : SelectEqCardCtrl.TYPE_OPTIONS.indexOf(text) - 1; this.refresh() }
    private onProfession(text: string) { this.$profession = (!text || text === '全部') ? null : text; this.refresh() }
    private onAttr(text: string) { this.$attr = (!text || text === '全部') ? null : text; this.refresh() }

    // 依据四个维度过滤原始列表并重绘
    private refresh() {
        this.paint(this.applyFilter(this.$sourceList))
    }

    private applyFilter(list: EquipmentStateCreate[]) {
        if (this.$star != null) list = list.filter(e => e.star === this.$star)
        if (this.$type != null) list = list.filter(e => e.eqType === this.$type)
        if (this.$profession) list = list.filter(e => e.profession === this.$profession)
        if (this.$attr) {
            const field = SelectEqCardCtrl.ATTR_FIELD[this.$attr]
            list = list.filter(e => Number(e[field]) > 0)
        }
        return list
    }

    onEnable() {
        // if (!this.initialized) {
        //     // 初始化代码
        //     this.initialized = true;
        // } else {
        //     // this.refresh()
        //     this.initData()
        // }

    }
    update(deltaTime: number) {

    }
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
    skillDict: Record<number, string> = {
        0: "突击",
        1: "灵能",
        2: "防护",
        3: "御灵",
        4: "暴击",
        5: "暴抗",
        6: "闪避",
        7: "命中",
        8: "速度",
        9: "生命"
    };
    qualityColor: Record<number, string> = {
        0: "#88ff88", //普通绿色
        1: "#bb77ff", //优秀紫色
        2: "#ffdd77"  //极品金色
    };

    // 装备属性名：按四维字段值 >0 反查（顺序同 ATTR_OPTIONS），如「锋利 火焰 治愈」；种族后展示
    private formatEqAttrNames(create: EquipmentStateCreate): string {
        if (!create) return ''
        const names: string[] = []
        for (const label of SelectEqCardCtrl.ATTR_OPTIONS) {
            if (label === '全部') continue
            const field = SelectEqCardCtrl.ATTR_FIELD[label]
            if (field && Number(create[field]) > 0) names.push(`${label}+${create[field]}`)
        }
        return names.join(' ')
    }

    formatRefineList(xilianList?: xilianInfo[]): string {



        const lines: string[] = [];
        // lines.push(`<size=18>`);

        for (const item of xilianList) {
            const attrName = this.skillDict[item.xilian];
            const qColor = this.qualityColor[item.quality];
            let valStr: string;
            //4‑7暴击、暴抗、闪避、命中保留1位小数；其余直接数字
            if (item.xilian >= 4 && item.xilian <= 7) {
                valStr = (Number(item.value)).toFixed(1) + '%';
            } else {
                valStr = String(item.value);
            }
            const line = `<color=${qColor}><size=14>${attrName}+${valStr}</size></color>`;
            // const line = `【${attrName}】${qName}：${valStr}`;
            lines.push(line);
        }

        // lines.push(`</size>`);
        return lines.join("   ");
    }
    public backQianhua() {
        AudioMgr.inst.playOneShot("sound/other/click");
        // 作废未完成的 paint，并把卡节点全部回池再隐藏：
        // 否则弹层关闭后仍扣住一批池化节点，下次打开只能重新 instantiate，反复开关内存线性增长
        this.$paintSeq++
        this.recycleToPool()
        this.node.active = false
    }

    // 把 ContentNode 下所有卡解绑事件并回池（paint 重绘前与关闭时共用）
    private recycleToPool() {
        if (!this.$nodePool) return
        const childrens = [...this.ContentNode.children]
        for (let i = 0; i < childrens.length; i++) {
            const node = childrens[i];
            node.getChildByName("Button")?.off("click")
            this.$nodePool.put(node)
        }
    }

    // 外部入口：传入全量列表与点击回调；每次打开复位过滤并接线
    async render(create: EquipmentStateCreate[], clickFun?: (characters: EquipmentStateCreate, node: Node) => any) {
        this.node.active = true
        this.ensureBound()
        this.$sourceList = create
        this.$clickFun = clickFun
        // 重新打开视为全新选择：复位四个筛选条件与下拉显示文字
        this.$star = null; this.$type = null; this.$profession = null; this.$attr = null
        this.$boundList.forEach(b => {
            const comp = b.node && b.node.getComponent(menuView)
            if (comp) comp.showText('全部')
        })
        await this.paint(this.applyFilter(create))
    }

    // 实际渲染列表（原 render 主体）
    async paint(create: EquipmentStateCreate[]) {
        const seq = ++this.$paintSeq
        const nodePool = util.resource.getNodePool(
            await util.bundle.load("prefab/fankuai2", Prefab)
        )
        // 等待预制体期间被更新的 paint 顶掉：本轮直接放弃，由新一轮负责回收与渲染
        if (seq !== this.$paintSeq) return
        this.$nodePool = nodePool
        // 旧卡先解绑事件再回池复用
        this.recycleToPool()
        for (let i = 0; i < create.length; i++) {
            let item = nodePool.get()
            item.getChildByName("Button").active = true
            const spriteFrame = await util.bundle.load(`game/texture/frames/emp/${create[i].id.split('_')[0]}/spriteFrame`, SpriteFrame)
            // 等图期间已被新一轮 paint 顶掉：该卡不再挂树，解绑后放回池里
            if (seq !== this.$paintSeq) {
                item.getChildByName("Button")?.off("click")
                nodePool.put(item)
                continue
            }
            item.getChildByName("yxjm_df_txk").children[0].getComponent(Sprite).spriteFrame = spriteFrame
            const flyupNode = item.getChildByName("yxjm_df_txk")?.getChildByName("flyup");
            const labelComp = flyupNode?.getComponent(Label);
            // 单独只对这一行做安全判空，不处理节点获取逻辑
            const colorVal = this.rankColorDict[create[i].flyup];
            if (labelComp && colorVal) {
                labelComp.color = new Color(colorVal);
            }


            item.getChildByName("yxjm_df_txk").getChildByName("flyup").getComponent(Label).string = this.rankDict[create[i].flyup] || ""
            item.getChildByName("yxjm_df_txk").getChildByName("flyup").active = true
            // 渲染星级
            item.getChildByName("star-001").children.forEach(n => { n.active = false; if (n.children.length > 0) n.children[0].active = false; })
            for (let j = 0; j < create[i].star; j++) {
                item.getChildByName("star-001").children[j].active = true
                if (j + 0.5 < create[i].star) {
                    item.getChildByName("star-001").children[j].children[0].active = true
                }
            }
            item.getChildByName("stackCount").active = false
            item.getChildByName("Label-001").active = false
            item.getChildByName("name").getComponent(Label).string = create[i].name + "  Lv" + create[i].lv + "/" + create[i].maxLv
            // 仙、佛、圣、魔、妖、兽
            const cmp = new Map([
                ['sacred', '仙界'],
                ['nature', '兽界'],
                ['machine', '人界'],
                ['dark', '妖界'],
            ]);

            // const position = ["仙灵", "神将", "武圣"]
            // const richText = child.getComponent(RichText);
            // if (richText) {
            //     richText.string = this.formatRefineList(create.xilianList[i]);
            // }
            item.getChildByName("Camp").getComponent(RichText).string = `<color=#C9821A><size=22>${create[i].profession}</size></color> <color=#FFFFFF><size=16>${this.formatEqAttrNames(create[i])}</size></color><br/>` + this.formatRefineList(create[i].xilianList)
            // 已穿戴（goIntoNum != 0）时显示 isUse，否则隐藏（与装备头像 isBattle 同一口径）
            const isUseNode = item.getChildByName("isUse")
            if (isUseNode) isUseNode.active = create[i].goIntoNum != 0
            // 已穿戴时显示 hero 节点：Sprite 展示穿戴英雄头像、Label 展示英雄名；未穿戴则隐藏
            const heroNode = item.getChildByName("hero")
            if (heroNode) {
                heroNode.active = create[i].goIntoNum != 0
                // 已穿戴时装备的 goIntoNum 存的是穿戴英雄 id（同 HeroCharacterDetailPorperty：x.goIntoNum+""==create.id）；每次渲染都显式赋值，避免 nodePool 复用残留上一张卡的头像/名字
                const wearHero = heroNode.active ? getConfig().userData.characters.find(c => c.id + "" == create[i].goIntoNum + "") : null
                heroNode.getChildByName("Sprite").getComponent(Sprite).spriteFrame =
                    wearHero ? await util.bundle.load(`game/texture/frames/hero/Header/${wearHero.id}/spriteFrame`, SpriteFrame) : null
                heroNode.getChildByName("Label").getComponent(Label).string = wearHero ? wearHero.name : ""
            }
            // // 绑定事件
            item.getChildByName("Button").getComponent(Button).transition = 3
            item.getChildByName("Button").getComponent(Button).zoomScale = 0.9
            item.getChildByName("Button").on("click", () => { if (this.$clickFun) this.$clickFun(create[i], this.node) })
            this.ContentNode.addChild(item)
            continue
        }
    }

}


