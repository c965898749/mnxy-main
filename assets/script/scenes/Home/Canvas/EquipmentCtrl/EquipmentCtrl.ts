import { _decorator, Component, director, Node } from 'cc';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { XilianCtrl } from '../XilianCtrl/XilianCtrl';
import { questionCrtl } from '../questionCrtl/questionCrtl';
const { ccclass, property } = _decorator;

@ccclass('EquipmentCtrl')
export class EquipmentCtrl extends Component {
    start() {

    }

    update(deltaTime: number) {

    }

    AddEquipment() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("AddEquipmentCtrl").active = true
    }

    // 打开背包
    async OpenHero() {
        AudioMgr.inst.playOneShot("sound/other/click");
        // this.node.active=false
        // this.node.parent.getChildByName("Equipment").active=true
        // const close = await util.message.load()
        // director.preloadScene("Equipment", () => {
        //     close()
        // })
        director.loadScene("Equipment")
    }

    //强化
    public async Qianhua() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("CardCrtl").active = false
        this.node.parent.getChildByName("qianghuaCtrl").active = true
    }

    //合成
    public hechen() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("CardCrtl").active = false
        this.node.parent.getChildByName("synthesisCtrl").active = true
    }

    public async xiLiang() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("XilianCtrl").active = true
    }

    public openSet() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("SetCtrl").active = true
    }

    public async opentianJian() {
        AudioMgr.inst.playOneShot("sound/other/click");
       this.node.parent.getChildByName("eqTianjianCtrl").active = true
    }

    public async qianghua() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("EquipmentCtrl").active = false
        this.node.parent.getChildByName("eqQianghuaCtrl").active = true
    }

    public async eqFengjieCtrl() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("eqFengjieCtrl").active = true
    }

    // 帮助/玩法介绍：复用 Canvas 下的 questionCrtl 节点，装备系统总览
    async questioy() {
        AudioMgr.inst.playOneShot("sound/other/click");
        const message = `<size=28><color=#FFD700>装备帮助 · 装备系统总览</color></size><br/><br/>

<size=24><color=#FFFFFF>一、我的装备</color><br/>
<color=#E0E0E0>部位：兵刃 / 防具 / 宝具 / 法器，护法详情页可穿戴并镶嵌宝石。</color><br/>
<color=#E0E0E0>品级十阶：凡器→法器→灵器→法宝→古宝→造物→灵宝→通天→玄天→仙器，品级越高属性与可镶宝石越强。</color><br/>
<color=#E0E0E0>宝石：兵刃镶太阳石/红玛瑙、防具镶月亮石/光芒石、宝具镶黑玉石/神秘石、法器专属风珠/血玉；宝石最高 Lv50，等级越高等级加成越高，不可合成。</color><br/><br/>

<size=24><color=#FFFFFF>二、装备强化</color><br/>
<color=#E0E0E0>选主装备＋从卡素材强化，消耗银两；强化后等级不得超过人物等级的 2 倍。</color><br/>
<color=#FF4444>注意：使用4星以上装备作素材时会二次确认，慎手滑。</color><br/><br/>

<size=24><color=#FFFFFF>三、装备打造</color><br/>
<color=#E0E0E0>四档打造奖池逐档开放：分别消耗 青铜 / 黑铁 / 紫金 / 晶石 锻造材料，随机获得装备；档位越高出货越好，4星以上装备有发光特效。</color><br/>
<color=#E0E0E0>商店可花灵石重置刷新；他人打造/购买高星装备会全服播报。</color><br/><br/>

<size=24><color=#FFFFFF>四、装备天匠</color><br/>
<color=#E0E0E0>凡器无法开启天匠，法器及以上可锻造；品级越高所需材料种类越多、消耗逐级递增。</color><br/>
<color=#E0E0E0>锻造圆满后，消耗突破材料晋升下一阶装备品级。</color><br/><br/>

<size=24><color=#FFFFFF>五、装备洗炼</color><br/>
<color=#E0E0E0>洗炼刷新装备附加属性：锋利/坚韧（物理）、火焰/火抗、毒素/毒抗、飞弹/弹抗、治愈等。</color><br/>
<color=#E0E0E0>四大套装效果：</color><color=#ffdd77>突击</color><color=#E0E0E0>增物理伤害、</color><color=#ffdd77>灵能</color><color=#E0E0E0>增飞弹/火焰/毒素伤害、</color><color=#77ddff>防护</color><color=#E0E0E0>减所受物理伤害、</color><color=#77ddff>御灵</color><color=#E0E0E0>减所受飞弹/火焰/毒素伤害；高于敌方对应项每点再额外 +0.1%。</color><br/><br/>

<size=24><color=#FFFFFF>六、装备分解</color><br/>
<color=#E0E0E0>多余装备可一键全选/批量分解，返还银两与锻造材料（青铜/黑铁/紫金/晶石）。</color><br/>
<color=#FF4444>注意：分解4星以上装备会二次确认。</color><br/><br/>

<size=24><color=#FFFFFF>七、装备技能（炼化领悟）</color><br/>
<color=#E0E0E0>用技能书领悟：初级书→普通（绿）、中级书→优秀（紫）、高级书→更高品质；每次确认随机领悟一个技能（先预览）。</color><br/>
<color=#E0E0E0>预览到心仪技能后，点保存消耗凝神石写入装备技能槽；技能数值＝效果值×技能等级。</color><br/>
<color=#E0E0E0>仙剑类技能（如万剑归宗）：只负责造剑，身上有剑的单位攻击后自动齐射，详见护法页帮助中的仙剑说明。</color>`
        const q = this.node.parent.getChildByName("questionCrtl")
        if (q) {
            q.getComponent(questionCrtl).read(message)
        }
    }
}


