import { _decorator, Component, sp, Node, Sprite, SpriteFrame, UIOpacity, Label, Button, Vec3, tween, RichText, Prefab, EventTouch, log, UITransform, instantiate, Toggle, ScrollView, Layout } from 'cc';
import { getConfig, getToken } from 'db://assets/script/common/config/config';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { AttrLevelCtrl } from '../qianghua/AttrLevelCtrl';
import { Rewards } from '../../rewards/Rewards';
import { EqHeroCharacterDetail } from '../../../Equipment/Canvas/EqHeroCharacterDetail';
import { EquipmentStateCreate } from 'db://assets/script/game/fight/equipment/EquipmentState';
const { ccclass, property } = _decorator;

@ccclass('AddEquipmentCtrl')
export class AddEquipmentCtrl extends Component {
    @property({ type: Node, tooltip: "招募单张抽卡" }) onceCard: Node = null;
    @property({ type: Node, tooltip: "任务列表" }) ContentNode: Node = null;
    @property(Node)
    chongzhiNode: Node
    shopUpdate: number
    @property({ type: Button }) buttonOk: Button = null;
    @property(Node)
    BlockInputEvents: Node
    @property(Node)
    SpriteSplash1: Node
    @property(Node)
    SpriteSplash2: Node
    @property(Node)
    SpriteSplash3: Node
    @property(Node)
    SpriteSplash4: Node
    @property(Node)
    SpriteSplash5: Node
    @property(Node)
    butn1: Node
    @property(Node)
    butn2: Node
    @property(Node)
    butn3: Node
    @property(Node)
    butn4: Node
    @property(Node)
    butn5: Node
    @property(Node)
    donghua: Node
    @property(Node)
    donghua2: Node
    @property(Node)
    donghua3: Node
    @property(Node)
    cailiao: Node
    @property(Node)
    jinbi: Node
    ArenaId: number = 1;
    // 当前请求的连打次数：单抽按钮固定1，5连/10连按钮各自直接请求
    dazhaoCount: number = 1;
    // 直接在编辑器拖入按钮节点，避免依赖 Button.clickEvents 的 customEventData
    @property({ type: Node, tooltip: "5连打造按钮" })
    fiveForgeButton: Node = null
    @property({ type: Node, tooltip: "10连打造按钮" })
    tenForgeButton: Node = null
    // 当前档位单次消耗（用于按连打件数刷新银两/材料显示）
    unitGold: number = 0;
    unitMat: number = 0;
    // 本次打造结果（供逐个翻牌+汇总勾选分解使用）
    $results: any[] = [];
    $newUuids: string[] = [];
    // 装备配置与玩家实例合并后的详情数据，按本次结果顺序保存
    private $resultDetails: EquipmentStateCreate[] = []
    private $equipmentDetail: Node = null
    private $detailOpening = false
    // ScrollView 的 content；编辑器未拖引用时按 ScrollView.content / view/ResultList 兜底查找
    @property(Node)
    ResultList: Node = null
    private $resultSelected = new Map<string, number>()
    private $resultCards: Node[] = []
    private $forgeButtonsBound = false
    private $forging = false
    private $buttonBindings: { node: Node, event: string, handler: (...args: any[]) => void }[] = []
    @property(Node)
    AvatarNode: Node

    @property(Node)
    LegendBorderNode: Node

    @property(Node)
    BorderNode: Node



    @property(Node)
    LvNode: Node

    @property(Node)
    Name: Node

    @property(Node)
    Quality: Node

    @property(Node)
    Pingzhi: Node

    @property(Node)
    isBattle: Node
    @property(Node)
    Star: Node
    @property(Node)
    StackCount: Node

    @property(Node)
    Bottom: Node

    @property(Node)
    Faguang: Node

