import { _decorator, BlockInputEvents, Button, Color, Component, EditBox, find, Graphics, instantiate, Label, Mask, Node, Prefab, RichText, ScrollView, Sprite, SpriteFrame, UITransform } from 'cc';
import { chatCache, getConfig, getToken, stockConfig } from 'db://assets/script/common/config/config';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { FightMap } from '../../../Fight/Canvas/FightMap';
import { HomeCanvas } from '../../HomeCanvas';
import { ChannelType, ChatMsg, MsgContentType } from 'db://assets/script/common/config/ChatMsg';
import { MenuCtrl } from 'db://assets/script/prefab/MenuCtrl';
import { TradeCtrl } from '../TradeCtrl/TradeCtrl';
import { Showoff } from './Showoff';
import { Rewards } from '../../rewards/Rewards';
const { ccclass, property } = _decorator;

// 成交手续费比例（%，与后端 GameServiceServiceImpl.TRADE_FEE_RATE 同值）：买家照标价付款，卖家到手扣除此比例
const TRADE_FEE_RATE = 20

// 气泡尺寸参数：SpriteSplash 最大 550 宽，内边距左右各 26、上下各 20（字不贴气泡边）；条目根节点 600 宽，高 = 气泡高 + 名字栏 40
const BUBBLE_PAD_W = 52
const BUBBLE_PAD_H = 40
const BUBBLE_MAX_W = 550
const BUBBLE_MIN_W = 120
const BUBBLE_MIN_H = 76
// 气泡靠边时给头像让位：头像 56 圆图距条目边缘 12，气泡再从头像外侧留 10 间隙起排
const AVATAR_W = 56
const AVATAR_EDGE = 12
const AVATAR_GAP = 10
const BUBBLE_EDGE = AVATAR_EDGE + AVATAR_W + AVATAR_GAP
const ITEM_W = 600
const ITEM_TOP_H = 40

@ccclass('ChatCrtl')
export class ChatCrtl extends Component {
    @property(ScrollView)
    scrollView: ScrollView = null!;
    @property({ type: Node, tooltip: "任务列表" }) ContentNode: Node = null;
    @property({ type: Node, tooltip: "任务列表" }) ContentNode2: Node = null;
    timer = 100
    initialized = false;
    @property(EditBox)
    chatContent: EditBox;
    tuPuhenchenList = []
    // ===== 聊天内快捷面板（复用视频 ScrollView 做 视频/装备/卡牌/材料 分类选择） =====
    // 0视频 1装备 2卡牌 3材料
    $quickTab = 0
    // 四分类按钮容器 + 按钮节点（用于切换高亮）
    $quickBar: Node = null
    $quickBtns: Node[] = []
    // 材料出售弹框
    $matDialog: Node = null
    // 材料卡数据源缓存（bagItemList 返回带 icon/名称/数量 的背包道具，null 表示未拉）
    $matList: any[] = null
    // 材料限价区间：itemId -> {min,max}，来自 game_trade_price_config（tradeList 附带下发）；只有配了价的材料才可交易，null 表示未拉
    $priceCfg: { [k: string]: { min: number, max: number } } = null
    // 成交手续费比例（%），tradeList 下发（与后端 game_trade_config 同源），默认 TRADE_FEE_RATE
    $feeRate: number = TRADE_FEE_RATE
    // ===== 当前会话 =====
    // 同一个面板给世界频道和私聊共用，区别只在读哪个频道的数据、发给谁
    $channel: ChannelType = ChannelType.WORLD
    // 私聊对象ID，0 表示还没从好友菜单发起过
    $privateId = 0
    $privateName = ""
    // 底部三个页签按钮只绑一次
    channelBtnInited = false
    // 渲染短路键：会话+消息签名没变就不重建列表（见 renderList）
    $lastRenderKey = ""
    $lastSessionKey = ""
    // 本次会话内已领过的红包 id（存 extData）：只用于把红包条置灰，真防重靠服务端唯一键
    claimedHongbaos: Set<string> = new Set()
    // 头像 SpriteFrame 按路径缓存：同一批人反复发消息只回源一次 bundle
    static $headerFrames = new Map<string, SpriteFrame>()
    // 带尾巴气泡底图（左尾=对方/右尾=自己），加载一次全局共用
    static $bubbleL: SpriteFrame = null
    static $bubbleR: SpriteFrame = null
    start() {
        // 升级前的本地缓存没带服务器/账号归属，里面混着别的服的消息，先清掉免得被本地兜底渲染出来
        chatCache.clearLegacy()
        this.bindChannelButtons()
        this.refresh()
    }
    onEnable() {
        this.bindChannelButtons()
        if (!this.initialized) {
            // 初始化代码
            this.initialized = true;
        } else {
            // 重新打开面板：会话状态不重置（从好友菜单直接进来要停在刚才那个人的私聊上），
            // 把 timer 顶满，让下一帧的 update 立刻拉一次并渲染
            this.timer = 50
            this.refresh()
        }

    }


    async update(deltaTime: number) {
        if (this.timer >= 50) {
            this.timer = 0;
            // 聊天数据不再搭 isTrue 的顺风车：面板开着才轮询独立接口（节点 inactive 时引擎不会跑到这儿）
            await this.pollChatMsg();
            await this.renderList();
        }
        else {
            this.timer++;
        }

    }

