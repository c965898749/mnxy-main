import { _decorator, AudioClip, AudioSource, Color, Component, director, EventTouch, Graphics, Label, math, Mask, Node, screen, Slider, UITransform } from 'cc';
import { getConfig, getToken } from '../../common/config/config';
import { util } from '../../util/util';
import { AudioMgr } from '../../util/resource/AudioMgr';
import { MessageBadge } from './Canvas/MessageCrtl/MessageBadge';
const { ccclass, property } = _decorator;

@ccclass('HomeCanvas')
export class HomeCanvas extends Component {
    public audioSource
    timer = 0
    // ===== 世界BOSS 中间滚动公告（代码动态创建，无需手动搭节点） =====
    private wbBanner: Node = null
    // 横幅的半透明底（原生端 Graphics 在节点 disable→enable 后不会重传顶点，每次显示都得重画）
    private wbBannerBg: Graphics = null
    private wbLabelNode: Node = null
    private wbBannerW = 0
    private wbBannerH = 0
    private wbQueue: string[] = []
    private wbAll: string[] = []
    private wbCyclesPlayed = 0
    // 整批公告的重复播报轮数：1 表示只播一轮就收起，不循环重播（新公告由 wbSeen 当天未播报判定触发重置，仍只播一轮）
    private wbMaxCycles = 1
    private wbCurX = 0
    private wbTextW = 0
    private wbScrolling = false
    private wbSpeed = 150
    private wbPollTimer = 0
    private wbPollInterval = 20
    private wbFetching = false
    private wbInited = false
    // 当天已播报过的公告文案（按天存 localStorage）：每条公告每天只提醒一次，重进游戏不再重复播报
    private wbSeen: string[] = []

    start() {
        this.audioSource = this.node.getComponent(AudioSource)
        this.ensureWbBanner()
        // 进主界面先刷一次消息入口角标（战斗结束、礼包发放等变更后由 refreshMessageBadge 触发）
        HomeCanvas.refreshMessageBadge()
    }

    /** 消息入口角标刷新入口：战斗结束、兑换码发礼包等消息变更后调用一次即可 */
    public static refreshMessageBadge() {
        MessageBadge.refresh()
    }


    async update(deltaTime: number) {
        this.updateWbBanner(deltaTime);
        if (this.timer >= 1000) {

            const config = getConfig()
            const token = getToken()
            const postData = {
                token: token,
                userId: config.userData.userId
            };
            const options = {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(postData),
            };
            fetch(config.ServerUrl.url + "isTrue", options)
                .then(response => {

                    return response.json(); // 解析 JSON 响应
                })
                .then(async data => {
                    if (data.success == '0') {
                        const result = await util.message.confirm({
                            message: "账号已在其他设备登录，已为您下线。\n\n非本人操作请立即修改密码。"
                        })
                        AudioMgr.inst.playOneShot("sound/other/click");
                        localStorage.setItem("token", null)
                        localStorage.setItem("UserConfigData", null)
                        director.preloadScene("login", () => {
                            close()
                        })
                        director.loadScene("login")
                    }
                    // 聊天数据不再从 isTrue 下发：世界/私聊走 ChatCrtl 自己的 chatMsgList 轮询，这个接口只管登录态
                })
                .catch(error => {
                    console.error('There was a problem with the fetch operation:', error);
                }
                );
            this.timer = 0;
        }
        else {
            this.timer++;
        }

    }
    // ===== 世界BOSS 中间滚动公告：动态创建 + 轮询 + 逐条横向滚动 =====
    private ensureWbBanner() {
        if (this.wbInited) return
        this.wbInited = true
        this.wbSeen = this.loadWbSeen()
        const canvasUT = this.node.getComponent(UITransform)
        const cw = canvasUT ? canvasUT.width : screen.windowSize.width
        const ch = canvasUT ? canvasUT.height : screen.windowSize.height
        const ax = canvasUT ? canvasUT.anchorX : 0.5
        const ay = canvasUT ? canvasUT.anchorY : 0.5
        // 屏幕中心（兼容 Canvas 锚点非 0.5 的情况）
        const centerX = (0.5 - ax) * cw
        const centerY = (0.5 - ay) * ch
        this.wbBannerW = cw
        this.wbBannerH = 64

        const banner = new Node('wbNoticeBanner')
        banner.parent = this.node
        banner.layer = this.node.layer
        banner.setPosition(centerX, centerY, 0)
        const bUT = banner.addComponent(UITransform)
        bUT.setContentSize(this.wbBannerW, this.wbBannerH)
        banner.active = false
        this.wbBanner = banner

        // 半透明底
        const bg = new Node('bg')
        bg.parent = banner
        bg.layer = banner.layer
        const bgG = bg.addComponent(Graphics)
        this.wbBannerBg = bgG
        this.wbDrawBannerBg()

        // 裁剪区（文本只在横幅内可见）
        const clip = new Node('clip')
        clip.parent = banner
        clip.layer = banner.layer
        const clipUT = clip.addComponent(UITransform)
        clipUT.setContentSize(this.wbBannerW, this.wbBannerH)
        const mask = clip.addComponent(Mask)
        mask.type = Mask.Type.GRAPHICS_RECT

        // 滞动文本
        const label = new Node('label')
        label.parent = clip
        label.layer = clip.layer
        const lUT = label.addComponent(UITransform)
        lUT.setAnchorPoint(0, 0.5)
        const lbl = label.addComponent(Label)
        lbl.fontSize = 26
        lbl.lineHeight = 32
        lbl.color = new Color(255, 215, 120, 255)
        lbl.overflow = Label.Overflow.NONE
        lbl.horizontalAlign = Label.HorizontalAlign.LEFT
        lbl.verticalAlign = Label.VerticalAlign.CENTER
        lbl.string = ''
        this.wbLabelNode = label
    }

