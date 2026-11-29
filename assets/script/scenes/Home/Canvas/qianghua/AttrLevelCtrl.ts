import { _decorator, Color, Component, EditBox, EventHandler, Graphics, Label, Node, ToggleComponent, UITransform } from 'cc';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { SelectCardCtrl2 } from './SelectCardCtrl2';
const { ccclass, property } = _decorator;

@ccclass('AttrLevelCtrl')
export class AttrLevelCtrl extends Component {
    /**
   * 玩家资源数量   金币
   */
    @property(Node)
    stackCountNode: Node = null;
    @property(Node)
    playerItemCount: Node = null;
    SelectCardCtrl2: SelectCardCtrl2 = null
    @property(ToggleComponent)
    toggle: ToggleComponent | null = null;
    /**
     * 触摸条件
     */
    private _touchFlag = false;

    /**
     * 触摸时间
     */
    private _touchStartTime = null;

    /**
     * 长按执行属性升级时间
     */
    private _execAttrLevelUpTime = null;

    /**
     * 已满级
     */
    private _isMaxLevel = false;

    // 直接输入数量用的运行时输入框（懒创建、默认隐藏、节点池实例间复用）
    private $edit: EditBox = null;

    onLoad() {
        // 绑定长按事件
        let buttonNode = this.node.getChildByName("levelUp");
        buttonNode.on(cc.Node.EventType.TOUCH_START, this.touchStart, this);
        buttonNode.on(cc.Node.EventType.TOUCH_CANCEL, this.touchEnd, this);
        buttonNode.on(cc.Node.EventType.TOUCH_END, this.touchEnd, this);
        this.toggle.node.on("click", this.callback, this);
        // 点击已选数量可直接输入数字，省去一次次点按（装备/卡牌强化、材料分解通用）
        if (this.playerItemCount) {
            this.playerItemCount.on(cc.Node.EventType.TOUCH_END, this.openEdit, this);
        }
    }


    callback(toggle: ToggleComponent) {
        console.log(111);
        var id = this.node.getChildByName("id").getComponent(Label).string

        if (!toggle.getComponent(ToggleComponent).isChecked) {
            console.log("选中");
            var playerItemCount = Number(this.playerItemCount.getComponent(Label).string)
            console.log("选中", playerItemCount)
            this.SelectCardCtrl2.myMap.set(id, playerItemCount);
            this.node.getChildByName("cong").active = true
        } else {
            console.log("取消选中");
            this.SelectCardCtrl2.myMap.delete(id);
            this.node.getChildByName("cong").active = false
        }
    }

    start() {

    }

    initData(SelectCardCtrl2) {
        this.SelectCardCtrl2 = SelectCardCtrl2
    }


    update(deltaTime: number) {
        if (this._touchFlag) {
            this.touchHold();
        }

    }

    //触摸开始
    touchStart() {
        //触摸开始 
        this._touchFlag = true;
        //记录下触摸开始时间
        this._touchStartTime = new Date().getTime()
    }

    //长按检测函数
    touchHold() {
        // console.log("长按检测中1111...");
        if (this._touchFlag && this._touchStartTime != null) {
            // console.log("长按检测中...");
            //判断按钮的按压时长
            let nowTime = new Date().getTime();
            if (nowTime - this._touchStartTime > 300) { // 长按时间是否足够
                if (nowTime - this._execAttrLevelUpTime > 100) { // 每次升级的间隔
                    this._attrLevelUp();
                    this._execAttrLevelUpTime = new Date().getTime();
                }
            }
        }
    }

    //触摸结束
    touchEnd() {
        this._touchFlag = false;
        this._touchStartTime = null;
        //出发单击事务逻辑
        //todo...
        this._attrLevelUp();
    }


    /**
     * 属性升级
     */
    public _attrLevelUp() {

        var stackCount = Number(this.stackCountNode.getComponent(Label).string)
        var playerItemCount = Number(this.playerItemCount.getComponent(Label).string)

        // 是否已满级
        if (stackCount <= 0) {
            return;
        }
        AudioMgr.inst.playOneShot("sound/other/commonLevelUp");
        stackCount -= 1
        this.stackCountNode.getComponent(Label).string = stackCount.toString()
        playerItemCount += 1
        this.playerItemCount.getComponent(Label).string = playerItemCount.toString()
        var playerItemCount = Number(this.playerItemCount.getComponent(Label).string)
        var id = this.node.getChildByName("id").getComponent(Label).string
        if (this.SelectCardCtrl2.myMap.has(id)) {
            this.SelectCardCtrl2.myMap.set(id, playerItemCount);
        }
    }