    /**
     * 聊天轮询：世界频道恒拉，处在私聊会话时带上对方ID一并拿该会话消息
     */
    private pollChatMsg() {
        const config = getConfig()
        const postData: any = {
            token: getToken(),
            userId: config.userData.userId,
        };
        if (this.$channel == ChannelType.PRIVATE && this.$privateId) {
            postData.id = this.$privateId + ''
        }
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        return fetch(config.ServerUrl.url + "chatMsgList", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                if (data.success != '1' || !data.data) return
                // 服务端按“新在前”下发（saveChatMsg 是 leftPush），saveToLocals 逐条 unshift 后正好落成本地的时间正序
                const world = data.data["world"]
                if (world) chatCache.saveToLocals(world)
                const privite = data.data["private"]
                if (privite) chatCache.saveToLocals(privite)
            })
            .catch(error => {
                // 轮询失败不提示，本地缓存接着显示
            });
    }

    /**
     * 拉与某人的私聊历史：进会话时补一次，接口失败不阻塞（本地缓存照旧显示）
     */
    private fetchPrivateMsgs() {
        if (!this.$privateId) return Promise.resolve()
        const config = getConfig()
        const postData = {
            token: getToken(),
            userId: config.userData.userId,
            id: this.$privateId + '',
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        return fetch(config.ServerUrl.url + "privateMsgList", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                if (data.success == '1' && data.data && data.data["msgs"]) {
                    chatCache.saveToLocals(data.data["msgs"])
                }
            })
            .catch(error => {
            });
    }

    /**
     * 按当前会话渲染消息列表
     */
    private async renderList() {
        const config = getConfig()
        // 世界频道时 getStorageKey 会忽略 targetId，私聊时按 $privateId 取会话
        const messageDetails = chatCache.getAllLocalList(this.$channel, this.$privateId);
        // 渲染短路：签名没变直接返回。轮询每 0.8 秒全量回收重建会让内容高度
        // 在帧内塌缩又撑开，ScrollView 被钉住后弹性回弹，就是进面板时上下跳的原因
        const lastMsg = messageDetails[messageDetails.length - 1]
        const sessionKey = `${this.$channel}|${this.$privateId}`
        const renderKey = `${sessionKey}|${messageDetails.length}|${lastMsg?.msgId ?? ""}|${lastMsg?.sendTime ?? ""}`
        if (renderKey == this.$lastRenderKey && this.ContentNode.children.length == messageDetails.length) return
        // 切会话必定跟到底；同会话只在原本停底部时才跟，翻看历史不被打断
        const forceBottom = sessionKey != this.$lastSessionKey
        this.$lastSessionKey = sessionKey
        this.$lastRenderKey = renderKey
        const nodePool = util.resource.getNodePool(
            await util.bundle.load("prefab/chatDetail", Prefab)
        )
        if (!ChatCrtl.$bubbleL) {
            ChatCrtl.$bubbleL = await util.bundle.load("image/ui/chatBubbleL/spriteFrame", SpriteFrame)
            ChatCrtl.$bubbleR = await util.bundle.load("image/ui/chatBubbleR/spriteFrame", SpriteFrame)
        }
        const childrens = [...this.ContentNode.children]
        for (let i = 0; i < childrens.length; i++) {
            const node = childrens[i];
            node.off("click")
            node.getChildByName("top").getChildByName("name").off(Node.EventType.TOUCH_END)
            // 头像是动态建的子节点，池复用时也要解绑，不然残留上一位发送者的菜单回调
            node.getChildByName("header")?.off(Node.EventType.TOUCH_END)
            node.getComponent(Button).interactable = true
            nodePool.put(node)
        }
        let prevSenderId: number = null
        for (let i = 0; i < messageDetails.length; i++) {
            let messageDetail = messageDetails[i]
            let item = nodePool.get()
            const ct = messageDetail.contentType ?? MsgContentType.TEXT
            const isSystem = ct == MsgContentType.SYSTEM || ct == MsgContentType.HONGBAO
            // 点击按消息类型路由：录像回放/领红包/晒物详情/跳交易广场；纯文本不可点
            const btn = item.getComponent(Button)
            btn.interactable = ct != MsgContentType.TEXT
            switch (ct) {
                case MsgContentType.VOICE:
                    item.on("click", () => { this.clickFun2(messageDetail.itemId) })
                    break
                case MsgContentType.HONGBAO:
                    item.on("click", () => { this.clickHongbao(messageDetail) })
                    break
                case MsgContentType.SHOW_EQUIP:
                case MsgContentType.SHOW_HERO:
                    item.on("click", () => { this.showSnapshot(messageDetail) })
                    break
                case MsgContentType.TRADE_AD:
                    item.on("click", () => { this.openTradeAt(messageDetail.extData) })
                    break
            }
            const isMine = config.userData.userId == messageDetail.senderId
            // 气泡染色+尾巴方向：自己饱和绿右尾、对方白左尾（气泡底图是白图，color 直接当染色用）；type/type2 老尾巴图已在预制体里退役
            // 系统类消息恒走对方侧（左尾）：金底播报/红底红包/紫底交易广告
            const splash = item.getChildByName("conenct").getChildByName("SpriteSplash").getComponent(Sprite)
            splash.spriteFrame = isMine ? ChatCrtl.$bubbleR : ChatCrtl.$bubbleL
            let bubbleColor = isMine ? "#BDF29B" : "#FFFFFF"
            if (ct == MsgContentType.SYSTEM) bubbleColor = "#FFF3D6"
            else if (ct == MsgContentType.HONGBAO) bubbleColor = "#FDE3E1"
            else if (ct == MsgContentType.TRADE_AD) bubbleColor = "#EAE0F5"
            splash.color = new Color().fromHEX(bubbleColor);
            const top = item.getChildByName("top")
            const nameNode = top.getChildByName("name")
            const timeNode = top.getChildByName("time")
            // 同一人连发合并：隐名字栏，条目高度收到气泡高，Layout 自动堆紧
            const compact = messageDetail.senderId == prevSenderId
            prevSenderId = messageDetail.senderId
            top.active = !compact
            // 自己发的名字栏镜像：名字靠右、时间靠左，对方反之；
            // 节点池全局复用，两个分支都显式设锚点/位置/对齐，不依赖回收复位
            const nameUT = nameNode.getComponent(UITransform)
            const nameLabel = nameNode.getComponent(Label)
            const timeUT = timeNode.getComponent(UITransform)
            const timeLabel = timeNode.getComponent(Label)
            if (isMine) {
                nameUT.setAnchorPoint(1, 0.5)
                nameNode.setPosition(279.67, 0, 0)
                nameLabel.horizontalAlign = Label.HorizontalAlign.RIGHT
                timeUT.setAnchorPoint(0, 0.5)
                timeLabel.horizontalAlign = Label.HorizontalAlign.LEFT
            } else {
                nameUT.setAnchorPoint(0, 0.5)
                nameNode.setPosition(-279.67, 0, 0)
                nameLabel.horizontalAlign = Label.HorizontalAlign.LEFT
                timeUT.setAnchorPoint(0, 0.5)
                timeLabel.horizontalAlign = Label.HorizontalAlign.LEFT
            }
            // 世界频道带战力：只对有 senderPower 的消息显（老消息没存过这个字段，显“战力：0”反而像 bug），
            // 私聊只看名字；系统消息固定金名“系统”不显战力；两分支都显式设 color 防节点池脏状态
            if (isSystem) {
                nameLabel.string = "系统"
                nameLabel.color = new Color().fromHEX("#B8860B")
            } else {
                nameLabel.string = this.$channel == ChannelType.WORLD && messageDetail.senderPower != null
                    ? `${messageDetail.senderName}（战力：${messageDetail.senderPower}）`
                    : (messageDetail.senderName || "")
                nameLabel.color = new Color().fromHEX("#FFFFFF")
            }
            timeLabel.string = this.formatSendTime(messageDetail.sendTime)
            // 时间紧跟名字而不是钉在对侧：Label 是 SHRINK 模式，盒宽恒为预制体的 350 不随文字收缩，
            // 引擎也没公开测宽（measureText 在 3.8.6 不存在），只能按字号估宽；
            // 对方在名字右侧、自己在名字左侧，14px 间隙吸收估算误差
            const nameTextW = this.estimateTextWidth(nameLabel.string, nameLabel.fontSize)
            if (isMine) {
                const timeTextW = this.estimateTextWidth(timeLabel.string, timeLabel.fontSize)
                timeNode.setPosition(279.67 - nameTextW - 14 - timeTextW, 0, 0)
            } else {
                timeNode.setPosition(-279.67 + nameTextW + 14, 0, 0)
            }
            // 点发送者名字弹操作菜单（私聊/加好友/切磋/查看）；自己的名字不响应，系统消息没战队可看不绑；
            // 挡掉冒泡，避免误触整行的“播放录像”
            nameNode.off(Node.EventType.TOUCH_END)
            if (!isSystem) {
                nameNode.on(Node.EventType.TOUCH_END, (event) => {
                    event.propagationStopped = true
                    if (isMine) return
                    AudioMgr.inst.playOneShot("sound/other/click");
                    MenuCtrl.open(
                        { userId: messageDetail.senderId, nickname: messageDetail.senderName },
                        find('Canvas'),
                        event.getUILocation(),
                        { mode: 'chat' }
                    )
                })
            }
            // 头像：读发送时存进消息的 senderImg，方图用 Mask 裁圆；老消息没这字段就整体隐藏
            // （位置仍按带头像布局预留，对齐不乱）；两分支都显式设 active 防节点池脏状态
            const header = this.ensureHeader(item)
            const hasHeader = !!messageDetail.senderImg
            header.active = hasHeader
            if (hasHeader) {
                header.getChildByName("icon").getComponent(Sprite).spriteFrame =
                    await this.loadHeaderFrame(messageDetail.senderImg)
                // 点头像弹和名字同一套菜单；自己的不响应，挡冒泡防误触录像
                header.off(Node.EventType.TOUCH_END)
                header.on(Node.EventType.TOUCH_END, (event) => {
                    event.propagationStopped = true
                    if (isMine) return
                    AudioMgr.inst.playOneShot("sound/other/click");
                    MenuCtrl.open(
                        { userId: messageDetail.senderId, nickname: messageDetail.senderName },
                        find('Canvas'),
                        event.getUILocation(),
                        { mode: 'chat' }
                    )
                })
            }
            let content = null;
            // 橙色只留给可点的装备/录像分享（contentType==2），普通文本用深灰，浅底气泡上不再满屏橙；
            // 系统类/晒物/广告文案发送端已拼好带色富文本，这里按类型包引导行
            if (ct == MsgContentType.SYSTEM) {
                content = `<color=#7A5C00>${messageDetail.content}</color>`
            } else if (ct == MsgContentType.HONGBAO) {
                // 本地已领集合只影响显隐样式，服务端唯一键才是真防重
                const claimed = messageDetail.extData && this.claimedHongbaos.has(messageDetail.extData)
                content = claimed
                    ? `<color=#999999>${messageDetail.content}<br/>红包已领取</color>`
                    : `<color=#C0392B>${messageDetail.content}</color><br/><color=#B8860B>[红包] 点击领取</color>`
            } else if (ct == MsgContentType.TRADE_AD) {
                content = `${messageDetail.content}<br/><color=#7D3C98>点击前往交易广场</color>`
            } else if (ct == MsgContentType.SHOW_EQUIP || ct == MsgContentType.SHOW_HERO) {
                // 晒物简化：正文就是染色名（发送端已按星级包好 <color>），点击整条进详情，不再拼引导行
                content = messageDetail.content
            } else {
                content = ct == MsgContentType.VOICE
                    ? `<color=#E36F1A>${messageDetail.content}</color>`
                    : `<color=#3A3A3A>${messageDetail.content}</color>`
            }
            // 先入树再排版：RichText._updateRichText 对不在激活层里的节点直接 return，
            // 池外设 string 不会排版，_linesWidth 拿不到自然宽度，气泡只能回退成占满内宽
            this.ContentNode.addChild(item)
            this.resizeBubble(item, content, compact, isMine)
            continue
        }
        // 原本停在底部或刚切会话才瞬移到底；翻看历史不自动跳转
        const stayBottom = this.isScrollAtBottom();
        this.scheduleOnce(() => {
            if (stayBottom || forceBottom) {
                this.scrollView.scrollToBottom(0);
            }
        }, 0);
    }

    /**
     * 气泡随内容撑开：RichText 赋完 string 后同步排版，从 _linesWidth 取实际行数和最宽一行
     * 宽度因为设了 maxWidth 恒等于文本盒宽，拿不到自然宽度，只能自己从最宽一行 _linesWidth 里取；
     * 高度用行数 × lineHeight 而不是 rtUT.height（rtUT.height 会在换行时多算一行，导致气泡底部空行）；
     * 前提是条目已 addChild 入树（见 renderList），池外赋值引擎不排版
     */
    private resizeBubble(item: Node, content: string, compact: boolean, isMine: boolean) {
        const conenct = item.getChildByName("conenct")
        const splashNode = conenct?.getChildByName("SpriteSplash")
        const rtNode = splashNode?.getChildByName("RichText")
        const richText = rtNode?.getComponent(RichText)
        if (!conenct || !splashNode || !rtNode || !richText) return
        // 换行宽度压到气泡内宽：留足边距后提前换行，测量偏差也不会把字顶出边框（预制体里的 520 比内宽还宽）
        richText.maxWidth = BUBBLE_MAX_W - BUBBLE_PAD_W
        // 两行消息行距太挤：行高在字号基础上加固定间距（气泡高度会随 rtUT.height 自动撑开）
        richText.lineHeight = (richText.fontSize || 25) + 10
        richText.string = content
        const rtUT = rtNode.getComponent(UITransform)
        const lines: number[] = (richText as any)._linesWidth || []
        const textW = lines.length ? Math.max(...lines) : rtUT.width
        // 高度按实际排版行数算，不用 rtUT.height：RichText 在长行换行时会把节点高度多算一整行（lineHeight），
        // 而文字从盒顶往下排，直接用 rtUT.height 会让气泡底部凭空多出一行空白（月亮石碎片/青铜矿这类长行消息尤其明显）
        const textH = (lines.length || 1) * richText.lineHeight
        const w = Math.min(Math.max(textW + BUBBLE_PAD_W, BUBBLE_MIN_W), BUBBLE_MAX_W)
        const h = Math.max(textH + BUBBLE_PAD_H, BUBBLE_MIN_H)
        splashNode.getComponent(UITransform).setContentSize(w, h)
        // RichText 文本盒宽度恒等于 maxWidth，锚点 x=0，文字从节点位置起排，
        // 气泡收窄时把节点推到气泡左内沿，文字才不会探出气泡；
        // 锚点 y 显式设 0.5：文本盒以节点为中心上下对称，气泡高度=text高+上下边距，内容天然垂直居中（节点池复用时不依赖预制体值）
        rtUT.setAnchorPoint(0, 0.5)
        rtNode.setPosition(-(w - BUBBLE_PAD_W) / 2, 0, 0)
        // 靠边对齐：对方气泡贴左、自己的贴右（名字栏已同步镜像，两者边缘对齐）
        const sideX = (isMine ? 1 : -1) * (ITEM_W / 2 - BUBBLE_EDGE - w / 2)
        // 头像和气泡同侧靠边，垂直对齐气泡中线（conenct 的 y 就是气泡中心：普通行 -15、合并行 0）
        const header = item.getChildByName("header")
        if (header) header.setPosition((isMine ? 1 : -1) * (ITEM_W / 2 - AVATAR_EDGE - AVATAR_W / 2), compact ? 0 : -15, 0)
        // 条目高度：普通行 = 气泡高 + 名字栏，合并行只有气泡高；Content 上的 cc.Layout 会自动按新高度往下堆
        if (compact) {
            item.getComponent(UITransform).setContentSize(ITEM_W, h)
            conenct.setPosition(sideX, 0, 0)
        } else {
            item.getComponent(UITransform).setContentSize(ITEM_W, h + ITEM_TOP_H)
            // conenct 显式回 y=-15（预制体默认值）：合并行会把它推到 0，节点池复用时必须两分支都设
            conenct.setPosition(sideX, -15, 0)
            // conenct 在 y=-15 时，气泡上方正好留 35 给名字栏、下方留 5；名字栏中线在气泡顶上方一半处
            const top = item.getChildByName("top")
            if (top) top.setPosition(0, h / 2, 0)
        }
    }

    /**
     * chatDetail 预制体里没有头像节点，首次用时动态建好并留在条目节点上，池复用时直接取；
     * 外层 header 挂椭圆 Mask 把方图裁圆，内层 icon 的 Sprite 用 CUSTOM 尺寸模式防止换图时框被撑回贴图尺寸
     */
    private ensureHeader(item: Node): Node {
        let header = item.getChildByName("header")
        if (header) return header
        header = new Node("header")
        // layer 跟名字标签对齐，不然 UI 相机不渲染
        header.layer = item.getChildByName("top").getChildByName("name").layer
        item.addChild(header)
        header.addComponent(UITransform).setContentSize(AVATAR_W, AVATAR_W)
        header.addComponent(Mask).type = Mask.Type.GRAPHICS_ELLIPSE
        const icon = new Node("icon")
        icon.layer = header.layer
        header.addChild(icon)
        icon.addComponent(UITransform).setContentSize(AVATAR_W, AVATAR_W)
        const sprite = icon.addComponent(Sprite)
        sprite.sizeMode = Sprite.SizeMode.CUSTOM
        return header
    }

    /** 按路径取头像 SpriteFrame 并缓存；失败返回 null，icon 空白但不炸渲染 */
    private async loadHeaderFrame(path: string): Promise<SpriteFrame> {
        let frame = ChatCrtl.$headerFrames.get(path)
        if (!frame) {
            try {
                frame = await util.bundle.load(path, SpriteFrame)
            } catch {
                frame = null
            }
            if (frame) ChatCrtl.$headerFrames.set(path, frame)
        }
        return frame
    }

    /**
     * 按字号估算文本宽度：CJK 全角字符算 1 个字宽，其余半角算 0.55 个字宽；
     * SHRINK 模式的 Label 盒宽不随文字变、引擎也没公开测宽 API，只用于名字栏时间紧跟定位
     */
    private estimateTextWidth(str: string, fontSize: number): number {
        if (!str) return 0
        let w = 0
        for (const ch of str) {
            w += (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1 : 0.55) * fontSize
        }
        return w
    }

    /**
     * 时间短显：服务器格式 yyyy-MM-dd HH:mm；今天只显 HH:mm，更早显 MM-dd HH:mm，识别不了的格式原样显示。
     * 世界频道 Redis 滚动保留跨版本消息，sendTime 可能是字符串/数字时间戳/Date，统一兜底避免 .match 崩。
     */
    private formatSendTime(sendTime: any): string {
        if (sendTime == null || sendTime === "") return ""
        const pad = (n: number) => n.toString().padStart(2, "0")
        // 走日期对象短显（数字时间戳 / Date / 纯数字串）
        const shortOfDate = (date: Date): string => {
            if (!date || isNaN(date.getTime())) return String(sendTime)
            const now = new Date()
            const hhmm = `${pad(date.getHours())}:${pad(date.getMinutes())}`
            const isToday = date.getFullYear() === now.getFullYear()
                && date.getMonth() === now.getMonth()
                && date.getDate() === now.getDate()
            return isToday ? hhmm : `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${hhmm}`
        }
        if (typeof sendTime === "number") return shortOfDate(new Date(sendTime))
        if (sendTime instanceof Date) return shortOfDate(sendTime)
        const s = String(sendTime)
        const m = s.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}:\d{2})/)
        if (m) {
            // 服务器只给到分钟，直接用字段比较是否今天，避开 new Date 解析的时区差异
            const now = new Date()
            const isToday = +m[1] === now.getFullYear() && m[2] === pad(now.getMonth() + 1) && m[3] === pad(now.getDate())
            return isToday ? m[4] : `${m[2]}-${m[3]} ${m[4]}`
        }
        // 数字串当时间戳兜底；其它格式（如本地回显的 toLocaleString）原样显示
        if (/^\d+$/.test(s)) return shortOfDate(new Date(parseInt(s, 10)))
        return s
    }
    // 判断滚动视图是否已经在最底部
    private isScrollAtBottom(): boolean {
        const maxY = this.scrollView.getMaxScrollOffset().y;
        const curY = this.scrollView.getScrollOffset().y;
        // 误差5像素内视为底部
        return Math.abs(curY - maxY) < 5;
    }

    refresh() {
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
        fetch(config.ServerUrl.url + "videoList", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                this.tuPuhenchenList = data.data
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    chatMsgSave() {
        const chatContent = this.chatContent.string;
        if (!chatContent) {
            util.message.prompt({ message: "请输入传音内容" })
            return;
        }
        this.sendMsg({
            content: chatContent,
            contentType: MsgContentType.TEXT,
            itemId: 0,
        })
    }

    /**
     * 按当前会话组装并发送：发给谁、进哪个频道全看 $channel / $privateId
     */
    private sendMsg(msg: { content: string, contentType: MsgContentType, itemId: number, then?: () => void }) {
        if (this.$channel == ChannelType.PRIVATE && !this.$privateId) {
            util.message.prompt({ message: "请先从好友菜单发起私聊" })
            return
        }
        const config = getConfig()
        const chatMsg: ChatMsg = {
            channelType: this.$channel,
            content: msg.content,
            contentType: msg.contentType,
            senderId: config.userData.userId,
            senderName: config.userData.nickname,
            // 私聊收件人是对方，世界频道固定 0
            targetId: this.$channel == ChannelType.PRIVATE ? this.$privateId : 0,
            msgId: Date.now(),
            sendTime: new Date().toLocaleString(),
            itemId: msg.itemId,
            // 发送时的战力，别人在世界频道看得到
            senderPower: this.myPower(),
            // 发送时的头像路径，气泡旁头像用
            senderImg: config.userData.gameImg || "",
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(chatMsg),
        };
        fetch(config.ServerUrl.url + "chatMsgSave", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(data => {
                this.chatContent.string = ""
                if (data.success != '1') {
                    util.message.prompt({ message: data.errorMsg || "发送失败" })
                    return
                }
                msg.then?.()
                // 本地先回显，下一轮 chatMsgList 会拿同 msgId 的服务端版本（敏感词过滤后的文本）把它顶掉
                chatCache.saveChatItem2(chatMsg)
                this.timer = 50
            })
            .catch(error => {
                util.message.prompt({ message: "网络异常，发送失败" })
            }
            );
    }

    async clickFun2(id) {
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

    /** 领红包：extData 是红包池 id，成功后弹 Rewards 并本地置灰（真防重靠服务端唯一键） */
    private clickHongbao(msg: ChatMsg) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const hongbaoId = msg.extData
        if (!hongbaoId) {
            return
        }
        if (this.claimedHongbaos.has(hongbaoId)) {
            util.message.prompt({ message: "你已经领过这个红包了" })
            return
        }
        const postData = {
            token: token,
            userId: config.userData.userId,
            id: hongbaoId,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "hongbaoReceive", options)
            .then(response => response.json())
            .then(async data => {
                if (data.success == '1') {
                    const map = data.data;
                    const userInfo = map['user'];
                    const rewards = map['rewards'];
                    if (userInfo) {
                        config.userData.diamond = userInfo.diamond
                        localStorage.setItem("UserConfigData", JSON.stringify(config))
                    }
                    this.claimedHongbaos.add(hongbaoId)
                    if (rewards && rewards.length > 0) {
                        const rewardsFab = await util.bundle.load("prefab/rewards", Prefab)
                        const rewardsNode = instantiate(rewardsFab)
                        this.node.parent.addChild(rewardsNode)
                        await rewardsNode.getComponent(Rewards).read(rewards)
                    }
                    // 强制重渲染把红包条置灰（renderKey 短路需手动失效）
                    this.$lastRenderKey = ""
                    this.renderList()
                } else {
                    // 已领过顺手本地置灰；已抢完/已过期只提示
                    if (data.errorMsg && data.errorMsg.indexOf("领过") >= 0) {
                        this.claimedHongbaos.add(hongbaoId)
                        this.$lastRenderKey = ""
                        this.renderList()
                    }
                    util.message.prompt({ message: data.errorMsg || "手慢了，红包已被抢完" })
                }
            })
            .catch(() => {
                util.message.prompt({ message: "网络异常，领取失败" })
            });
    }

    /** 晒物详情弹窗：读 extData 快照，代码搭节点展示（快照语义，历史消息看当时数据） */
    private showSnapshot(msg: ChatMsg) {
        AudioMgr.inst.playOneShot("sound/other/click");
        if (!msg.extData) {
            util.message.prompt({ message: "该消息没有快照数据" })
            return
        }
        let snap = null
        try {
            snap = JSON.parse(msg.extData)
        } catch {
            util.message.prompt({ message: "快照解析失败" })
            return
        }
        Showoff.open(snap, msg.senderName, msg.senderPower)
    }

    /** 交易广告点击：打开交易广场并按 orderId 定位高亮该挂单 */
    private openTradeAt(extData?: string) {
        AudioMgr.inst.playOneShot("sound/other/click");
        let orderId = 0
        let itemType = 1
        if (extData) {
            try {
                const obj = JSON.parse(extData)
                orderId = Number(obj.orderId) || 0
                itemType = Number(obj.itemType) || 1
            } catch { }
        }
        // item_type(1装备/2材料/3英雄) → 页签下标(0/1/2)
        const tab = itemType >= 1 && itemType <= 3 ? itemType - 1 : 0
        TradeCtrl.open(tab, orderId)
    }

    public async openOther() {
        AudioMgr.inst.playOneShot("sound/other/click");
        const sv = this.node.getChildByName("ScrollView")
        if (!sv) return
        sv.active = !sv.active
        if (this.$quickBar && this.$quickBar.isValid) this.$quickBar.active = sv.active
        if (sv.active) {
            this.ensureQuickBar(sv)
            await this.renderQuick()
        }
    }

    /** 懒建四分类按钮行，挂在 ScrollView 上方一行；几何从 ScrollView 运行时读取，不硬编码场景坐标 */
    private ensureQuickBar(sv: Node) {
        if (this.$quickBar && this.$quickBar.isValid) { this.highlightQuickTab(); return }
        const svUT = sv.getComponent(UITransform)
        const leftX = sv.position.x
        const w = svUT.width
        // anchor y=0.5 时顶边 = pos.y + height*(1-anchorY)
        const topY = sv.position.y + svUT.height * (1 - svUT.anchorY)
        const bar = new Node("quickBar")
        bar.parent = this.node
        bar.layer = this.node.layer
        bar.addComponent(UITransform).setContentSize(w, 64)
        // 容器 anchor 0.5：中心落在 ScrollView 水平中点、上方 45px
        bar.setPosition(leftX + w / 2, topY + 46, 0)
        bar.setSiblingIndex(this.node.children.length - 1)
        this.$quickBar = bar
        this.$quickBtns = []
        const names = ["视频", "装备", "卡牌", "材料"]
        const bw = w / names.length
        for (let i = 0; i < names.length; i++) {
            const b = new Node("qb_" + i)
            b.parent = bar
            b.layer = bar.layer
            const but = b.addComponent(UITransform)
            but.setContentSize(bw - 10, 60)
            b.setPosition(-w / 2 + bw * (i + 0.5), 0, 0)
            b.addComponent(Graphics)
            const lb = new Node("lb")
            lb.parent = b
            lb.layer = b.layer
            lb.addComponent(UITransform).setContentSize(bw - 10, 60)
            const l = lb.addComponent(Label)
            l.fontSize = 26
            l.lineHeight = 30
            l.color = new Color().fromHEX("#FFFFFF")
            l.string = names[i]
            l.horizontalAlign = Label.HorizontalAlign.CENTER
            l.verticalAlign = Label.VerticalAlign.CENTER
            const btn = b.addComponent(Button)
            btn.transition = Button.Transition.SCALE
            btn.zoomScale = 0.92
            b.on("click", () => this.setQuickTab(i))
            this.$quickBtns.push(b)
        }
        this.highlightQuickTab()
    }

    /** 选中分类高亮（金色），其余暗底 */
    private highlightQuickTab() {
        for (let i = 0; i < this.$quickBtns.length; i++) {
            const b = this.$quickBtns[i]
            if (!b || !b.isValid) continue
            const g = b.getComponent(Graphics)
            const ut = b.getComponent(UITransform)
            g.clear()
            g.fillColor = new Color().fromHEX(i == this.$quickTab ? "#C9A227" : "#4A4560")
            g.roundRect(-ut.width / 2, -ut.height / 2, ut.width, ut.height, 10)
            g.fill()
        }
    }

    private setQuickTab(i: number) {
        AudioMgr.inst.playOneShot("sound/other/click")
        this.$quickTab = i
        this.highlightQuickTab()
        this.renderQuick()
    }

    /** 按当前分类灌进 ScrollView 的 ContentNode2：视频=videoItem 文本行，装备/卡牌/材料=HolCharacterAvatar 方卡 */
    private async renderQuick() {
        const sv = this.node.getChildByName("ScrollView")
        if (!sv || !sv.active) return
        if (this.$quickTab == 0) await this.renderQuickRows()
        else await this.renderQuickCards()
    }

    /** 清场：容器里现有子节点按预制体归回目标池，异类节点销毁（视频/卡共用同一 ContentNode2） */
    private recycleQuickContent(targetPool: any, matchName: string) {
        for (const node of [...this.ContentNode2.children]) {
            node.off("click")
            const b = node.getComponent(Button)
            if (b) b.transition = 0
            // 动态自建节点不属于预制体，回池前销毁，避免共享池带到其他面板
            const qn = node.getChildByName("quickName")
            if (qn) qn.destroy()
            if (node.name == matchName) targetPool.put(node)
            else node.destroy()
        }
    }

    /** 视频：沿用原 videoItem 行（name0=己方名，name1=对方名） */
    private async renderQuickRows() {
        const nodePool = util.resource.getNodePool(
            await util.bundle.load("prefab/videoItem", Prefab)
        )
        this.recycleQuickContent(nodePool, "videoItem")
        for (const v of this.tuPuhenchenList || []) {
            const node = nodePool.get()
            if (!node) continue
            const n0 = node.getChildByName("name0")
            const n1 = node.getChildByName("name1")
            if (n0) n0.getComponent(Label).string = v.userName || "对战"
            if (n1) n1.getComponent(Label).string = v.toUserName || ""
            const b = node.getComponent(Button)
            if (b) { b.transition = 3; b.zoomScale = 0.9 }
            node.on("click", () => this.clickFun(v))
            this.ContentNode2.addChild(node)
        }
    }

    /** 装备/卡牌/材料：HolCharacterAvatar 方卡，Avatar 显图标、顶部名称标签、底部 itemCount 显数量/星级 */
    private async renderQuickCards() {
        if (this.$quickTab == 3 && !this.$matList) await this.loadMatList()
        const nodePool = util.resource.getNodePool(
            await util.bundle.load("prefab/HolCharacterAvatar", Prefab)
        )
        this.recycleQuickContent(nodePool, "HolCharacterAvatar")
        for (const it of this.buildQuickItems()) {
            const node = nodePool.get()
            if (!node) continue
            // 池节点视为脏状态：先复位可选标签，避免复用背包/头像选择等面板的残留
            const lvNode = node.getChildByName("Lv")
            const cntNode = node.getChildByName("itemCount")
            if (lvNode) { lvNode.active = false; const l = lvNode.getComponent(Label); if (l) l.string = "" }
            if (cntNode) { cntNode.active = false; const l = cntNode.getComponent(Label); if (l) l.string = "" }
            this.setCardAvatar(node, it.iconPath)
            // 顶部名称兼做 icon 缺失时的兜底；数量/星级用底部 itemCount，两者不重叠
            this.setCardName(node, it.title)
            if (it.countText && cntNode) {
                cntNode.active = true
                const l = cntNode.getComponent(Label); if (l) l.string = it.countText
            }
            const b = node.getComponent(Button)
            if (b) { b.transition = 3; b.zoomScale = 0.9 }
            node.on("click", () => it.onClick())
            this.ContentNode2.addChild(node)
        }
    }

    /** 把图标加载进卡内 Avatar 子节点：异步不阻塞列表，节点失效则丢弃，加载失败留空图不报错 */
    private setCardAvatar(node: Node, iconPath?: string) {
        const avatar = node.getChildByName("Avatar")
        const spr = avatar ? avatar.getComponent(Sprite) : null
        if (!spr) return
        if (!iconPath) { spr.spriteFrame = null; return }
        util.bundle.load(iconPath, SpriteFrame).then(sf => {
            if (node.isValid && spr.isValid) spr.spriteFrame = sf
        }).catch(() => { if (spr.isValid) spr.spriteFrame = null })
    }

    /** 卡顶部动态名称标签（预制体无 Name 节点，运行时自建；回收时销毁避免污染共享池） */
    private setCardName(node: Node, text: string) {
        let n = node.getChildByName("quickName")
        if (!n) {
            n = new Node("quickName")
            n.parent = node
            n.layer = node.layer
            n.addComponent(UITransform).setContentSize(116, 24)
            const g = n.addComponent(Graphics)
            g.fillColor = new Color(0, 0, 0, 120)
            g.roundRect(-58, -12, 116, 24, 6)
            g.fill()
            const lb = new Node("t")
            lb.parent = n
            lb.layer = n.layer
            lb.addComponent(UITransform).setContentSize(112, 22)
            const l = lb.addComponent(Label)
            l.fontSize = 18
            l.lineHeight = 20
            l.color = new Color(255, 255, 255, 255)
            l.overflow = Label.Overflow.SHRINK
            l.horizontalAlign = Label.HorizontalAlign.CENTER
            l.verticalAlign = Label.VerticalAlign.CENTER
        }
        n.setPosition(0, 44, 0)
        const lab = n.getChildByName("t")
        if (lab) {
            const l = lab.getComponent(Label)
            if (l) l.string = text || ""
        }
    }

    /** 组装 装备/卡牌/材料 的卡片条目（视频在 renderQuickRows 单独处理） */
    private buildQuickItems(): { title: string, iconPath?: string, lvText?: string, countText?: string, onClick: () => void }[] {
        const config = getConfig()
        const out: { title: string, iconPath?: string, lvText?: string, countText?: string, onClick: () => void }[] = []
        if (this.$quickTab == 1) {
            for (const e of config.userData.equipments || []) {
                const star = Math.min(Math.floor(e.star || 0), 10)
                out.push({
                    title: this.baseName(e.name) || ("装备" + e.id),
                    iconPath: `game/texture/frames/emp/${String(e.id).split('_')[0]}/spriteFrame`,
                    lvText: `Lv.${e.lv || 1}`,
                    countText: star > 0 ? "★" + star : undefined,
                    onClick: () => this.quickShowEquip(e),
                })
            }
        } else if (this.$quickTab == 2) {
            for (const c of config.userData.characters || []) {
                const star = Math.min(Math.floor(c.star || 0), 10)
                out.push({
                    title: c.name || ("卡牌" + c.id),
                    iconPath: `game/texture/frames/hero/Header/${c.id}/spriteFrame`,
                    lvText: `Lv.${c.lv || 1}`,
                    countText: star > 0 ? "★" + star : undefined,
                    onClick: () => this.quickShowHero(c),
                })
            }
        } else {
            // 材料卡来自服务端背包列表（带 icon），本地 backpack 只有 {id,number} 不够渲染
            for (const m of this.$matList || []) {
                // 只有 item_type==6（材料/矿石类）才可交易，其余背包道具不上快捷面板
                if (Number(m.itemType) != 6) continue
                // 且必须在 game_trade_price_config 里配了限价区间才可交易（与后端强校验同口径）
                if (!this.$priceCfg || !this.$priceCfg[String(m.itemId)]) continue
                const cnt = Number(m.itemCount) || 0
                if (cnt <= 0) continue
                const nm = m.itemName || ("材料" + m.itemId)
                out.push({
                    title: nm,
                    iconPath: m.icon,
                    countText: "" + cnt,
                    onClick: () => this.openMatDialog(Number(m.itemId), nm, cnt, Number(m.quality) || 0),
                })
            }
        }
        return out
    }

    /** 装备基础名：name 为“属性.属性.基础名”点号格式，取末段展示 */
    private baseName(name: string): string {
        if (!name) return ""
        return name.split(".").pop() || name
    }

    /** 快捷晒装备：直接复用 Showoff.sendEquip（自带快照/冷却/世界频道发送），发完收起面板 */
    private quickShowEquip(e: any) {
        Showoff.sendEquip(e)
        this.closeQuick()
    }

    /** 快捷晒卡牌：复用 Showoff.sendHero */
    private quickShowHero(c: any) {
        Showoff.sendHero(c)
        this.closeQuick()
    }

    /** 收起快捷面板（ScrollView + 分类按钮行一起隐） */
    private closeQuick() {
        const sv = this.node.getChildByName("ScrollView")
        if (sv) sv.active = false
        if (this.$quickBar && this.$quickBar.isValid) this.$quickBar.active = false
    }

    // ==================== 材料出售弹框（填数量+单价 → tradePublish 真挂单） ====================

    /** 拉取材料卡数据源：bagItemList(str=1) → goIntoListById，带 icon/itemName/itemCount/itemId；并拉取可交易材料限价区间 */
    private async loadMatList() {
        const config = getConfig()
        const postData = { token: getToken(), userId: config.userData.userId, str: "1" }
        const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) }
        try {
            const r = await fetch(config.ServerUrl.url + "bagItemList", options)
            const data = await r.json()
            this.$matList = (data && data.success == '1' && data.data) ? data.data : []
        } catch (e) {
            this.$matList = []
        }
        await this.loadPriceCfg()
    }

    /** 材料限价区间：itemId -> {min,max}，来自 game_trade_price_config（tradeList 附带下发） */
    private async loadPriceCfg() {
        if (this.$priceCfg) return
        const config = getConfig()
        const postData = { token: getToken(), userId: config.userData.userId, itemType: 2 }
        const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) }
        try {
            const r = await fetch(config.ServerUrl.url + "tradeList", options)
            const data = await r.json()
            const m: { [k: string]: { min: number, max: number } } = {}
            const cfgs = (data && data.success == '1' && data.data && data.data.priceConfigs) ? data.data.priceConfigs : []
            for (const pc of cfgs) {
                if (pc && pc.itemId != null) m[String(pc.itemId)] = { min: Number(pc.minPrice) || 0, max: Number(pc.maxPrice) || 0 }
            }
            this.$priceCfg = m
            // 手续费比例：后端下发为准（GM 可调）
            if (data && data.data && data.data.feeRate != null) this.$feeRate = Math.max(0, Math.min(100, Number(data.data.feeRate) || 0))
        } catch (e) {
            this.$priceCfg = {}
        }
    }

    /** 材料单价区间：命中配置用配置值，否则兜底默认（后端会再强校验/拒绝未配置材料） */
    private matRange(itemId: number): { min: number, max: number } {
        const c = this.$priceCfg ? this.$priceCfg[String(itemId)] : null
        if (c && c.max > 0) return { min: c.min > 0 ? c.min : 100, max: c.max }
        return { min: 100, max: 10000 }
    }

    /** 交易物品品质色：绿/紫/#E2A451/紫红 四档（q>=5 紫红、q>=4 橙、q>=3 紫、其余绿），与晒物名染色同口径 */
    private qualityColor(quality: number): string {
        if (quality >= 5) return "#E23AC7"
        if (quality >= 4) return "#E2A451"
        if (quality >= 3) return "#BB77FF"
        return "#3AA63A"
    }

    private openMatDialog(itemId: number, name: string, haveCount: number, quality: number = 0) {
        AudioMgr.inst.playOneShot("sound/other/click")
        const canvas = find("Canvas")
        if (!canvas) return
        if (this.$matDialog && this.$matDialog.isValid) this.$matDialog.destroy()
        const layer = canvas.layer
        const cUT = canvas.getComponent(UITransform)
        const cw = cUT?.width || 1080, ch = cUT?.height || 1920
        const mask = new Node("matDialog")
        mask.parent = canvas
        mask.layer = layer
        mask.addComponent(UITransform).setContentSize(cw, ch)
        mask.addComponent(BlockInputEvents)
        const mg = mask.addComponent(Graphics)
        mg.fillColor = new Color(0, 0, 0, 200)
        mg.rect(-cw / 2, -ch / 2, cw, ch)
        mg.fill()
        this.$matDialog = mask

        const pw = Math.min(cw * 0.82, 640), ph = 520
        const p = new Node("p")
        p.parent = mask
        p.layer = layer
        p.addComponent(UITransform).setContentSize(pw, ph)
        const pg = p.addComponent(Graphics)
        pg.fillColor = new Color().fromHEX("#2E2A3F")
        pg.roundRect(-pw / 2, -ph / 2, pw, ph, 22)
        pg.fill()

        this.quickLabel(p, layer, `出售 ${name}`, 36, this.qualityColor(quality), 0, ph / 2 - 56)
        this.quickLabel(p, layer, "数量", 28, "#FFFFFF", -pw / 2 + 80, 70)
        const countEdit = this.mkQuickEdit(p, `1 ~ ${haveCount}`, 320, 66, pw / 2 - 170, 70)
        this.quickLabel(p, layer, "单价(钻石)", 28, "#FFFFFF", -pw / 2 + 110, -20)
        const range = this.matRange(itemId)
        const priceEdit = this.mkQuickEdit(p, `${range.min} ~ ${range.max}`, 320, 66, pw / 2 - 170, -20)
        this.quickLabel(p, layer, `持有 ${haveCount}　每日最多上架10次`, 22, "#B9B3C8", 0, -95)
        // 手续费提示：买家照标价付款、卖家到手扣 $feeRate%（GM 可调），随单价输入实时刷新预计到手
        const feeTip = this.quickLabel(p, layer, `成交收 ${this.$feeRate}% 手续费`, 22, "#E26F1A", 0, -140)
        const updFee = () => {
            const rate = this.$feeRate
            const pp = Math.floor(Number(priceEdit?.string ?? "0")) || 0
            const net = pp - Math.floor(pp * rate / 100)
            const lab = feeTip.getComponent(Label)
            if (lab) lab.string = pp > 0 ? `成交收 ${rate}% 手续费，预计到手 ${net} 钻` : `成交收 ${rate}% 手续费`
        }
        priceEdit.node.on(EditBox.EventType.TEXT_CHANGED, updFee)
        priceEdit.node.on(EditBox.EventType.EDITING_DID_ENDED, updFee)

        this.quickButton(p, layer, "取消", 200, 72, () => this.closeMatDialog(), "#5B5470", -pw / 2 + 120, -ph / 2 + 58)
        this.quickButton(p, layer, "交易", 200, 72, () => this.doMatPublish(itemId, haveCount, countEdit, priceEdit), "#C9A227", pw / 2 - 120, -ph / 2 + 58)
    }

    private closeMatDialog() {
        if (this.$matDialog && this.$matDialog.isValid) this.$matDialog.destroy()
        this.$matDialog = null
    }

    /** 材料挂单：走后端 tradePublish（带托管扣减/世界广告/GM 限价区间/每日限次强校验） */
    private doMatPublish(itemId: number, haveCount: number, countEdit: EditBox, priceEdit: EditBox) {
        const config = getConfig()
        const count = Math.floor(Number(countEdit?.string ?? "0"))
        if (!count || count <= 0 || count > haveCount) {
            util.message.prompt({ message: `数量需在 1~${haveCount}` })
            return
        }
        const price = Math.floor(Number(priceEdit?.string ?? "0"))
        const range = this.matRange(itemId)
        if (!price || price < range.min || price > range.max) {
            util.message.prompt({ message: `单价需在 ${range.min}~${range.max} 钻石` })
            return
        }
        const postData = {
            token: getToken(),
            userId: config.userData.userId,
            itemType: 2,
            itemUuid: String(itemId),
            price: price,
            count: count,
            sellerPower: this.myPower(),
        }
        const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) }
        fetch(config.ServerUrl.url + "tradePublish", options)
            .then(r => r.json())
            .then(data => {
                if (data.success == '1') {
                    this.$matList = null
                    this.syncMatLocal(itemId, count)
                    util.message.prompt({ message: "挂单成功，已推送世界频道" })
                    this.closeMatDialog()
                    this.closeQuick()
                    this.timer = 50
                } else {
                    util.message.prompt({ message: data.errorMsg || "挂单失败" })
                }
            })
            .catch(() => util.message.prompt({ message: "网络异常" }))
    }

    /** 上架成功后本地扣减持有量，下次登录/刷新以服务端为准 */
    private syncMatLocal(itemId: number, count: number) {
        const config = getConfig()
        const bag = config.userData.backpack
        if (!bag) return
        for (let i = 0; i < bag.length; i++) {
            if (bag[i].id == itemId) {
                bag[i].number -= count
                if (bag[i].number <= 0) bag.splice(i, 1)
                break
            }
        }
        stockConfig()
    }

    private quickLabel(parent: Node, layer: number, text: string, fontSize: number, colorHex: string, x: number, y: number): Node {
        const n = new Node("label")
        n.parent = parent
        n.layer = layer
        n.addComponent(UITransform).setContentSize(400, fontSize + 12)
        const l = n.addComponent(Label)
        l.fontSize = fontSize
        l.lineHeight = fontSize + 6
        l.color = new Color().fromHEX(colorHex)
        l.string = text
        l.overflow = Label.Overflow.NONE
        l.horizontalAlign = Label.HorizontalAlign.CENTER
        l.verticalAlign = Label.VerticalAlign.CENTER
        n.setPosition(x, y, 0)
        return n
    }

    private quickButton(parent: Node, layer: number, text: string, w: number, h: number, onClick: () => void, colorHex: string, x: number, y: number): Node {
        const n = new Node("btn_" + text)
        n.parent = parent
        n.layer = layer
        n.addComponent(UITransform).setContentSize(w, h)
        n.setPosition(x, y, 0)
        const g = n.addComponent(Graphics)
        g.fillColor = new Color().fromHEX(colorHex)
        g.roundRect(-w / 2, -h / 2, w, h, 12)
        g.fill()
        const label = new Node("lb")
        label.parent = n
        label.layer = layer
        label.addComponent(UITransform).setContentSize(w, h)
        const l = label.addComponent(Label)
        l.fontSize = 28
        l.lineHeight = 32
        l.color = new Color().fromHEX("#FFFFFF")
        l.string = text
        l.horizontalAlign = Label.HorizontalAlign.CENTER
        l.verticalAlign = Label.VerticalAlign.CENTER
        const btn = n.addComponent(Button)
        btn.transition = Button.Transition.SCALE
        btn.zoomScale = 0.92
        n.on("click", () => { AudioMgr.inst.playOneShot("sound/other/click"); onClick() })
        return n
    }

    /** 安全创建 EditBox：先置非激活再挂组件，自建 text/placeholder Label 后再设 inputMode/maxLength，避免引擎建孤儿 label 节点。
     *  边框画在子节点 bg 上，绝不能挂在 EditBox 同一节点：EditBox onEnable 时引擎会往自身补一个 Sprite，
     *  一个节点挂两个可渲染组件（Graphics+Sprite）Web 端只告警、移动端原生直接闪退 */
    private mkQuickEdit(parent: Node, placeholder: string, w: number, h: number, x: number, y: number): EditBox {
        const layer = parent.layer
        const n = new Node("edit")
        n.parent = parent
        n.layer = layer
        const ut = n.addComponent(UITransform)
        ut.setContentSize(w, h)
        ut.setAnchorPoint(0.5, 0.5)
        n.setPosition(x, y, 0)
        const bg = new Node("bg")
        bg.parent = n
        bg.layer = layer
        const but = bg.addComponent(UITransform)
        but.setContentSize(w, h)
        but.setAnchorPoint(0.5, 0.5)
        const g = bg.addComponent(Graphics)
        g.lineWidth = 2
        g.strokeColor = new Color().fromHEX("#B9B3C8")
        g.roundRect(-w / 2, -h / 2, w, h, 10)
        g.stroke()
        n.active = false
        const eb = n.addComponent(EditBox)
        const tl = new Node("TEXT")
        tl.parent = n
        tl.layer = layer
        tl.addComponent(UITransform).setContentSize(w - 12, h)
        const tlab = tl.addComponent(Label)
        tlab.fontSize = 28
        tlab.lineHeight = 32
        tlab.color = new Color().fromHEX("#FFFFFF")
        tlab.horizontalAlign = Label.HorizontalAlign.CENTER
        tlab.verticalAlign = Label.VerticalAlign.CENTER
        tlab.string = ""
        const ph = new Node("PH")
        ph.parent = n
        ph.layer = layer
        ph.addComponent(UITransform).setContentSize(w - 12, h)
        const phlab = ph.addComponent(Label)
        phlab.fontSize = 26
        phlab.lineHeight = 30
        phlab.color = new Color().fromHEX("#B9B3C8")
        phlab.horizontalAlign = Label.HorizontalAlign.CENTER
        phlab.verticalAlign = Label.VerticalAlign.CENTER
        phlab.string = placeholder
        eb.textLabel = tlab
        eb.placeholderLabel = phlab
        eb.inputMode = EditBox.InputMode.NUMERIC
        eb.maxLength = 9
        n.active = true
        // EditBox 激活时会把内部 Label 顶到框上沿（默认位置并不居中），激活后再强制归位到框内正中
        for (const nd of [tl, ph]) {
            const lab = nd.getComponent(Label)
            if (lab) { lab.horizontalAlign = Label.HorizontalAlign.CENTER; lab.verticalAlign = Label.VerticalAlign.CENTER }
            const nut = nd.getComponent(UITransform)
            if (nut) nut.setAnchorPoint(0.5, 0.5)
            nd.setPosition(0, 0, 0)
        }
        return eb
    }

    async clickFun(character) {
        let content = null;
        content = `<color=#8B4513>【切磋录像】</color><color=#E36F1A>${character.userName}</color><color=#999999> VS </color><color=#E36F1A>${character.toUserName}</color>`

        AudioMgr.inst.playOneShot("sound/other/click");
        this.sendMsg({
            content: content,
            contentType: MsgContentType.VOICE,
            itemId: character.id,
            // 发完收起快捷面板（ScrollView + 分类按钮行一起隐）
            then: () => { this.closeQuick() },
        })
    }

    /**
     * 从好友菜单点“聊天”调用：切到与这个人的私聊会话并打开面板
     */
    public async openPrivate(userId: number, nickname: string = "") {
        const other = Number(userId) || 0
        if (!other) {
            util.message.prompt({ message: "好友信息有误" })
            return
        }
        this.$channel = ChannelType.PRIVATE
        this.$privateId = other
        this.$privateName = nickname || ""
        this.node.active = true
        // 先进会话先补一次历史，后面靠面板内的 chatMsgList 轮询保持更新
        await this.fetchPrivateMsgs()
        this.timer = 50
    }

    /**
     * 切频道：切到世界不清 $privateId，底部“私聊”页签还要靠它回到刚才那个会话
     */
    private switchChannel(channel: ChannelType) {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.$channel = channel
        this.timer = 50
    }

    /** 私聊页签：没选中过好友就没有会话可回 */
    private clickPrivateTab() {
        AudioMgr.inst.playOneShot("sound/other/click");
        if (!this.$privateId) {
            util.message.prompt({ message: "请先从好友菜单发起私聊" })
            return
        }
        this.$channel = ChannelType.PRIVATE
        // 回到会话时补一次历史，不在会话期间对方发的消息也能立刻接上
        this.fetchPrivateMsgs()
        this.timer = 50
    }

    /**
     * 底部三个页签（floor_bg/Layout 下的 d / d2 / 3）预制体里没绑事件，运行时绑；先 off 再 on 防重复
     */
    private bindChannelButtons() {
        if (this.channelBtnInited) return
        const layout = this.node.getChildByName("floor_bg")?.getChildByName("Layout")
        if (!layout) return
        const binds: [string, () => void][] = [
            ["d", () => this.switchChannel(ChannelType.WORLD)],
            ["d2", () => { AudioMgr.inst.playOneShot("sound/other/click"); TradeCtrl.open(0, 0) }],
            ["3", () => this.clickPrivateTab()],
        ]
        for (let i = 0; i < binds.length; i++) {
            const btn = layout.getChildByName(binds[i][0])
            if (!btn) continue
            btn.off("click")
            btn.on("click", binds[i][1], this)
        }
        this.channelBtnInited = true
    }

    /**
     * 自己的上阵战力：口径与 HomeBuildings / DzDetailCtrl 一致，表达式原样搬不要单独“修正”，否则和主界面数值对不上
     */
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

    goback() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.active = false
        // 关面板就退回世界频道：下次从主页按钮进来还是世界，私聊要从好友菜单重新发起
        this.$channel = ChannelType.WORLD
        this.$privateId = 0
        this.$privateName = ""
    }
}