    /** 重画横幅半透明底：clear+重画会重新置上顶点的上传标记，否则移动端第二次显示时只有文字没有底 */
    private wbDrawBannerBg() {
        const g = this.wbBannerBg
        if (!g || !g.isValid) return
        g.clear()
        g.fillColor = new Color(0, 0, 0, 140)
        g.rect(-this.wbBannerW / 2, -this.wbBannerH / 2, this.wbBannerW, this.wbBannerH)
        g.fill()
    }

    private updateWbBanner(deltaTime: number) {
        if (!this.wbLabelNode) return
        // 定时拉取世界BOSS公告
        this.wbPollTimer += deltaTime
        if (this.wbPollTimer >= this.wbPollInterval) {
            this.wbPollTimer = 0
            this.fetchWbNotices()
        }
        // 当前无滞动内容则从队列取一条
        if (!this.wbScrolling) {
            if (this.wbQueue.length === 0) {
                // 队列播完：没有公告、或已达播放轮数 → 隐藏并停止
                if (this.wbAll.length === 0 || this.wbCyclesPlayed >= this.wbMaxCycles) {
                    if (this.wbBanner) this.wbBanner.active = false
                    return
                }
                // 开始新一轮播放
                this.wbCyclesPlayed++
                this.wbQueue = this.wbAll.slice()
            }
            if (this.wbBanner) {
                this.wbBanner.active = true
                this.wbDrawBannerBg()
            }
            const msg = this.wbQueue.shift()
            const lbl = this.wbLabelNode.getComponent(Label)
            lbl.string = msg
            this.wbTextW = this.wbLabelNode.getComponent(UITransform).width
            this.wbCurX = this.wbBannerW / 2
            this.wbLabelNode.setPosition(this.wbCurX, 0, 0)
            this.wbScrolling = true
            return
        }
        // 向左滞动，整段文本滚出左边界后取下一条
        this.wbCurX -= this.wbSpeed * deltaTime
        this.wbLabelNode.setPosition(this.wbCurX, 0, 0)
        if (this.wbCurX + this.wbTextW < -this.wbBannerW / 2) {
            this.wbScrolling = false
        }
    }

    private fetchWbNotices() {
        if (this.wbFetching) return
        const config = getConfig()
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
        };
        this.wbFetching = true
        fetch(config.ServerUrl.url + "notice", options)
            .then(response => response.json())
            .then(data => {
                this.wbFetching = false
                if (data && data.success == '1' && Array.isArray(data.data)) {
                    // 只保留世界BOSS相关公告（开启/击杀/半血均包含“世界BOSS”关键字）
                    const list = data.data.filter((s: string) => typeof s === 'string' && s.indexOf('世界BOSS') !== -1)
                    // 过滤掉当天已播报过的：同一天内重进游戏不会再次提醒，跨天新公告仍会播报
                    const unseen = list.filter((s: string) => this.wbSeen.indexOf(s) === -1)
                    if (unseen.length > 0) {
                        // 入队即登记：避免播报期间下一次轮询又把同一条当作新公告重复入队
                        unseen.forEach(s => this.wbSeen.push(s))
                        this.saveWbSeen(this.wbSeen)
                        this.wbAll = unseen
                        this.wbCyclesPlayed = 0
                        this.wbQueue = []
                    }
                }
            })
            .catch(error => {
                this.wbFetching = false
                console.error('世界BOSS公告拉取失败:', error)
            })
    }

    /** 当天日期串，作为已播报记录的归档维度（公告表每天01:00会清空，公告本身按天存在） */
    private wbToday(): string {
        const d = new Date()
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()
    }

    /** 已播报记录按用户隔离，避免同设备切换账号时互相影响 */
    private wbSeenKey(): string {
        const config = getConfig()
        const uid = config && config.userData ? config.userData.userId : 'anon'
        return 'wbNoticeSeen_' + uid
    }

    private loadWbSeen(): string[] {
        try {
            const raw = localStorage.getItem(this.wbSeenKey())
            if (!raw) return []
            const obj = JSON.parse(raw)
            // 不是今天的记录直接丢弃，自然过期不需清理
            if (!obj || obj.date !== this.wbToday() || !Array.isArray(obj.list)) return []
            return obj.list
        } catch (e) {
            return []
        }
    }

    private saveWbSeen(list: string[]) {
        try {
            localStorage.setItem(this.wbSeenKey(), JSON.stringify({ date: this.wbToday(), list: list }))
        } catch (e) {
            // localStorage 不可用时降级为不记忆，不影响公告播放
        }
    }

    public onSliderMusic(event: Slider, customEventData) {
        const config = getConfig()
        config.volumeDetail.home = Math.round(event.progress * 10);
        config.volumeDetail.fight = Math.round(event.progress * 10);
        localStorage.setItem("UserConfigData", JSON.stringify(config))
        const audioSource = this.node.getComponent(AudioSource)
        audioSource.volume = config.volume * config.volumeDetail.home
    }
}

