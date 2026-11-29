import { _decorator, Button, Component, director, instantiate, Label, Node, Prefab, Sprite, SpriteFrame } from 'cc';
import { getConfig, getToken } from 'db://assets/script/common/config/config';
import { HolPreLoad } from 'db://assets/script/prefab/HolPreLoad';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { HechenCtrl } from '../HechenCtrl/HechenCtrl';
import { SelectCardCtrl } from '../qianghua/SelectCardCtrl';
import { Rewards } from '../../rewards/Rewards';
import { HeroCharacterDetail } from 'db://assets/script/scenes/Hero/Canvas/HeroCharacterDetail';
import { CharacterStateCreate } from 'db://assets/script/game/fight/character/CharacterState';
import { menuView } from 'db://assets/script/common/common/menuView';
const { ccclass, property } = _decorator;

@ccclass('bagCrtl')
export class bagCrtl extends Component {
    @property({ type: Node, tooltip: "任务列表" }) ContentNode: Node = null;
    @property({ type: Node, tooltip: "任务列表" }) ContentNode2: Node = null;
    initialized: boolean = false;

    @property(Node) zhan: Node = null;
    @property(Node) find: Node = null;
    @property(Node) rew: Node = null;
    @property(Node) rew2: Node = null;
    @property(Node) rew3: Node = null;

    type = 1;

    // 四星自选石道具 id（需与后端 GameServiceServiceImpl.CHOICE_CARD4_ITEM_ID 保持一致）
    private static readonly CHOICE_CARD4_ITEM_ID = 558;

    // 缓存节点池，避免每次refresh重复load prefab
    private _itemPool: ReturnType<typeof util.resource.getNodePool> = null;
    private _charPool: ReturnType<typeof util.resource.getNodePool> = null;
    // 用于取消请求，防止并发旧请求覆盖UI

    // ===== 背包分类下拉筛选（道具/合成两个 tab 共用同一排 4 个下拉，切换 tab 时选项不同）=====
    // 品质编号 → 名称，与后端 ItemQuality / CharacterMetaState 口径一致（1普通 2优秀 3精良 4史诗 5传说）
    private static readonly QUALITY_NAMES: Record<number, string> = { 1: '普通', 2: '优秀', 3: '精良', 4: '史诗', 5: '传说' };
    // 宝石 itemId 区间（权威映射：太阳石39-88/月亮石200-249/红玛瑙250-299/黑玉石300-349/光芒石350-399/神秘石400-449/风珠457-506/血玉507-556）
    private static readonly GEM_RANGES: [number, number][] = [[39, 88], [200, 249], [250, 299], [300, 349], [350, 399], [400, 449], [457, 506], [507, 556]];

    // 道具 tab 四个下拉（左→右）：类型 / 品质 / 状态 / 排序
    private static readonly ITEM_MENUS = [
        { key: 'cat', options: ['全部', '消耗道具', '魂魄', '矿石', '宝石'] },
        { key: 'quality', options: ['全部', '普通', '优秀', '精良', '史诗', '传说'] },
        { key: 'usable', options: ['全部', '可使用', '仅材料'] },
        { key: 'sort', options: ['最新优先', '数量多优先', '名称排序'] },
    ];
    // 合成 tab 下拉：品质 / 排序（其余两个隐藏）——切换 tab 时分类不一样
    private static readonly CRAFT_MENUS = [
        { key: 'quality', options: ['全部', '普通', '优秀', '精良', '史诗', '传说'] },
        { key: 'sort', options: ['最新优先', '数量多优先', '名称排序'] },
    ];

    private $menus: Node[] = [];          // 4 个下拉节点（按 x 左→右）
    private $menuKeys: string[] = [];     // 当前 tab 每个下拉对应的过滤维度 key
    private $filters: Record<string, string> = { cat: '全部', quality: '全部', usable: '全部', sort: '最新优先' };
    private $items: any[] = [];           // 道具 tab 服务端数据缓存
    private $materials: any[] = [];       // 合成 tab 服务端数据缓存
    private $menusBound = false;

