import { _decorator, Button, Component, director, EditBox, EventTouch, Label, Node, Prefab, Sprite, SpriteFrame, UITransform, Vec3 } from 'cc';
import { getConfig, getToken } from 'db://assets/script/common/config/config';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
const { ccclass, property } = _decorator;

@ccclass('ShopCtrl')
export class ShopCtrl extends Component {
    @property(Node)
    chongzhiNode: Node
    @property(Node)
    timeLabel: Node
    @property(Button)
    btnUpdate: Button
    @property(Node)
    storeImg
    shopUpdate: number
    @property(Node)
    zhan: Node
    @property(Node)
    find: Node
    @property(Node)
    gongx: Node
    @property(Node)
    itemDetail1: Node
    @property(Node)
    itemDetail2: Node
    @property(Node)
    itemDetail3: Node
    @property(Node)
    introduceBack: Node
    byItemDetail = null
    // 当前详情弹窗(byItemDetail)是否为功勋商城商品：buyBtn 据此分流到 buyStore2 / buyGongxunStore
    byIsGongxun = false
    // shuru 下的数量输入框(场景节点 numEdit)：点击 shuru 时显隐，输入结束回写 byNum
    $numEdit: EditBox = null
    timer = 0
    @property(Node)
    byNum: Node
    @property({ type: Node, tooltip: "任务列表" }) ContentNode: Node = null;
    @property({ type: Node, tooltip: "任务列表" }) ContentNode2: Node = null;
    @property({ type: Node, tooltip: "任务列表" }) ContentNode3: Node = null;
    initialized = false;
    isChongzhi = false
    start() {
        this.init("0")
        this.isChongzhi = false
        this.initNumInput()
        // this.init2()
    }

    // 绑定“点 shuru 直接输入数量”：省去按 pl/mu 左右加减
    initNumInput() {
        const shuru = this.introduceBack.getChildByName("shuru")
        if (!shuru) return
        const editNode = shuru.getChildByName("numEdit")
        this.$numEdit = editNode ? editNode.getComponent(EditBox) : null
        if (this.$numEdit) {
            this.$numEdit.inputMode = EditBox.InputMode.NUMERIC
            // 回车间与收起键盘都会结束编辑，commitNumInput 内有 active 防重
            editNode.on(EditBox.EventType.EDITING_DID_ENDED, this.commitNumInput, this)
            editNode.on(EditBox.EventType.EDITING_RETURN, this.commitNumInput, this)
        }
        shuru.on(Node.EventType.TOUCH_END, this.openNumInput, this)
    }

    // 点击 shuru：隐藏 num 文本，显示输入框并带入当前数量
    openNumInput() {
        AudioMgr.inst.playOneShot("sound/other/click");
        if (!this.$numEdit) return
        // 已是编辑态：再点在输入框上由 EditBox 自己拉起键盘，这里不重复处理
        if (this.$numEdit.node.active) return
        this.$numEdit.string = this.byNum.getComponent(Label).string
        this.byNum.active = false
        this.$numEdit.node.active = true
    }

    // 输入结束：校验后回写 byNum（非法/小于1 归正为 1，与 buyBtn 的数量校验口径一致）
    commitNumInput() {
        if (!this.$numEdit || !this.$numEdit.node.active) return
        const v = Math.floor(Number(this.$numEdit.string))
        this.byNum.getComponent(Label).string = (v >= 1 ? v : 1).toString()
        this.$numEdit.node.active = false
        this.byNum.active = true
    }

    // 打开/关闭弹窗时复位输入态，避免残留编辑框盖住数量文本
    resetNumInput() {
        this.byNum.active = true
        if (this.$numEdit) this.$numEdit.node.active = false
    }

