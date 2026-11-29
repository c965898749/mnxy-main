import { _decorator, Component, director, Label, Node, sys, WebView } from 'cc';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { questionCrtl } from '../questionCrtl/questionCrtl';
const { ccclass, property } = _decorator;

@ccclass('otherCtrl')
export class otherCtrl extends Component {



    start() {

    }

    update(deltaTime: number) {

    }

    //退出
    public backLogin() {
        AudioMgr.inst.playOneShot("sound/other/click");
        localStorage.setItem("token", null)
        localStorage.setItem("UserConfigData", null)
        director.preloadScene("login", () => {
            close()
        })
        director.loadScene("login")
    }
    public openSet() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("SetCtrl").active = true
    }

    public openfrom() {
        AudioMgr.inst.playOneShot("sound/other/click");
        switch (sys.os) {
            case sys.OS.WINDOWS:
                this.node.parent.getChildByName("forumCtrl2").active = true
                break;
            default:
                this.node.parent.getChildByName("forumCtrl").active = true
                break;
        }
    }
    public openMessage() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("MessageCrtl").active = true
    }
    public async WebViewManager() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("VideoCrtl").active = true
    }
    openBlessing() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("BlessingCrtl").active = true
    }
    openBag() {
        AudioMgr.inst.playOneShot("sound/other/click");
        director.loadScene("BagCrtl")
    }

    // 帮助/玩法介绍：复用 Canvas 下的 questionCrtl 节点，其他功能总览
    async questioy() {
        AudioMgr.inst.playOneShot("sound/other/click");
        let message = `<size=28><color=#FFD700>其他功能说明</color></size><br/><br/>`
        message += `<size=24><color=#FFFFFF>一、消息</color><br/>`
        message += `<color=#E0E0E0>消息分为三类：<br/>`
        message += `1. 战报：竞技场对战、好友挑战（偷袭）、擂台争霸的胜负记录，点开门条可回看对战结果；<br/>`
        message += `2. 好友：好友申请消息，点击对方头像可查看其上阵战队，再决定通过或拒绝；<br/>`
        message += `3. 礼包：可领取的奖励礼包，领取后弹出奖励窗口直观展示所得。</color><br/><br/>`
        message += `<size=24><color=#FFFFFF>二、祝福</color><br/>`
        message += `<color=#E0E0E0>每日可向好友送祝福，也能查看今日收到祝福的排行；收到祝福后可回祝，祝福成功还会获得体力/活力等回复奖励。</color><br/><br/>`
        message += `<size=24><color=#FFFFFF>三、背包</color><br/>`
        message += `<color=#E0E0E0>背包存放道具与装备：道具点击即可使用；装备支持按星级、类型、职业、属性四个维度筛选，方便快速查找。</color><br/><br/>`
        message += `<size=24><color=#FFFFFF>四、论坛</color><br/>`
        message += `<color=#E0E0E0>论坛可查看官方公告、发帖反馈问题；电脑端与手机端会分别打开对应入口。</color><br/><br/>`
        message += `<size=24><color=#FFFFFF>五、录像</color><br/>`
        message += `<color=#E0E0E0>切磋结束后会生成【切磋录像】消息，点击消息行即可回放本场战斗；<br/>`
        message += `点战斗中头像上的摄像头图标，可以永久保存该场录像；<br/>`
        message += `注意：点击发送者名字是查看对方战队，不会触发播放。</color>`
        const q = this.node.parent.getChildByName("questionCrtl")
        if (q) {
            q.getComponent(questionCrtl).read(message)
        }
    }
}