    async start() {
        this.ensureMenus();
        const holPreLoadNode = this.node.getChildByName("HolPreLoad");
        if (!holPreLoadNode) return;
        const holPreLoad = holPreLoadNode.getComponent(HolPreLoad);
        if (!holPreLoad) return;

        holPreLoad.node.active = true;
        holPreLoad.setTips([
            "提示\n不同阵营之间相互克制，巧用阵营可以出奇制胜",
            "提示\n合理培养卡牌，低星卡牌也能发挥巨大作用",
            "提示\n记得领取每日奖励，积累资源更快成长",
            "提示\n闯关遇到瓶颈可以尝试调整上阵阵容",
            "提示\n完成成就任务可以获得丰厚额外奖励",
        ]);
        holPreLoad.setProcess(20);

        // 只在加载完成后执行refresh，删掉start直接调用refresh，避免重复刷新
        holPreLoad.listenComplete(() => {
            this.refresh();
        });
        holPreLoad.setProcess(100);

        // 预加载两个预制体，初始化池
        const itemPrefab = await util.bundle.load("prefab/ff4", Prefab);
        const charPrefab = await util.bundle.load("prefab/HolCharacterAvatar", Prefab);
        this._itemPool = util.resource.getNodePool(itemPrefab);
        this._charPool = util.resource.getNodePool(charPrefab);
    }