    onEnable() {
        if (!this.initialized) {
            // 初始化代码
            this.initialized = true;
        } else {
            this.init("0")
        }

    }
    async update(deltaTime: number) {
        if (this.timer >= 50) {
            // 调用函数，传入目标时间戳1767383923000
            const result = this.checkTimeDifference(this.shopUpdate);
            // 打印结果（可根据需求自行处理结果）
            if (typeof result === 'number') {
                this.btnUpdate.interactable = false
                this.timeLabel.active = true
                let time = result
                let lable = this.timeLabel.getComponent(Label)
                let self = this
                self.storeImg.getComponent(Sprite).spriteFrame = null
                lable.string = this.formatTime(time) + "秒后可以刷新"
            } else {
                this.btnUpdate.interactable = true
                this.timeLabel.active = false
                this.storeImg.getComponent(Sprite).spriteFrame =
                    await util.bundle.load(`image/store/store_06/spriteFrame`, SpriteFrame)
            }
            // console.log("GetLeaveEnergyTime:", this.GetLeaveEnergyTime());
            this.timer = 0;
        }
        else {
            this.timer++;
        }

    }
    updateStoreData() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.init("1");
    }
    formatTime(remainingSeconds) {
        var minutes = Math.floor(remainingSeconds / 60); // 向下取整，获取准确分钟数
        var seconds = Math.floor(remainingSeconds % 60); // 向下取整，获取准确秒数
        // 秒数补零：不足两位时，前面加0
        var formattedSeconds = seconds < 10 ? '0' + seconds : seconds;
        return minutes + ":" + formattedSeconds;
    }
    checkTimeDifference(targetTimestamp: number): boolean | number {
        // 1. 定义30分钟对应的毫秒数：30分钟 = 30 * 60秒 * 1000毫秒/秒
        const thirtyMinutesMs = 30 * 60 * 1000;

        // 2. 获取当前时间的时间戳（毫秒级）
        const currentTimestamp = Date.now();

        // 3. 计算时间差值（绝对值，避免目标时间早于/晚于当前时间的异常）
        const timeDiffMs = Math.abs(targetTimestamp - currentTimestamp);

        // 4. 判断差值是否大于30分钟
        if (timeDiffMs > thirtyMinutesMs) {
            return true;
        } else {
            // 5. 未超过30分钟时，计算剩余毫秒数并转换为秒（向下取整，也可使用Math.round四舍五入）
            const remainingMs = thirtyMinutesMs - timeDiffMs;
            const remainingSeconds = Math.floor(remainingMs / 1000);
            return remainingSeconds;
        }
    }


    async chongzhi() {
        if (!this.isChongzhi) {
            const result = await util.message.confirm({
                message: "确定使用灵石重置限时商城吗?"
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
        fetch(config.ServerUrl.url + "chongzhi", options)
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
                    // let shopUpdate = map["shopUpdate"]
                    // this.shopUpdate = shopUpdate
                    let picked = map["picked"]
                    let redian = map["redian"]
                    let chongzhi = map["chongzhi"]
                    let userInfo = map["userInfo"]
                    config.userData.diamond = userInfo.diamond
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    this.chongzhiNode.getComponent(Label).string = chongzhi + "  (" + config.userData.diamond + ")"
                    let objArray = picked
                    for (let i = 0; i < objArray.length; i += 4) {
                        let item = nodePool.get()
                        const group = objArray.slice(i, i + 4);
                        const groupIndex = Math.floor(i / 4) + 1;
                        // 内层循环：遍历组内的每个元素
                        for (let j = 0; j < group.length; j++) {
                            const itemC = group[j];
                            let aa = item.getChildByName("arms").children[j];
                            // 热点角标 r：商品 itemId 等于用户 redian 时显示，否则隐藏
                            const rNode = aa.getChildByName("r")
                            if (rNode) {
                                rNode.active = (redian != null && itemC.itemId != null && Number(itemC.itemId) === Number(redian))
                            }
                            aa.getChildByName("sell").getChildByName("Background").getComponent(Sprite).spriteFrame =
                                await util.bundle.load(`image/store/store_10/spriteFrame`, SpriteFrame)
                            if (itemC.goldEdgePrice != 0) {
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = itemC.payPrice ?? itemC.goldEdgePrice
                                aa.getChildByName("sell").getChildByName("Background").getChildByName("icon_61").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/ui/icon_61/spriteFrame`, SpriteFrame)
                            } else {
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = itemC.payPrice ?? itemC.gemPrice
                                aa.getChildByName("sell").getChildByName("Background").getChildByName("icon_61").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/ui/icon_69/spriteFrame`, SpriteFrame)
                            }
                            // 折扣角标（后端已按折扣算好 payPrice）
                            this.applyDiscountTag(aa, itemC)
                            aa.getChildByName("sign").getChildByName("Label").getComponent(Label).string = itemC.itemName
                            // icon_61
                            aa.getComponent(Sprite).spriteFrame =
                                await util.bundle.load(`image/store/common_0${itemC.quality}/spriteFrame`, SpriteFrame)
                            if (itemC.type == 1) {
                                aa.getChildByName("th").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`game/texture/frames/hero/Header/${itemC.itemId}/spriteFrame`, SpriteFrame)
                            } else if (itemC.icon) {
                                // 非英雄类（含 type=6 材料/矿石）：使用 game_item_base 的 icon 渲染
                                aa.getChildByName("th").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(itemC.icon, SpriteFrame)
                            }
                            aa.getChildByName("sell").getChildByName("Background").on("click", () => { this.clickFun(itemC.id, aa) })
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

    init(str) {
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            str: str
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "getStore", options)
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
                    let redian = map["redian"]
                    let chongzhi = map["chongzhi"]
                    this.chongzhiNode.getComponent(Label).string = chongzhi + "  (" + config.userData.diamond + ")"
                    let objArray = picked
                    for (let i = 0; i < objArray.length; i += 4) {
                        let item = nodePool.get()
                        const group = objArray.slice(i, i + 4);
                        const groupIndex = Math.floor(i / 4) + 1;
                        // 内层循环：遍历组内的每个元素
                        for (let j = 0; j < group.length; j++) {
                            const itemC = group[j];
                            let aa = item.getChildByName("arms").children[j];
                            // 热点角标 r：商品 itemId 等于用户 redian 时显示，否则隐藏
                            const rNode = aa.getChildByName("r")
                            if (rNode) {
                                rNode.active = (redian != null && itemC.itemId != null && Number(itemC.itemId) === Number(redian))
                            }
                            aa.getChildByName("sell").getChildByName("Background").getComponent(Sprite).spriteFrame =
                                await util.bundle.load(`image/store/store_10/spriteFrame`, SpriteFrame)
                            if (itemC.goldEdgePrice != 0) {
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = itemC.payPrice ?? itemC.goldEdgePrice
                                aa.getChildByName("sell").getChildByName("Background").getChildByName("icon_61").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/ui/icon_61/spriteFrame`, SpriteFrame)
                            } else {
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = itemC.payPrice ?? itemC.gemPrice
                                aa.getChildByName("sell").getChildByName("Background").getChildByName("icon_61").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/ui/icon_69/spriteFrame`, SpriteFrame)
                            }
                            // 折扣角标（后端已按折扣算好 payPrice）
                            this.applyDiscountTag(aa, itemC)
                            aa.getChildByName("sign").getChildByName("Label").getComponent(Label).string = itemC.itemName
                            aa.getComponent(Sprite).spriteFrame =
                                await util.bundle.load(`image/store/common_0${itemC.quality}/spriteFrame`, SpriteFrame)
                            if (itemC.type == 1) {
                                aa.getChildByName("th").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`game/texture/frames/hero/Header/${itemC.itemId}/spriteFrame`, SpriteFrame)
                            } else if (itemC.icon) {
                                // 非英雄类（含 type=6 材料/矿石）：使用 game_item_base 的 icon 渲染
                                aa.getChildByName("th").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(itemC.icon, SpriteFrame)
                            }
                            if (itemC.isBuy == 1) {
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = false
                                aa.getChildByName("sell").getChildByName("Background")
                                    .getChildByName("Label").getComponent(Label).string = "已购买"
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Sprite).spriteFrame =
                                    await util.bundle.load(`image/store/store_12/spriteFrame`, SpriteFrame)
                            } else {
                                aa.getChildByName("sell").getChildByName("Background").getComponent(Button).interactable = true
                                aa.getChildByName("sell").getChildByName("Background").on("click", () => { this.clickFun(itemC.id, aa) })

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

    // 折扣角标：3折/5折/8折 三个节点互斥显示，原价（discount 为 0 或老记录里没有）时全部隐藏
    // 节点池复用，必须每次先把三个都置位，不能只置 active 的那一个
    applyDiscountTag(aa: Node, itemC: any) {
        const discount = Number(itemC.discount) || 0
        for (const name of ["3", "5", "8"]) {
            const tag = aa.getChildByName(name)
            if (tag) tag.active = discount == Number(name)
        }
    }

    // 显示所有的属性
    async showdetail(e: EventTouch, itemC: any, itemNode: Node) {
        console.log(itemC.itemName);
        const cc = e.getUILocation();
        const localPos = new Vec3(cc.x, cc.y, 0);
        const ui = this.node.getComponent(UITransform)!;
        const screenPos = ui.convertToNodeSpaceAR(localPos);
        await util.message.setDetail({ message: itemC.itemDesc, name: itemC.itemName, localPos: screenPos })
    }


    init2() {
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
        fetch(config.ServerUrl.url + "getStore2", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                let items = data.data
                this.byItemDetail = null
                console.log(111)
                const nodePool2 = util.resource.getNodePool(
                    await util.bundle.load("prefab/ff5", Prefab)
                )
                const childrens = [...this.ContentNode2.children]
                for (let i = 0; i < childrens.length; i++) {
                    const node = childrens[i];
                    node.getChildByName("buy").off("click")
                    nodePool2.put(node)
                }

                for (let i = 0; i < items.length; i++) {
                    let itemDetail = items[i]
                    let item = nodePool2.get()
                    console.log(222)
                    item.getChildByName("buy").on("click", () => { this.clickBuyFun(itemDetail) })
                    item.getChildByName("name").getComponent(Label).string = itemDetail.itemName
                    item.getChildByName("Count").getComponent(Label).string = itemDetail.description
                    item.getChildByName("price").getComponent(Label).string = itemDetail.gemPrice
                    // ff5 节点池与功勋商城(init3)共用，功勋商品会隐藏限购框，这里必须复位再赋值
                    item.getChildByName("textbox_bg").active = true
                    item.getChildByName("textbox_bg").getChildByName("num").getComponent(Label).string = "限购" + itemDetail.stock
                    item.getChildByName("yxjm_df_txk").children[0].getComponent(Sprite).spriteFrame =
                        await util.bundle.load(itemDetail.icon, SpriteFrame)
                    this.ContentNode2.addChild(item)
                    continue
                }
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );

    }

    init3() {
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
        // 功勋商城：商品与价格均由后端配置表 game_gongxun_shop 驱动，价格已下发在 price 字段
        fetch(config.ServerUrl.url + "getGongxunStore", options)
            .then(response => {
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success != '1') return
                // 后端现返回 {items, gongxun}：items 用于渲染，gongxun 为该用户当前剩余功勋
                let items = data.data.items || []
                config.userData.gongxun = data.data.gongxun || 0
                localStorage.setItem("UserConfigData", JSON.stringify(config))
                const nodePool3 = util.resource.getNodePool(
                    await util.bundle.load("prefab/ff7", Prefab)
                )
                const childrens = [...this.ContentNode3.children]
                for (let i = 0; i < childrens.length; i++) {
                    const node = childrens[i];
                    node.getChildByName("buy").off("click")
                    nodePool3.put(node)
                }
                for (let i = 0; i < items.length; i++) {
                    let itemDetail = items[i]
                    let item = nodePool3.get()
                    item.getChildByName("name").getComponent(Label).string = itemDetail.itemName
                    item.getChildByName("Count").getComponent(Label).string = itemDetail.description
                    // 价格取后端配置表 game_gongxun_shop 下发的 price，并附上用户剩余功勋
                    item.getChildByName("price").getComponent(Label).string =
                        itemDetail.price + " (剩余" + config.userData.gongxun + ")"
                    // 功勋商品无限购概念，隐藏限购框（ff5 节点池与好友商城共用，切回 init2 时会复位）
                    item.getChildByName("textbox_bg").active = false
                    item.getChildByName("yxjm_df_txk").children[0].getComponent(Sprite).spriteFrame =
                        await util.bundle.load(itemDetail.icon, SpriteFrame)
                    // 点击兑换：先打开数量弹窗，确认后由 buyBtn 分流到 gongxunBuy（支持数量调整）
                    item.getChildByName("buy").on("click", () => {
                        this.clickGongxunBuy(itemDetail)
                    })
                    this.ContentNode3.addChild(item)
                    continue
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            });
    }

    async clickBuyFun(itemDetail) {
        const config = getConfig()
        const token = getToken()
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack.active = true
        this.byItemDetail = itemDetail
        // 好友/钻石商城：buyBtn 走 buyStore2；数量复位为 1
        this.byIsGongxun = false
        this.byNum.getComponent(Label).string = "1"
        this.resetNumInput()
        this.introduceBack.getChildByName("name").getComponent(Label).string = itemDetail.itemName
        this.introduceBack.getChildByName("price").getComponent(Label).string = itemDetail.gemPrice + " (剩余" + config.userData.diamond + ")"
        this.introduceBack.getChildByName("yxjm_df_txk").getChildByName("header").getComponent(Sprite).spriteFrame =
            await util.bundle.load(itemDetail.icon, SpriteFrame)
    }

    // 功勋商城：点击兑换先打开与好友商城相同的数量弹窗(introduceBack)，确认后由 buyBtn 分流到 gongxunBuy
    async clickGongxunBuy(itemDetail) {
        const config = getConfig()
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack.active = true
        this.byItemDetail = itemDetail
        this.byIsGongxun = true
        this.byNum.getComponent(Label).string = "1"
        this.resetNumInput()
        this.introduceBack.getChildByName("name").getComponent(Label).string = itemDetail.itemName
        // 单价(功勋) + 当前剩余功勋
        this.introduceBack.getChildByName("price").getComponent(Label).string =
            itemDetail.price + " (剩余" + (config.userData.gongxun || 0) + ")"
        this.introduceBack.getChildByName("yxjm_df_txk").getChildByName("header").getComponent(Sprite).spriteFrame =
            await util.bundle.load(itemDetail.icon, SpriteFrame)
    }


    async buyBtn() {
        if (!this.byItemDetail) {
            return await util.message.prompt({ message: "请选择商品" })
        }
        var playerItemCount = Number(this.byNum.getComponent(Label).string)
        if (!playerItemCount || playerItemCount < 1) {
            return await util.message.prompt({ message: "请选择商品数量" })
        }
        // 功勋商城：数量弹窗确认后走兑换逻辑（消耗 单价×数量 功勋）
        if (this.byIsGongxun) {
            await this.gongxunBuy(this.byItemDetail, playerItemCount)
            return
        }
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            id: this.byItemDetail.itemId,
            str: playerItemCount
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "buyStore2", options)
            .then(response => {

                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    let userInfo = data.data;
                    config.userData.gold = userInfo.gold
                    config.userData.diamond = userInfo.diamond
                    config.userData.soul = userInfo.soul
                    config.userData.characters = userInfo.characterList
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    await util.message.prompt({ message: "购买成功" })
                    this.byItemDetail = null;
                    this.byNum.getComponent(Label).string = 1 + ""
                    this.introduceBack.active = false
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    cannleBtn() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack.active = false
        this.byItemDetail = null
        this.byIsGongxun = false
        this.resetNumInput()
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
        fetch(config.ServerUrl.url + "buyStore", options)
            .then(response => {

                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    let userInfo = data.data;
                    config.userData.gold = userInfo.gold
                    config.userData.diamond = userInfo.diamond
                    config.userData.soul = userInfo.soul
                    config.userData.characters = userInfo.characterList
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

    openBag() {
        AudioMgr.inst.playOneShot("sound/other/click");
        director.loadScene("BagCrtl")
    }

    async zhanbao() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.zhan.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian/spriteFrame', SpriteFrame)
        this.find.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.gongx.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.itemDetail2.active = false
        this.itemDetail1.active = true
        this.itemDetail3.active = false
        this.init("0")
    }
    async frineds() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.zhan.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.find.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian/spriteFrame', SpriteFrame)
        this.gongx.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.itemDetail1.active = false
        this.itemDetail2.active = true
        this.itemDetail3.active = false
        this.init2()
    }

    async gongxun() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.zhan.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.find.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian2/spriteFrame', SpriteFrame)
        this.gongx.getComponent(Sprite).spriteFrame = await util.bundle.load('image/button/lian/spriteFrame', SpriteFrame)
        this.itemDetail1.active = false
        this.itemDetail2.active = false
        this.itemDetail3.active = true
        this.init3()
    }

    // 功勋商城兑换：调用 buyGongxunStore（token.id 传 itemId、str 传数量），成功后关闭弹窗并刷新剩余功勋与列表
    async gongxunBuy(itemDetail, count: number = 1) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            id: itemDetail.itemId + "",
            str: (count && count >= 1 ? count : 1) + "",
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "buyGongxunStore", options)
            .then(response => response.json())
            .then(async data => {
                if (data.success == '1') {
                    // 后端返回最新用户信息(含 gongxun)，更新本地并重新拉取列表刷新“价格(剩余功勋)”
                    if (data.data && data.data.gongxun !== undefined) {
                        config.userData.gongxun = data.data.gongxun
                        localStorage.setItem("UserConfigData", JSON.stringify(config))
                    }
                    // 关闭数量弹窗并复位状态
                    this.introduceBack.active = false
                    this.byItemDetail = null
                    this.byIsGongxun = false
                    this.byNum.getComponent(Label).string = "1"
                    await util.message.prompt({ message: "兑换成功" })
                    this.init3()
                } else {
                    util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            });
    }

}





