import { Color, find, Graphics, Label, Node, UITransform } from 'cc';
import { getConfig, getToken } from 'db://assets/script/common/config/config';

/**
 * 消息数量工具：战报/好友申请/礼物三类计数 + 主界面"消息"入口按钮的红点数字角标。
 * 独立成文件供 HomeCanvas / MessageCrtl / Fight 结算脚本共用，避免面板脚本互相 import 成环。
 */
export class MessageBadge {

    /** 并行拉取三类消息数量，返回 [战报, 好友申请, 礼物]，单项失败按 0 处理 */
    static async fetchCounts(): Promise<number[]> {
        const config = getConfig()
        const token = getToken()
        const tasks = [1, 2, 3].map(type => {
            const postData = {
                token: token,
                userId: config.userData.userId,
                str: type
            };
            const options = {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(postData),
            };
            return fetch(config.ServerUrl.url + "messageList", options)
                .then(response => response.ok ? response.json() : null)
                .then(data => (data && Array.isArray(data.data)) ? data.data.length : 0)
                .catch(error => 0)
        })
        return Promise.all(tasks)
    }

    /** 拉取数量并刷新主界面消息入口角标，同时返回原始计数供面板页签复用 */
    static async refresh(): Promise<number[]> {
        const counts = await MessageBadge.fetchCounts()
        MessageBadge.applyBadge(counts[0] + counts[1] + counts[2])
        return counts
    }

    /** 在 otherCtrl 面板"消息"入口按钮(Button-001)右上角挂/更新数字角标，0 条时隐藏 */
    static applyBadge(total: number) {
        // 消息入口：Canvas/otherCtrl/Button-001（场景里绑定 otherCtrl.openMessage 的那个按钮）
        const btn = find('Canvas/otherCtrl/Button-001')
        if (!btn) return
        let badge = btn.getChildByName("msgBadge")
        if (total <= 0) {
            if (badge) badge.active = false
            return
        }
        if (!badge) {
            // 角标动态创建，不改动场景文件
            badge = new Node('msgBadge')
            badge.parent = btn
            badge.layer = btn.layer
            badge.addComponent(UITransform).setContentSize(46, 46)
            badge.addComponent(Graphics)
            const labelNode = new Node('label')
            labelNode.parent = badge
            labelNode.layer = badge.layer
            const lbl = labelNode.addComponent(Label)
            lbl.fontSize = 20
            lbl.lineHeight = 24
            lbl.color = Color.WHITE
            lbl.isBold = true
        }
        badge.active = true
        const lbl = badge.getChildByName('label').getComponent(Label)
        // 超过 100 条一律显示 99+
        lbl.string = total > 99 ? "99+" : `${total}`
        // 固定圆形底色
        const g = badge.getComponent(Graphics)
        g.clear()
        g.fillColor = new Color(227, 62, 48, 255)
        g.circle(0, 0, 23)
        g.fill()
        // 按钮节点 400x130 含顶部挂绳装饰，可见“消息”条比节点小，往内收让角标压在条幅右上角上
        const btnUT = btn.getComponent(UITransform)
        badge.setPosition(btnUT.width / 2 - 34, btnUT.height / 2 - 34, 0)
    }
}