    // 懒创建与数量标签重叠的数字输入框（参照商店/交易的动态 EditBox 做法，无需改场景）
    private ensureEditBox(): EditBox {
        if (this.$edit && this.$edit.isValid) return this.$edit;
        const anchor = this.playerItemCount;
        if (!anchor) return null;
        const parent = anchor.parent || this.node;
        const w = 116, h = 46;
        const n = new Node('numEdit');
        n.parent = parent;
        n.layer = anchor.layer;
        n.setPosition(anchor.position);
        n.addComponent(UITransform).setContentSize(w, h);
        // 边框画在子节点上：EditBox onEnable 时引擎会往自身节点补一个 Sprite，与 Graphics 同节点就是「一个节点两个可渲染组件」，Web 只告警、移动端闪退
        const bg = new Node('bg');
        bg.parent = n;
        bg.layer = n.layer;
        bg.addComponent(UITransform).setContentSize(w, h);
        const g = bg.addComponent(Graphics);
        g.lineWidth = 2;
        g.strokeColor = new Color().fromHEX('#d89954');
        g.roundRect(-w / 2, -h / 2, w, h, 8);
        g.stroke();
        // 先置为非激活再挂 EditBox：避免 addComponent 立即触发 onLoad->_init 自动创建占位/文本 Label，
        // 否则后续对 eb.placeholder 赋值会写进引擎自动建的 Label，把占位显示成 [object Object]
        n.active = false;
        const eb = n.addComponent(EditBox);
        // 先不碰 inputMode/maxLength：其 setter 会调 _updateTextLabel/_updatePlaceholderLabel，若此时 textLabel/placeholderLabel 未挂，引擎会自动建默认文字为 "label" 的孤儿节点。先挂好自建 Label 再设。
        const tl = new Node('TEXT');
        tl.parent = n;
        tl.layer = n.layer;
        tl.addComponent(UITransform).setContentSize(w - 12, h);
        const tlab = tl.addComponent(Label);
        tlab.fontSize = 26; tlab.lineHeight = 30;
        tlab.color = new Color().fromHEX('#ffffff');
        tlab.horizontalAlign = Label.HorizontalAlign.CENTER;
        tlab.verticalAlign = Label.VerticalAlign.CENTER;
        tlab.string = '';  // 新建 Label 默认字符串为 'label'，必须显式置空，否则输入框会显示 label 字样
        const ph = new Node('PH');
        ph.parent = n;
        ph.layer = n.layer;
        ph.addComponent(UITransform).setContentSize(w - 12, h);
        const phlab = ph.addComponent(Label);
        phlab.fontSize = 20; phlab.lineHeight = 24;
        phlab.color = new Color().fromHEX('#8a8a8a');
        phlab.horizontalAlign = Label.HorizontalAlign.CENTER;
        phlab.verticalAlign = Label.VerticalAlign.CENTER;
        phlab.string = '数量';
        eb.textLabel = tlab;
        // 用 placeholderLabel 把自建占位 Label 挂给引擎（placeholder 是字符串属性，直接赋 Label 会变成 [object Object]）
        eb.placeholderLabel = phlab;
        // Label 挂好之后再设 inputMode/maxLength，避免引擎自动建孤儿 "label" 节点
        eb.inputMode = EditBox.InputMode.NUMERIC;
        eb.maxLength = 5;
        eb.node.on(EditBox.EventType.EDITING_DID_ENDED, this.commitEdit, this);
        eb.node.on(EditBox.EventType.EDITING_RETURN, this.commitEdit, this);
        this.$edit = eb;
        return eb;
    }

    // 点击数量标签：隐藏文本、浮出输入框并带入当前值
    private openEdit() {
        // 仅支持多选数量的卡(显示 +1 按钮)启用；单份装备(隐藏 +1)不受影响
        const lu = this.node.getChildByName('levelUp');
        if (lu && !lu.active) return;
        if (!this.playerItemCount || !this.stackCountNode) return;
        const eb = this.ensureEditBox();
        if (!eb) return;
        const cur = Number(this.playerItemCount.getComponent(Label).string) || 0;
        eb.string = cur > 0 ? cur + '' : '';
        this.playerItemCount.active = false;
        eb.node.active = true;
        eb.node.setSiblingIndex(9999);
    }

    // 输入结束：按可用总量夹紧后回写数量/剩余/选中集合
    private commitEdit() {
        if (!this.$edit || !this.$edit.node.active) return;
        const stackNode = this.stackCountNode;
        const itemNode = this.playerItemCount;
        const stack = Number(stackNode.getComponent(Label).string) || 0;
        const item = Number(itemNode.getComponent(Label).string) || 0;
        // 该素材可用总量：与 +1 保持“剩余+已选”和不变
        const total = Math.max(1, stack + item);
        let v = Math.floor(Number(this.$edit.string));
        if (!v || v < 1) v = 1;
        if (v > total) v = total;
        itemNode.getComponent(Label).string = v + '';
        stackNode.getComponent(Label).string = (total - v) + '';
        this.$edit.node.active = false;
        itemNode.active = true;
        if (this.SelectCardCtrl2 && this.SelectCardCtrl2.myMap) {
            const idNode = this.node.getChildByName('id');
            if (idNode) {
                const id = idNode.getComponent(Label).string;
                this.SelectCardCtrl2.myMap.set(id, v);
                const cong = this.node.getChildByName('cong');
                if (cong) cong.active = true;
                // 程序置勾不会触发 Button 的 click，避开 callback 的删除分支
                if (this.toggle && !this.toggle.isChecked) this.toggle.isChecked = true;
            }
        }
    }
}