    @property(Node)
    Light: Node
    @property(Node)
    eqType: Node
    @property(Node)
    daNum: Node
    @property(Node)
    close: Node
    @property(Node)
    cailiaoNum
    @property(Node)
    RichTextNode: Node
    initialized = false;
    isChongzhi = false
    @property(Node)
    eqCount: Node
    start() {
        const config = getConfig()
        const token = getToken()
        this.jinbi.getChildByName("num2").getComponent(Label).string = "(已有" + config.userData.gold + ")"
        // this.daNum.getComponent(Label).string = "(" + config.userData.diamond + ")"
        this.cailiaoNum.getComponent(Label).string = "(已有" + config.userData.bronze + ")"
        // 默认档位为1；即使用户不先点档位，直接点5/10连也能显示正确的连打消耗
        if (this.unitGold == 0) { this.unitGold = 50000; this.unitMat = 1000; this.updateCostLabel() }
        // ScrollView 只在 5/10 连结果页显示，确定按钮复用场景已有的 close 绑定
        this.closeResultView()
        this.bindForgeButtons()
        this.updateForgeCountButtonsVisible()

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
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "equipmentNew", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                let messageDetails = data.data
                if (messageDetails.status == 1) {
                    var content = `<color=#E5D75A>${messageDetails.userName}  <color=#E69A3A>${messageDetails.timeStr}打造了 </color><color=#E5D75A>${messageDetails.eqName}</color><color=#EEE365>(${messageDetails.star}星)</color></color></color>`
                    this.RichTextNode.getComponent(RichText).string = content
                } else {
                    var content = `<color=#E5D75A>${messageDetails.userName}  <color=#E69A3A>${messageDetails.timeStr}购买了 </color><color=#E5D75A>${messageDetails.eqName}</color><color=#EEE365>(${messageDetails.star}星)</color></color></color>`
                    this.RichTextNode.getComponent(RichText).string = content
                }

            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );
        this.init()
    }

    openEqList() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("EquipmentMessageCrtl").active = true
    }
    update(deltaTime: number) {

    }
    goBack() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.active = false
        this.node.parent.getChildByName("EquipmentCtrl").active = true
    }
    isOk() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.closeResultView()
    }

    protected onDestroy() {
        this.$buttonBindings.forEach(b => {
            if (b.node && b.node.isValid) b.node.off(b.event, b.handler, this)
        })
        this.$buttonBindings = []
        this.$forgeButtonsBound = false
        this.$resultDetails = []
        this.$equipmentDetail = null
    }

    iconMap: Record<number, string> = {
        0: '兵',
        1: '防',
        2: '宝',
        3: '法'
    };

    async shuaEq() {
        return await util.message.prompt({ message: "主人，店铺还没有开张哦~" })
    }
    // 单抽按钮：固定打1件，继续使用 onceCard 动画
    dazhao() {
        this.dazhaoCount = 1
        this.requestDazhao()
    }

    // 5连按钮：直接打5件，不切换单抽状态
    dazhao5() {
        this.dazhaoCount = 5
        this.requestDazhao()
    }

    // 10连按钮：直接打10件，不切换单抽状态
    dazhao10() {
        this.dazhaoCount = 10
        this.requestDazhao()
    }

    private requestDazhao() {
        if (this.$forging) return
        this.$forging = true
        const count = this.dazhaoCount
        this.BlockInputEvents.active = true
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            str: this.ArenaId,
            count: count
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "danChouEq", options)
            .then(response => {
                if (!response.ok) {
                    this.BlockInputEvents.active = false
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                console.log(data); // 处理响应数据
                if (data.success == '1') {
                    AudioMgr.inst.playOneShot("sound/other/gongyi");
                    var map = data.data;
                    let dto = map['dto'];
                    let heroInfo = dto.hero
                    // 多连打：缓存本次全部新装备与其 uuid，供后续“逐个翻牌+汇总勾选分解”使用
                    this.$results = map['heroList'] || [heroInfo];
                    this.$newUuids = map['newUuids'] || [];
                    this.$resultDetails = this.buildForgeResultDetails(map)
                    // 先同步装备/资产，再分流：单抽保留原动画，5/10连进入 ResultList 逐个揭示
                    this.applyForgeUserData(map)
                    if (count > 1) {
                        await this.showMultiResults()
                        this.$forging = false
                        return
                    }
                    let self = this
                    this.AvatarNode.getComponent(Sprite).spriteFrame =
                        await util.bundle.load(`game/texture/frames/emp/${heroInfo.id.split('_')[0]}/spriteFrame`, SpriteFrame)
                    if (heroInfo.star > 3) {
                        this.Pingzhi.getComponent(Sprite).spriteFrame =
                            await util.bundle.load(`image/ui/pingzhi_0${heroInfo.star}/spriteFrame`, SpriteFrame)
                    } else {
                        this.Pingzhi.getComponent(Sprite).spriteFrame = null
                    }
                    if (heroInfo.star > 4) {
                        this.Light.active = true
                    } else {
                        this.Light.active = false
                    }
                    this.eqType.getComponent(Label).string = this.iconMap[heroInfo.eqType]
                    if (heroInfo.star < 4) {
                        this.Faguang.active = false;
                        this.Quality.getComponent(Sprite).spriteFrame =
                            await util.bundle.load(`image/ui/card1/spriteFrame`, SpriteFrame)
                        this.Bottom.getComponent(Sprite).spriteFrame =
                            await util.bundle.load(`image/ui/quality_01/spriteFrame`, SpriteFrame)
                    } else {
                        this.Faguang.active = true;
                        this.Quality.getComponent(Sprite).spriteFrame =
                            await util.bundle.load(`image/ui/card2/spriteFrame`, SpriteFrame)
                        this.Bottom.getComponent(Sprite).spriteFrame =
                            await util.bundle.load(`image/ui/quality_05/spriteFrame`, SpriteFrame)

                    }
                    // this.LvNode.getComponent(Label).string = 'Lv: ' + heroInfo.lv
                    this.Name.getComponent(Label).string = heroInfo.name
                    // 渲染星级
                    this.Star.children.forEach(n => { n.active = false; if (n.children.length > 0) n.children[0].active = false; })

                    for (let i = 0; i < heroInfo.star; i++) {
                        this.Star.children[i].active = true
                        if (i + 0.5 < heroInfo.star) {
                            this.Star.children[i].children[0].active = true
                        }
                    }
                    let selectSkeleton = this.donghua.getComponent(sp.Skeleton)
                    selectSkeleton.node.active = true
                    selectSkeleton.setAnimation(0, "animation", false)
                    selectSkeleton.setCompleteListener(() => {
                        selectSkeleton.node.active = false
                        AudioMgr.inst.playOneShot("sound/other/getcard");
                        let selectSkeleton2;
                        if (this.ArenaId > 2) {
                            selectSkeleton2 = this.donghua3.getComponent(sp.Skeleton)
                        } else {
                            selectSkeleton2 = this.donghua2.getComponent(sp.Skeleton)
                        }
                        selectSkeleton2.node.active = true
                        selectSkeleton2.setAnimation(0, "animation", false)
                        this.onceCard.active = true;
                        this.bindEquipmentDetail(this.onceCard, this.$resultDetails[0])
                        this.onceCard.scale = new Vec3(0, 0, 0)
                        tween(this.onceCard)
                            .to(1.5, { scale: new Vec3(1, 1, 1) }, { easing: 'elasticOut' })
                            .start();
                        selectSkeleton2.setCompleteListener(() => {
                            selectSkeleton2.node.active = false
                            this.showConfirmButton();
                        })
                    })
                    this.$forging = false
                } else {
                    this.BlockInputEvents.active = false
                    this.$forging = false
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                this.BlockInputEvents.active = false
                this.$forging = false
                const close = util.message.confirm({ message: error })
            });



    }

    // 单抽消耗文案始终显示1件；5连/10连由各自按钮直接请求
    private updateCostLabel() {
        const paid = 1;
        if (this.unitGold > 0 && this.jinbi && this.jinbi.getChildByName("num"))
            this.jinbi.getChildByName("num").getComponent(Label).string = "X" + (this.unitGold * paid);
        if (this.unitMat > 0 && this.cailiao && this.cailiao.getChildByName("num"))
            this.cailiao.getChildByName("num").getComponent(Label).string = "X" + (this.unitMat * paid);
    }
    // 打造面板按钮统一由 TypeScript 监听，不依赖编辑器 clickEvents
    private bindForgeButtons() {
        if (this.$forgeButtonsBound) return
        this.$forgeButtonsBound = true
        this.bindNodeClick(this.node.getChildByName('chui'), 'dazhao', () => this.dazhao())
        this.bindForgeCountButton(this.getFiveForgeButton(), 5)
        this.bindForgeCountButton(this.getTenForgeButton(), 10)
        const scrollNode = this.node.getChildByName('ScrollView')
        const fenjieNode = (scrollNode && scrollNode.getChildByName('fenjie')) || this.node.getChildByName('fenjie')
        this.bindNodeClick(fenjieNode, 'fenjieSelected', () => this.fenjieSelected())
        const confirmButton = this.getConfirmButton()
        this.bindNodeClick(confirmButton && confirmButton.node, 'isOk', () => this.isOk())
        this.bindNodeClick(this.node.getChildByName('GoBack'), 'goBack', () => this.goBack())
        for (let i = 1; i <= 5; i++) {
            this.bindNodeClick(this.node.getChildByName(String(i)), 'zhuSelectCard', () => this.zhuSelectCard(null, String(i)))
        }
    }

    private bindNodeClick(node: Node, editorHandler: string, callback: (...args: any[]) => void) {
        if (!node || !node.isValid) return
        const button = node.getComponent(Button)
        if (!button) return
        // 清理同名编辑器配置，避免与 TS 监听重复触发；其他点击配置保持不变
        button.clickEvents = (button.clickEvents || []).filter(ev => ev.handler !== editorHandler)
        node.off('click', callback, this)
        node.on('click', callback, this)
        this.$buttonBindings.push({ node, event: 'click', handler: callback })
    }

    private bindForgeCountButton(node: Node, count: number) {
        if (!node || !node.isValid) return
        const button = node.getComponent(Button)
        // 清理旧版切档点击配置，避免直接连打时仍触发 setDazhaoCount
        if (button) button.clickEvents = (button.clickEvents || []).filter(ev => ev.handler !== 'setDazhaoCount')
        if (count === 5) this.bindNodeClick(node, 'dazhao5', () => this.dazhao5())
        else this.bindNodeClick(node, 'dazhao10', () => this.dazhao10())
    }

    private getFiveForgeButton(): Node {
        if (!this.fiveForgeButton || !this.fiveForgeButton.isValid)
            this.fiveForgeButton = this.node.getChildByName('5liandazao')
        return this.fiveForgeButton
    }

    private getTenForgeButton(): Node {
        if (!this.tenForgeButton || !this.tenForgeButton.isValid)
            this.tenForgeButton = this.node.getChildByName('10liandazao')
        return this.tenForgeButton
    }

    private updateForgeCountButtonsVisible(selected: string = String(this.ArenaId)) {
        const visible = selected !== '5'
        const fiveButton = this.getFiveForgeButton()
        const tenButton = this.getTenForgeButton()
        if (fiveButton) fiveButton.active = visible
        if (tenButton) tenButton.active = visible
    }

    private getConfirmButton(): Button {
        if (this.buttonOk && this.buttonOk.isValid) return this.buttonOk
        // 场景旧属性名是 close，新增 buttonOk 后编辑器可能还没有重新绑定
        if (this.close) {
            const button = this.close.getComponent(Button)
            if (button) this.buttonOk = button
        }
        return this.buttonOk
    }

    private showConfirmButton() {
        const button = this.getConfirmButton()
        if (!button) return
        button.node.active = true
        // ScrollView 在场景兄弟顺序中位于确定按钮之上，运行时置顶避免遮挡点击
        button.node.setSiblingIndex(this.node.children.length - 1)
    }

    private closeResultView() {
        if (this.onceCard) this.onceCard.active = false
        const confirmButton = this.getConfirmButton()
        if (confirmButton) confirmButton.node.active = false
        if (this.BlockInputEvents) this.BlockInputEvents.active = false
        const scrollNode = this.node.getChildByName('ScrollView')
        if (scrollNode) scrollNode.active = false
        this.$resultSelected.clear()
        this.$resultDetails = []
    }

    private buildForgeResultDetails(map: any): EquipmentStateCreate[] {
        const results = this.$results
        const characters = (map && map.dto && map.dto.characters) || []
        return results.map((card, index) => {
            const uuid = this.$newUuids[index]
            let instance = uuid
                ? characters.find(e => String(e.uuid) === String(uuid))
                : null
            // 兼容未返回 newUuids 的旧服务端：单抽时取背包中最后一件同配置装备
            if (!instance && results.length === 1) {
                const matches = characters.filter(e => e.id === card.id)
                instance = matches[matches.length - 1]
            }
            return {
                ...(instance || {}),
                ...card,
                uuid: instance ? instance.uuid : undefined,
                lv: instance ? instance.lv : 1,
                goIntoNum: (instance && instance.goIntoNum) || 0,
                isSuo: (instance && instance.isSuo) || 0,
                stackCount: instance ? instance.stackCount : 1,
                gemList: (instance && instance.gemList) || [],
                xilianList: (instance && instance.xilianList) || [],
            } as EquipmentStateCreate
        })
    }

    // 点击单抽卡或多连结果卡查看详情；触摸事件可覆盖卡片内的图标、文字等子节点
    private bindEquipmentDetail(node: Node, equipment: EquipmentStateCreate) {
        if (!node || !node.isValid || !equipment) return
        const handler = (event: EventTouch) => {
            // 勾选框只负责选择，不触发详情
            let target = event.target as Node
            while (target && target !== node) {
                if (target.name === 'Toggle') return
                target = target.parent
            }
            this.openEquipmentDetail(equipment)
        }
        node.off(Node.EventType.TOUCH_END, handler, this)
        node.on(Node.EventType.TOUCH_END, handler, this)
        this.$buttonBindings.push({ node, event: Node.EventType.TOUCH_END, handler })
    }

    private async openEquipmentDetail(equipment: EquipmentStateCreate) {
        if (this.$detailOpening || !equipment) return
        this.$detailOpening = true
        AudioMgr.inst.playOneShot('sound/other/click')
        try {
            let detail = this.$equipmentDetail
            if (!detail || !detail.isValid || !detail.parent) {
                const prefab = await util.bundle.load('prefab/CharacterDetail2', Prefab)
                detail = instantiate(prefab)
                this.node.parent.addChild(detail)
                this.$equipmentDetail = detail
            }
            detail.active = true
            detail.setSiblingIndex(detail.parent.children.length - 1)
            const component = detail.getComponent(EqHeroCharacterDetail)
            if (!component) throw new Error('CharacterDetail2 缺少 EqHeroCharacterDetail 组件')
            await component.setCharacter({
                ...equipment,
                gemList: equipment.gemList || [],
                xilianList: equipment.xilianList || [],
            }, async () => { })
        } catch (error) {
            await util.message.confirm({ message: '装备详情打开失败：' + String(error) })
        } finally {
            this.$detailOpening = false
        }
    }

    private applyUserAssets(user: any) {
        if (!user) return
        const config = getConfig()
        config.userData.gold = user.gold
        config.userData.bronze = user.bronze
        config.userData.darkSteel = user.darkSteel
        config.userData.purpleGold = user.purpleGold
        config.userData.crystal = user.crystal
        if (this.jinbi && this.jinbi.getChildByName('num2'))
            this.jinbi.getChildByName('num2').getComponent(Label).string = '(已有' + config.userData.gold + ')'
        if (this.cailiaoNum) {
            if (this.ArenaId == 1) this.cailiaoNum.getComponent(Label).string = '(已有' + config.userData.bronze + ')'
            else if (this.ArenaId == 2) this.cailiaoNum.getComponent(Label).string = '(已有' + config.userData.darkSteel + ')'
            else if (this.ArenaId == 3) this.cailiaoNum.getComponent(Label).string = '(已有' + config.userData.purpleGold + ')'
            else if (this.ArenaId == 4) this.cailiaoNum.getComponent(Label).string = '(已有' + config.userData.crystal + ')'
        }
        localStorage.setItem('UserConfigData', JSON.stringify(config))
    }

    private applyForgeUserData(map: any) {
        const config = getConfig()
        const dto = map && map.dto
        if (dto && dto.characters) config.userData.equipments = dto.characters
        this.applyUserAssets(map && map.user)
    }

    private getResultList(): Node {
        if (this.ResultList && this.ResultList.isValid) return this.ResultList
        const scrollNode = this.node.getChildByName('ScrollView')
        const scroll = scrollNode && scrollNode.getComponent(ScrollView)
        if (scroll && scroll.content) {
            this.ResultList = scroll.content
            return this.ResultList
        }
        const viewNode = scrollNode && scrollNode.getChildByName('view')
        this.ResultList = viewNode && viewNode.getChildByName('ResultList')
        return this.ResultList
    }

    private prepareResultList(content: Node) {
        const scrollNode = this.node.getChildByName('ScrollView')
        const scroll = scrollNode && scrollNode.getComponent(ScrollView)
        const scrollUT = scrollNode && scrollNode.getComponent(UITransform)
        const viewNode = scrollNode && scrollNode.getChildByName('view')
        const viewUT = viewNode && viewNode.getComponent(UITransform)
        // 编辑器新加 ScrollView 的 view 默认只有 240x250，运行时撑到 ScrollView 尺寸，避免只露一角
        if (viewUT && scrollUT) viewUT.setContentSize(scrollUT.width, scrollUT.height)
        const contentUT = content.getComponent(UITransform)
        if (contentUT) contentUT.setAnchorPoint(0.5, 1)
        content.setPosition(0, viewUT ? viewUT.height / 2 : 0, 0)
        let layout = content.getComponent(Layout)
        if (!layout) layout = content.addComponent(Layout)
        layout.type = Layout.Type.VERTICAL
        layout.resizeMode = Layout.ResizeMode.CONTAINER
        layout.spacingY = 8
        layout.paddingTop = 8
        layout.paddingBottom = 8
        if (scroll) {
            scroll.content = content
            scroll.vertical = true
            scroll.horizontal = false
        }
    }

    private async showMultiResults() {
        const content = this.getResultList()
        if (!content) {
            this.BlockInputEvents.active = false
            await util.message.confirm({ message: '未找到打造结果列表 ResultList，请检查 ScrollView 的 content 节点' })
            return
        }
        this.onceCard.active = false
        const confirmButton = this.getConfirmButton()
        if (confirmButton) confirmButton.node.active = false
        this.$resultSelected.clear()
        this.$resultCards = []
        Array.from(content.children).forEach(n => n.destroy())
        this.prepareResultList(content)
        const scrollNode = this.node.getChildByName('ScrollView')
        if (scrollNode) scrollNode.active = true
        const scroll = scrollNode && scrollNode.getComponent(ScrollView)
        const prefab = await util.bundle.load('prefab/fankuai2', Prefab)
        const cards: Node[] = []
        for (let i = 0; i < this.$results.length; i++) {
            const item = instantiate(prefab)
            await this.fillForgeResultCard(item, this.$results[i], this.$newUuids[i] || '')
            this.bindEquipmentDetail(item, this.$resultDetails[i])
            item.parent = content
            item.scale = new Vec3(0.02, 0.9, 0.9)
            const opacity = item.getComponent(UIOpacity) || item.addComponent(UIOpacity)
            opacity.opacity = 0
            cards.push(item)
        }
        this.$resultCards = cards
        const layout = content.getComponent(Layout)
        if (layout) layout.updateLayout()
        if (scroll) scroll.scrollToTop()
        // 逐个翻面：X 轴从 edge-on 展开，配合透明度和音效；后一张与前一张动画重叠
        for (let i = 0; i < cards.length; i++) {
            const card = cards[i]
            const opacity = card.getComponent(UIOpacity)
            tween(card).to(0.45, { scale: new Vec3(0.9, 0.9, 0.9) }, { easing: 'backOut' }).start()
            if (opacity) tween(opacity).to(0.25, { opacity: 255 }).start()
            AudioMgr.inst.playOneShot('sound/other/getcard')
            await new Promise(resolve => setTimeout(resolve, 120))
        }
        this.showConfirmButton()
    }

    private async fillForgeResultCard(item: Node, card: any, uuid: string) {
        // fankuai2 原本给强化/分解列表使用，onLoad 会绑 AttrLevelCtrl 的升级/数量逻辑；这里只保留 Toggle，必须解绑并禁用
        const attr = item.getComponent(AttrLevelCtrl)
        const toggleNode = item.getChildByName('Toggle')
        const levelNode = item.getChildByName('levelUp')
        if (attr) {
            if (toggleNode) toggleNode.off('click', attr.callback, attr)
            if (levelNode) {
                levelNode.off(Node.EventType.TOUCH_START, attr.touchStart, attr)
                levelNode.off(Node.EventType.TOUCH_CANCEL, attr.touchEnd, attr)
                levelNode.off(Node.EventType.TOUCH_END, attr.touchEnd, attr)
            }
            attr.enabled = false
            item.removeComponent(attr)
        }
        const buttonNode = item.getChildByName('Button')
        if (buttonNode) { buttonNode.off('click'); buttonNode.active = false }
        for (const name of ['levelUp', 'itemCount', 'Label-001', 'stackCount', 'isUse', 'hero']) {
            const n = item.getChildByName(name)
            if (n) n.active = false
        }
        const cong = item.getChildByName('cong')
        if (cong) cong.active = false
        if (toggleNode) {
            toggleNode.active = true
            toggleNode.off('toggle')
            const toggle = toggleNode.getComponent(Toggle)
            if (toggle) toggle.isChecked = false
        }
        const iconId = String(card.id || '').split('_')[0]
        const iconNode = item.getChildByName('yxjm_df_txk') && item.getChildByName('yxjm_df_txk').getChildByName('Sprite')
        if (iconNode && iconId) {
            try {
                iconNode.getComponent(Sprite).spriteFrame = await util.bundle.load(`game/texture/frames/emp/${iconId}/spriteFrame`, SpriteFrame)
            } catch (e) {
                console.warn('[AddEquipmentCtrl] 打造结果图标加载失败:', iconId, e)
            }
        }
        const starNode = item.getChildByName('star-001')
        if (starNode) {
            starNode.children.forEach(n => { n.active = false; if (n.children.length > 0) n.children[0].active = false })
            const star = Number(card.star) || 0
            for (let i = 0; i < Math.min(starNode.children.length, Math.ceil(star)); i++) {
                starNode.children[i].active = true
                if (i + 0.5 < star && starNode.children[i].children.length > 0) starNode.children[i].children[0].active = true
            }
        }
        const nameNode = item.getChildByName('name')
        if (nameNode) nameNode.getComponent(Label).string = card.name || ''
        const campNode = item.getChildByName('Camp')
        if (campNode) {
            const profession = card.profession ? `<color=#C9821A><size=22>${card.profession}</size></color> ` : ''
            campNode.getComponent(RichText).string = profession + `<color=#EEE365><size=18>${card.star}星</size></color>`
        }
        const flyup = item.getChildByName('yxjm_df_txk') && item.getChildByName('yxjm_df_txk').getChildByName('flyup')
        if (flyup) flyup.getComponent(Label).string = ''
        const idNode = item.getChildByName('id')
        if (idNode) idNode.getComponent(Label).string = uuid
        if (toggleNode && uuid) {
            toggleNode.on('toggle', (toggle: Toggle) => {
                const checked = !!toggle.isChecked
                if (checked) this.$resultSelected.set(uuid, 1)
                else this.$resultSelected.delete(uuid)
                if (cong) cong.active = checked
            }, this)
        }
    }

    async fenjieSelected() {
        AudioMgr.inst.playOneShot('sound/other/click')
        if (!this.$resultSelected || this.$resultSelected.size == 0) {
            return await util.message.prompt({ message: '请先勾选要分解的装备' })
        }
        const selected = this.$results.filter((_, i) => this.$resultSelected.has(this.$newUuids[i] || ''))
        if (selected.length == 0) return
        // 与装备分解面板一致：4星提示、4.5星二次确认，避免高星装备误分解
        if (selected.some(e => Number(e.star) >= 4 && Number(e.star) < 4.5)) {
            const r1 = await util.message.confirm({ message: '已选择4星装备，确定要分解吗？' })
            if (r1 === false) return
        }
        if (selected.some(e => Number(e.star) >= 4.5)) {
            const r2 = await util.message.confirm({ message: '已选择4.5星装备，分解后不可恢复，确定继续吗？' })
            if (r2 === false) return
            const r3 = await util.message.confirm({ message: '请再次确认：真的要分解4.5星装备吗？' })
            if (r3 === false) return
        }
        const config = getConfig()
        const postData = {
            token: getToken(),
            userId: config.userData.userId,
            myMap: Array.from(this.$resultSelected),
        }
        try {
            const response = await fetch(config.ServerUrl.url + 'fenjie', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(postData),
            })
            if (!response.ok) throw new Error('Network response was not ok')
            const data = await response.json()
            if (data.success != '1') {
                await util.message.confirm({ message: data.errorMsg || '服务器异常' })
                return
            }
            const map = data.data || {}
            const user = map.user || {}
            config.userData.equipments = user.eqCharactersList || config.userData.equipments
            this.applyUserAssets(user)
            this.$resultSelected.clear()
            this.closeResultView()
            AudioMgr.inst.playOneShot('sound/other/getcard')
            const rewardsFab = await util.bundle.load('prefab/rewards', Prefab)
            const rewards = instantiate(rewardsFab)
            this.node.parent.addChild(rewards)
            await rewards.getComponent(Rewards).read(map.rewards || [])
        } catch (error) {
            await util.message.confirm({ message: String(error) })
        }
    }

    public async zhuSelectCard(event: Event, customEventData: string) {
        AudioMgr.inst.playOneShot("sound/other/click");
        // 档位5是重置商城，不显示连打按钮；1~4档位恢复显示
        this.updateForgeCountButtonsVisible(customEventData)
        const config = getConfig()
        const token = getToken()
        this.jinbi.getChildByName("num2").getComponent(Label).string = "(已有" + config.userData.gold + ")"
        if (customEventData == "1") {
            this.ArenaId = 1
            this.SpriteSplash1.active = true
            this.SpriteSplash2.active = false
            this.SpriteSplash3.active = false
            this.SpriteSplash4.active = false
            this.SpriteSplash5.active = false
            this.butn2.getComponent(UIOpacity).opacity = 100;
            this.butn3.getComponent(UIOpacity).opacity = 100;
            this.butn4.getComponent(UIOpacity).opacity = 100;
            this.butn5.getComponent(UIOpacity).opacity = 100;
            this.butn1.getComponent(UIOpacity).opacity = 255;
            this.cailiao.getComponent(Sprite).spriteFrame =
                await util.bundle.load('image/bagCrtl/17000009/spriteFrame', SpriteFrame)
            this.unitMat = 1000; this.unitGold = 50000; this.updateCostLabel()
            this.cailiaoNum.getComponent(Label).string = "(已有" + config.userData.bronze + ")"
        }
        if (customEventData == "2") {
            this.ArenaId = 2
            this.SpriteSplash2.active = true
            this.SpriteSplash1.active = false
            this.SpriteSplash3.active = false
            this.SpriteSplash4.active = false
            this.SpriteSplash5.active = false
            this.butn1.getComponent(UIOpacity).opacity = 100;
            this.butn3.getComponent(UIOpacity).opacity = 100;
            this.butn4.getComponent(UIOpacity).opacity = 100;
            this.butn5.getComponent(UIOpacity).opacity = 100;
            this.butn2.getComponent(UIOpacity).opacity = 255;
            this.cailiao.getComponent(Sprite).spriteFrame =
                await util.bundle.load('image/bagCrtl/17000010/spriteFrame', SpriteFrame)
            this.unitMat = 2000; this.unitGold = 150000; this.updateCostLabel()
            this.cailiaoNum.getComponent(Label).string = "(已有" + config.userData.darkSteel + ")"
        }
        if (customEventData == "3") {
            this.ArenaId = 3
            this.SpriteSplash3.active = true
            this.SpriteSplash1.active = false
            this.SpriteSplash2.active = false
            this.SpriteSplash4.active = false
            this.SpriteSplash5.active = false
            this.butn1.getComponent(UIOpacity).opacity = 100;
            this.butn2.getComponent(UIOpacity).opacity = 100;
            this.butn4.getComponent(UIOpacity).opacity = 100;
            this.butn5.getComponent(UIOpacity).opacity = 100;
            this.butn3.getComponent(UIOpacity).opacity = 255;
            this.cailiao.getComponent(Sprite).spriteFrame =
                await util.bundle.load('image/bagCrtl/17000011/spriteFrame', SpriteFrame)
            this.unitMat = 5000; this.unitGold = 350000; this.updateCostLabel()
            this.cailiaoNum.getComponent(Label).string = "(已有" + config.userData.purpleGold + ")"
        }
        if (customEventData == "4") {
            this.ArenaId = 4
            this.SpriteSplash4.active = true
            this.SpriteSplash2.active = false
            this.SpriteSplash3.active = false
            this.SpriteSplash1.active = false
            this.SpriteSplash5.active = false
            this.butn1.getComponent(UIOpacity).opacity = 100;
            this.butn2.getComponent(UIOpacity).opacity = 100;
            this.butn3.getComponent(UIOpacity).opacity = 100;
            this.butn5.getComponent(UIOpacity).opacity = 100;
            this.butn4.getComponent(UIOpacity).opacity = 255;
            this.cailiao.getComponent(Sprite).spriteFrame =
                await util.bundle.load('image/bagCrtl/17000012/spriteFrame', SpriteFrame)
            this.unitMat = 10000; this.unitGold = 550000; this.updateCostLabel()
            this.cailiaoNum.getComponent(Label).string = "(已有" + config.userData.crystal + ")"
        }
        if (customEventData == "5") {
            this.SpriteSplash5.active = true
            this.SpriteSplash2.active = false
            this.SpriteSplash3.active = false
            this.SpriteSplash4.active = false
            this.SpriteSplash1.active = false
            this.butn1.getComponent(UIOpacity).opacity = 100;
            this.butn2.getComponent(UIOpacity).opacity = 100;
            this.butn4.getComponent(UIOpacity).opacity = 100;
            this.butn3.getComponent(UIOpacity).opacity = 100;
            this.butn5.getComponent(UIOpacity).opacity = 255;
            this.chongzhiNode.getComponent(Label).string = "1000(" + config.userData.diamond + ")"
        }
    }



    async chongzhi() {
        if (!this.isChongzhi) {
            const result = await util.message.confirm({
                message: "确定使用灵石重置商城吗?"
            })
            // 是否确定
            if (result === false) return
        }
        this.isChongzhi = true
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "chongzhi2", options)
            .then(response => {

                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    const nodePool = util.resource.getNodePool(
                        await util.bundle.load("prefab/StoreEquipItem", Prefab)
                    )
                    const childrens = [...this.ContentNode.children]
                    for (let i = 0; i < childrens.length; i++) {
                        const node = childrens[i];
                        node.getChildByName("arms").children.forEach(x => {
                            x.getChildByName("th").off(Node.EventType.TOUCH_START);
                            x.getChildByName("sell").getChildByName("Background").off("click")
                            x.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = true
                        })
                        nodePool.put(node)
                    }
                    let map = data.data
                    let shopUpdate = map["shopUpdate"]
                    this.shopUpdate = shopUpdate
                    let picked = map["picked"]
                    let diamond = map["diamond"]
                    let eqCount = map["eqCount"]
                    this.eqCount.getComponent(Label).string = "x " + eqCount + " 倍"
                    config.userData.diamond = diamond
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    this.chongzhiNode.getComponent(Label).string = "1000  (" + diamond + ")"
                    let objArray = picked
                    for (let i = 0; i < objArray.length; i += 4) {
                        let item = nodePool.get()
                        const group = objArray.slice(i, i + 4);
                        const groupIndex = Math.floor(i / 4) + 1;
                        // 内层循环：遍历组内的每个元素
                        for (let j = 0; j < group.length; j++) {
                            const itemC = group[j];
                            let aa = item.getChildByName("arms").children[j];
                            aa.getChildByName("eqType").active = true;
                            aa.getChildByName("eqType").getComponent(Label).string = this.iconMap[itemC.eqType]
                            aa.getChildByName("sell").getChildByName("Background").getComponent(Sprite).spriteFrame =
                                await util.bundle.load(`image/store/store_10/spriteFrame`, SpriteFrame)
                            if (itemC.goldEdgePrice != 0) {
                                aa.getChildByName("sign")
                                    .getChildByName("Label").getComponent(Label).string = itemC.name
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = itemC.goldEdgePrice
                                aa.getChildByName("sell").getChildByName("Background").getChildByName("icon_61").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/ui/icon_61/spriteFrame`, SpriteFrame)
                            } else {
                                aa.getChildByName("sign")
                                    .getChildByName("Label").getComponent(Label).string = itemC.name
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = itemC.gemPrice
                                aa.getChildByName("sell").getChildByName("Background").getChildByName("icon_61").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/ui/icon_69/spriteFrame`, SpriteFrame)
                            }
                            // icon_61
                            if (itemC.star < 2) {
                                let good = aa.getChildByName("good")
                                good.active = false
                                aa.getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/common_01/spriteFrame`, SpriteFrame)
                            } else if (itemC.star < 3.5) {
                                let good = aa.getChildByName("good")
                                good.active = false
                                aa.getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/common_02/spriteFrame`, SpriteFrame)
                            } else if (itemC.star < 4) {
                                let good = aa.getChildByName("good")
                                good.active = false
                                aa.getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/common_03/spriteFrame`, SpriteFrame)
                            } else if (itemC.star < 5) {
                                let selectSkeleton2 = aa.getChildByName("good").getComponent(sp.Skeleton)
                                selectSkeleton2.node.active = true
                                selectSkeleton2.setAnimation(0, "1(1)", true)
                                aa.getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/common_04/spriteFrame`, SpriteFrame)
                            }

                            aa.getChildByName("th").getComponent(Sprite).spriteFrame =
                                await util.bundle.load(`game/texture/frames/emp/${itemC.id.split('_')[0]}/spriteFrame`, SpriteFrame)
                            if (itemC.isBuy == 1) {
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = false
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = "已购买"
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/store_12/spriteFrame`, SpriteFrame)
                            } else {
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = true
                                aa.getChildByName("sell").getChildByName("Background").on("click", () => { this.clickFun(itemC.uuid, aa) })

                            }
                            aa.getChildByName("th").on(Node.EventType.TOUCH_START, (e: EventTouch) => {
                                this.showdetail(e, itemC, aa);
                            }, this);
                        }
                        this.ContentNode.addChild(item)
                        continue
                    }

                } else {
                    util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );
    }
    init() {
        console.log(222);

        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "getEqChares", options)
            .then(response => {

                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    const nodePool = util.resource.getNodePool(
                        await util.bundle.load("prefab/StoreEquipItem", Prefab)
                    )
                    const childrens = [...this.ContentNode.children]
                    for (let i = 0; i < childrens.length; i++) {
                        const node = childrens[i];
                        node.getChildByName("arms").children.forEach(x => {
                            x.getChildByName("th").off(Node.EventType.TOUCH_START);
                            x.getChildByName("sell").getChildByName("Background").off("click")
                            x.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = true
                        })
                        nodePool.put(node)
                    }
                    let map = data.data
                    let shopUpdate = map["shopUpdate"]
                    this.shopUpdate = shopUpdate
                    let picked = map["picked"]
                    let eqCount = map["eqCount"]
                    this.eqCount.getComponent(Label).string = "x " + eqCount + " 倍"
                    this.chongzhiNode.getComponent(Label).string = "1000  (" + config.userData.diamond + ")"
                    let objArray = picked
                    for (let i = 0; i < objArray.length; i += 4) {
                        let item = nodePool.get()
                        const group = objArray.slice(i, i + 4);
                        const groupIndex = Math.floor(i / 4) + 1;
                        // 内层循环：遍历组内的每个元素
                        for (let j = 0; j < group.length; j++) {
                            const itemC = group[j];
                            let aa = item.getChildByName("arms").children[j];
                            aa.getChildByName("eqType").active = true;
                            aa.getChildByName("eqType").getComponent(Label).string = this.iconMap[itemC.eqType]
                            aa.getChildByName("sell").getChildByName("Background").getComponent(Sprite).spriteFrame =
                                await util.bundle.load(`image/store/store_10/spriteFrame`, SpriteFrame)
                            if (itemC.goldEdgePrice != 0) {
                                aa.getChildByName("sign")
                                    .getChildByName("Label").getComponent(Label).string = itemC.name
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = itemC.goldEdgePrice
                                aa.getChildByName("sell").getChildByName("Background").getChildByName("icon_61").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/ui/icon_61/spriteFrame`, SpriteFrame)
                            } else {
                                aa.getChildByName("sign")
                                    .getChildByName("Label").getComponent(Label).string = itemC.name
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = itemC.gemPrice
                                aa.getChildByName("sell").getChildByName("Background").getChildByName("icon_61").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/ui/icon_69/spriteFrame`, SpriteFrame)
                            }
                            // icon_61
                            if (itemC.star < 2) {
                                let good = aa.getChildByName("good")
                                good.active = false
                                aa.getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/common_01/spriteFrame`, SpriteFrame)
                            } else if (itemC.star < 3.5) {
                                let good = aa.getChildByName("good")
                                good.active = false
                                aa.getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/common_02/spriteFrame`, SpriteFrame)
                            } else if (itemC.star < 4) {
                                let good = aa.getChildByName("good")
                                good.active = false
                                aa.getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/common_03/spriteFrame`, SpriteFrame)
                            } else if (itemC.star < 5) {
                                let selectSkeleton2 = aa.getChildByName("good").getComponent(sp.Skeleton)
                                selectSkeleton2.node.active = true
                                selectSkeleton2.setAnimation(0, "1(1)", true)
                                aa.getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/common_04/spriteFrame`, SpriteFrame)
                            }

                            aa.getChildByName("th").getComponent(Sprite).spriteFrame =
                                await util.bundle.load(`game/texture/frames/emp/${itemC.id.split('_')[0]}/spriteFrame`, SpriteFrame)
                            if (itemC.isBuy == 1) {
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = false
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = "已购买"
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/store_12/spriteFrame`, SpriteFrame)
                            } else {
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = true
                                aa.getChildByName("sell").getChildByName("Background").on("click", () => { this.clickFun(itemC.uuid, aa) })

                            }
                            aa.getChildByName("th").on(Node.EventType.TOUCH_START, (e: EventTouch) => {
                                this.showdetail(e, itemC, aa);
                            }, this);
                        }
                        this.ContentNode.addChild(item)
                        continue
                    }

                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );
    }
    // 显示所有的属性
    async showdetail(e: EventTouch, itemC: any, itemNode: Node) {
        const kk = e.getUILocation();
        const localPos = new Vec3(kk.x, kk.y, 0);
        const ui = this.node.getComponent(UITransform)!;
        const screenPos = ui.convertToNodeSpaceAR(localPos);
        let message = ``
        message += ` 星级: ${itemC.star}  职业: ${itemC.profession}\n`
        message += `\n`
        let cc = []
        if (itemC.wlAtk > 0) {
            cc.push(`锋利: ${Math.ceil(itemC.wlAtk)}`)
        }
        if (itemC.hyAtk > 0) {
            cc.push(`火焰: ${Math.ceil(itemC.hyAtk)}`)
        }
        if (itemC.dsAtk > 0) {
            cc.push(`毒素: ${Math.ceil(itemC.dsAtk)}`)
        }
        if (itemC.fdAtk > 0) {
            cc.push(`飞弹: ${Math.ceil(itemC.fdAtk)}`)
        }
        if (itemC.wlDef > 0) {
            cc.push(`坚韧: ${Math.ceil(itemC.wlDef)}`)
        }
        if (itemC.hyDef > 0) {
            cc.push(`火抗: ${Math.ceil(itemC.hyDef)}`)
        }
        if (itemC.dsDef > 0) {
            cc.push(`毒抗: ${Math.ceil(itemC.dsDef)}`)
        }
        if (itemC.fdDef > 0) {
            cc.push(`弹抗: ${Math.ceil(itemC.fdDef)}`)
        }
        if (itemC.zlDef > 0) {
            cc.push(`治疗: ${Math.ceil(itemC.zlDef)}`)
        }
        for (let i = 0; i < cc.length; i += 2) {
            message += ` ${cc[i]}  ${cc[i + 1] || ''}\n`
        }
        message += `\n`
        message += ` 介绍: ${itemC.introduce}\n`
        await util.message.setDetail({ message: message, name: itemC.name, localPos: screenPos })
    }


    clickFun(id: any, aa: Node) {
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            id: id,
            userId: config.userData.userId,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "buyStore3", options)
            .then(response => {

                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    let userInfo = data.data;
                    config.userData.gold = userInfo.gold
                    config.userData.diamond = userInfo.diamond
                    config.userData.soul = userInfo.soul
                    this.chongzhiNode.getComponent(Label).string = "1000  (" + config.userData.diamond + ")"
                    config.userData.equipments = userInfo.eqCharactersList
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    aa.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = false
                    aa.getChildByName("sell").getChildByName("Background")
                        .getChildByName("Label").getComponent(Label).string = "已购买"
                    aa.getChildByName("sell").getChildByName("Background").getComponent(Sprite).spriteFrame =
                        await util.bundle.load(`image/store/store_12/spriteFrame`, SpriteFrame)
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