    refresh() {
        const config = getConfig();
        const token = getToken();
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

        fetch(config.ServerUrl.url + "bagItemList", options)
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok');
                return response.json();
            })
            .then(data => {
                const items = data.data || [];
                this.node.active = true;
                // 缓存服务端数据（已按 bag_id DESC，最新在前），渲染交给 paintItems 以便下拉筛选复用
                this.$items = items;
                this.paintItems();
            })
            .catch(error => {
                if (error.name !== 'AbortError') {
                    console.error("背包列表请求异常", error);
                    util.message.confirm({ message: "网络异常，请重试" });
                }
            });
    }

    private async loadItemIcon(item: Node, iconPath: string) {
        try {
            const sf = await util.bundle.load(iconPath, SpriteFrame);
            const spriteNode = item.getChildByName("yxjm_df_txk")?.children[0];
            if (spriteNode) {
                const sprite = spriteNode.getComponent(Sprite);
                if (sprite) sprite.spriteFrame = sf;
            }
        } catch (e) {
            console.warn("图标加载失败", iconPath);
        }
    }

    refresh2() {
        const config = getConfig();
        const token = getToken();
        const postData = {
            token: token,
            userId: config.userData.userId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };

        fetch(config.ServerUrl.url + "cailiao", options)
            .then(response => response.json())
            .then(data => {
                if (data.success != '1') {
                    util.message.confirm({ message: data.errorMsg || "服务器异常" });
                    return;
                }
                this.$materials = data.data || [];
                this.paintMaterials();
            })
            .catch(error => {
                if (error.name !== 'AbortError') {
                    console.error("材料列表请求异常", error);
                    util.message.confirm({ message: "网络异常，请重试" });
                }
            });
    }

    private async loadAvatarIcon(itemNode: Node, iconPath: string) {
        try {
            const sf = await util.bundle.load(iconPath, SpriteFrame);
            const avatarNode = itemNode.getChildByName("Avatar");
            if (avatarNode) {
                const sprite = avatarNode.getComponent(Sprite);
                if (sprite) sprite.spriteFrame = sf;
            }
        } catch (e) {
            console.warn("头像资源加载失败 path:" + iconPath, e);
        }
    }

    // ===== 分类下拉接线与渲染 =====

    // 幂等接线：4 个下拉都是 bagCrtl 直接子节点且都叫 "menuView"（未改名），按 x 坐标左→右排序确定 D1..D4
    private ensureMenus() {
        if (this.$menusBound) return;
        this.$menus = this.node.children
            .filter(c => c.getComponent(menuView))
            .sort((a, b) => a.position.x - b.position.x);
        if (this.$menus.length === 0) { console.warn("[bagCrtl] 未找到背包分类下拉 menuView 节点"); return; }
        this.$menusBound = true;
        this.$menus.forEach((n, i) => n.on('menu-selected', (t: string) => this.onMenuSel(i, t), this));
        this.applyMenuConfig();
    }

    // 依据当前 tab 配置每个下拉的选项与默认文字，并把过滤状态复位（切换 tab 时分类不一样）
    private applyMenuConfig() {
        const menus = this.type == 1 ? bagCrtl.ITEM_MENUS : bagCrtl.CRAFT_MENUS;
        this.$menuKeys = [];
        for (let i = 0; i < this.$menus.length; i++) {
            const node = this.$menus[i];
            const comp = node.getComponent(menuView);
            if (i < menus.length) {
                node.active = true;
                const dim = menus[i];
                this.$menuKeys[i] = dim.key;
                const def = dim.key === 'sort' ? '最新优先' : '全部';
                this.$filters[dim.key] = def;
                comp?.setItems(dim.options);
                comp?.showText(def);
            } else {
                node.active = false;
                this.$menuKeys[i] = '';
            }
        }
    }

    private onMenuSel(i: number, text: string) {
        const key = this.$menuKeys[i];
        if (!key) return;
        this.$filters[key] = text;
        this.paint();
    }

    private paint() {
        if (this.type == 1) this.paintItems();
        else this.paintMaterials();
    }

    // 把服务端道具按当前分类/品质/状态过滤，再按排序下拉重排；"最新优先"保持后端 bag_id DESC 原序
    private applyFilters(arr: any[]): any[] {
        const f = this.$filters;
        const out = arr.filter(it => {
            if (f.cat && f.cat !== '全部' && this.classify(it) !== f.cat) return false;
            if (f.quality && f.quality !== '全部' && (bagCrtl.QUALITY_NAMES[Number(it.quality)] || '') !== f.quality) return false;
            if (f.usable && f.usable !== '全部') {
                const usable = Number(it.itemType) !== 6;
                if (f.usable === '可使用' ? !usable : usable) return false;
            }
            return true;
        });
        if (f.sort === '数量多优先') out.sort((a, b) => Number(b.itemCount) - Number(a.itemCount));
        else if (f.sort === '名称排序') out.sort((a, b) => String(a.itemName || '').localeCompare(String(b.itemName || '')));
        return out;
    }

    // 归类：itemType=5 消耗道具；itemType=6 再按 itemId 细分 矿石(13-16)/宝石(区间)/其余为魂魄
    private classify(it: any): string {
        const t = Number(it.itemType);
        const id = Number(it.itemId);
        if (t === 5) return '消耗道具';
        if (t === 6) {
            if (id >= 13 && id <= 16) return '矿石';
            if (bagCrtl.GEM_RANGES.some(([a, b]) => id >= a && id <= b)) return '宝石';
            return '魂魄';
        }
        return '其他';
    }

    private paintItems() {
        if (!this.ContentNode || !this._itemPool) return;
        // 回收旧节点
        const childrens = [...this.ContentNode.children];
        for (const node of childrens) {
            const useBtn = node.getChildByName("use");
            const diuBtn = node.getChildByName("diu");
            if (useBtn) useBtn.off("click");
            if (diuBtn) diuBtn.off("click");
            this._itemPool.put(node);
        }
        for (const itemDetail of this.applyFilters(this.$items)) {
            const item = this._itemPool.get();
            if (!item) continue;
            const useBtn = item.getChildByName("use");
            if (itemDetail.itemType == 6) {
                if (useBtn) useBtn.active = false;
            } else {
                if (useBtn) {
                    useBtn.active = true;
                    useBtn.on("click", () => this.clickUseFun(itemDetail.itemId));
                }
            }
            const diuBtn = item.getChildByName("diu");
            if (diuBtn) diuBtn.on("click", () => this.clickDiuFun(itemDetail.itemId));
            const nameLab = item.getChildByName("name")?.getComponent(Label);
            const countLab = item.getChildByName("Count")?.getComponent(Label);
            const numLab = item.getChildByName("textbox_bg")?.getChildByName("num")?.getComponent(Label);
            if (nameLab) nameLab.string = itemDetail.itemName;
            if (countLab) countLab.string = itemDetail.description;
            if (numLab) numLab.string = itemDetail.itemCount;
            this.loadItemIcon(item, itemDetail.icon);
            this.ContentNode?.addChild(item);
        }
    }

    private paintMaterials() {
        if (!this.ContentNode2 || !this._charPool) return;
        const childrens = [...this.ContentNode2.children];
        for (const node of childrens) {
            node.off("click");
            this._charPool.put(node);
        }
        for (const character of this.applyFilters(this.$materials)) {
            const node = this._charPool.get();
            if (!node) continue;
            this.loadAvatarIcon(node, character.icon);
            const countNode = node.getChildByName("itemCount");
            if (countNode) {
                countNode.active = true;
                const lab = countNode.getComponent(Label);
                if (lab) lab.string = character.itemCount;
            }
            this.ContentNode2.addChild(node);
            node.on("click", () => this.hechen(character));
        }
    }

    public async hechen(character) {
        const hechenNode = this.node.getChildByName("hechen");
        if (!hechenNode) return;
        const ctrl = hechenNode.getComponent(HechenCtrl);
        if (!ctrl) return;
        await ctrl.render(character, () => {
            this.refresh2();
        });
    }

    goback2() {
        AudioMgr.inst.playOneShot("sound/other/click");
        if (this.rew3) this.rew3.active = false;
    }

    clickUseFun(itemId) {
        AudioMgr.inst.playOneShot("sound/other/click");
        // 四星自选石：不走 useBagItem，改为打开选卡面板由玩家自选一张 4 星卡
        if (itemId == bagCrtl.CHOICE_CARD4_ITEM_ID) {
            this.openChoiceCard4Select();
            return;
        }
        const config = getConfig();
        const token = getToken();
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
        fetch(config.ServerUrl.url + "useBagItem", options)
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok');
                return response.json();
            })
            .then(async data => {
                if (data.success == '1') {
                    // 后端改为 { rewards, user } 结构（与 receive 一致）：兼容旧结构 payload.user || payload
                    const payload = data.data || {};
                    const userInfo = payload.user || payload;
                    config.userData.gold = userInfo.gold;
                    config.userData.characters = userInfo.characterList;
                    localStorage.setItem("UserConfigData", JSON.stringify(config));
                    localStorage.setItem('Leave_EnergyNumber2', userInfo.tiliCount + "");
                    localStorage.setItem('LastGetTime1', userInfo.tiliCountTime + "");
                    localStorage.setItem('LastGetHuoliTime1', userInfo.huoliCountTime + "");
                    localStorage.setItem('Leave_EnergyHuoliNumber2', userInfo.huoliCount + "");
                    const rewards = payload.rewards;
                    if (rewards && rewards.length > 0) {
                        // 礼包类：弹出 Rewards 窗口直观展示发放内容（与礼包码领取一致）
                        const rewardsFab = await util.bundle.load("prefab/rewards", Prefab);
                        const rewardsNode = instantiate(rewardsFab);
                        this.node.parent.addChild(rewardsNode);
                        await rewardsNode.getComponent(Rewards).read(rewards);
                    } else {
                        // 修复：成功弹出成功提示，原来写反用了errorMsg
                        util.message.confirm({ message: "使用成功" });
                    }
                } else {
                    util.message.confirm({ message: data.errorMsg || "服务器异常" });
                }
                this.refresh();
            })
            .catch(error => {
                console.error("使用物品异常", error);
                util.message.confirm({ message: "网络异常" });
            });
    }

    // 使用四星自选石：拉取全部卡牌 → 过滤 4 星 → 打开选卡面板
    private async openChoiceCard4Select() {
        const config = getConfig();
        const token = getToken();
        const postData = { token: token, userId: config.userData.userId };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        try {
            const response = await fetch(config.ServerUrl.url + "allCardList", options);
            if (!response.ok) throw new Error('Network response was not ok');
            const data = await response.json();
            if (data.success != '1') {
                util.message.confirm({ message: data.errorMsg || "服务器异常" });
                return;
            }
            const allCards: CharacterStateCreate[] = data.data || [];
            // 排除女娲石（卡 id 100，合成用素材特殊卡，非可兑换英雄卡）
            const fourStars = allCards.filter(c => c.star == 4 && c.id != "100" && c.name != "女娲石");
            if (fourStars.length == 0) {
                util.message.confirm({ message: "暂无可兑换的四星卡牌" });
                return;
            }
            // SelectCardCtrl 是 bagCrtl 节点的子节点（非 Canvas 兄弟），直接从 this.node 取
            const selectNode = this.node.getChildByName("SelectCardCtrl");
            const ctrl = selectNode && selectNode.getComponent(SelectCardCtrl);
            if (!ctrl) {
                util.message.confirm({ message: "选卡面板未就绪" });
                return;
            }
            // 右侧“选择”按钮=直接兑换；左侧头像=只读弹出 CharacterDetail 供参考
            await ctrl.render(fourStars,
                async (c, n) => { n.active = false; await this.exchangeChoiceCard4(c.id); },
                async (c) => { await this.previewCardDetail(c); }
            );
        } catch (error) {
            console.error("加载四星卡池异常", error);
            util.message.confirm({ message: "网络异常，请重试" });
        }
    }

    // 头像点击：只读打开 CharacterDetail 供玩家参考，点其“返回”关闭（不触发兑换）
    private async previewCardDetail(c: CharacterStateCreate) {
        const detail = this.node.getChildByName("CharacterDetail");
        if (!detail) {
            util.message.confirm({ message: "当前界面无法查看卡牌详情" });
            return;
        }
        await this.openCardDetailReadonly(detail, c);
    }

    // 把长期复用的 Canvas/CharacterDetail 提到最上层只读展示，劫持其返回按钮，点返回即关闭并 resolve
    private openCardDetailReadonly(detail: Node, c: CharacterStateCreate): Promise<void> {
        return new Promise<void>((resolve) => {
            const origSibling = detail.getSiblingIndex();
            let done = false;
            const restore = () => {
                if (!detail.isValid) return;
                detail.active = false;
                detail.setSiblingIndex(origSibling);
            };
            const finish = () => {
                if (done) return;
                done = true;
                restore();
                resolve();
            };
            (async () => {
                detail.setSiblingIndex(detail.parent.children.length - 1);
                detail.active = true;
                try {
                    // 自选的卡尚未拥有：readOnly + 空装备源，避免把“我的”装备显示上去
                    await detail.getComponent(HeroCharacterDetail).setCharacter(c, { readOnly: true, equipments: [] });
                } catch (e) {
                    console.error("卡牌详情渲染失败", e);
                }
                const goBack = detail.getChildByName("GoBack");
                if (!goBack) { finish(); return; }
                const btn = goBack.getComponent(Button);
                const savedEvents = btn ? btn.clickEvents : null;
                if (btn) btn.clickEvents = [];
                const onBack = () => {
                    goBack.off(Node.EventType.TOUCH_END, onBack, this);
                    if (btn) btn.clickEvents = savedEvents;
                    finish();
                };
                goBack.on(Node.EventType.TOUCH_END, onBack, this);
            })();
        });
    }

    // 提交所选 4 星卡给后端 exchangeChoiceCard4（token.str=所选卡 id）
    private async exchangeChoiceCard4(chosenCardId: string) {
        const config = getConfig();
        const token = getToken();
        const postData = {
            token: token,
            userId: config.userData.userId,
            id: bagCrtl.CHOICE_CARD4_ITEM_ID + "",
            str: chosenCardId,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "exchangeChoiceCard4", options)
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok');
                return response.json();
            })
            .then(data => {
                if (data.success == '1') {
                    const userInfo = data.data;
                    config.userData.gold = userInfo.gold;
                    config.userData.characters = userInfo.characterList;
                    localStorage.setItem("UserConfigData", JSON.stringify(config));
                    util.message.confirm({ message: "兑换成功" });
                } else {
                    util.message.confirm({ message: data.errorMsg || "服务器异常" });
                }
                this.refresh();
            })
            .catch(error => {
                console.error("四星自选兑换异常", error);
                util.message.confirm({ message: "网络异常" });
            });
    }

    async clickDiuFun(itemId) {
        AudioMgr.inst.playOneShot("sound/other/click");
        // 二次确认：确定则整组直接丢弃
        const ok = await util.message.confirm({ message: "确定要丢弃该物品吗？丢弃后不可恢复。" });
        if (!ok) return;
        const config = getConfig();
        const token = getToken();
        const postData = {
            token: token,
            userId: config.userData.userId,
            id: itemId,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "discardBagItem", options)
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok');
                return response.json();
            })
            .then(data => {
                if (data.success == '1') {
                    util.message.confirm({ message: "已丢弃" });
                } else {
                    util.message.confirm({ message: data.errorMsg || "服务器异常" });
                }
                this.refresh();
            })
            .catch(error => {
                console.error("丢弃物品异常", error);
                util.message.confirm({ message: "网络异常" });
            });
    }

    async goBack() {
        AudioMgr.inst.playOneShot("sound/other/click");
        const close = await util.message.load();
        director.preloadScene("Home", () => {
            close();
            director.loadScene("Home");
        });
    }

    async zhanbao() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.zhan.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian/spriteFrame', SpriteFrame);
        this.find.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame);
        this.type = 1;
        if (this.rew) this.rew.active = true;
        if (this.rew2) this.rew2.active = false;
        this.applyMenuConfig();
        this.refresh();
    }

    async frineds() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.zhan.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame);
        this.find.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian/spriteFrame', SpriteFrame);
        this.type = 2;
        if (this.rew) this.rew.active = false;
        if (this.rew2) this.rew2.active = true;
        this.applyMenuConfig();
        this.refresh2();
    }

    onDestroy() {
        // 摘掉下拉筛选监听，防止场景切换后回调悬挂
        if (this.$menusBound) {
            this.$menus.forEach(n => { if (n && n.isValid) n.off('menu-selected'); });
            this.$menusBound = false;
        }
    }
}
