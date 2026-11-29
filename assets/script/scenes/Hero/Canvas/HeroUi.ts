import { _decorator, Component, director, EventMouse, Node } from 'cc';
import { util } from '../../../util/util';
import { getConfig } from '../../../common/config/config';
import { HeroAllHeros } from './HeroAllHeros';
import { CharacterStateCreate } from '../../../game/fight/character/CharacterState';
import { CharacterEnum } from '../../../game/fight/character/CharacterEnum';
import { AudioMgr } from '../../../util/resource/AudioMgr';
import { menuView } from '../../../common/common/menuView';
import { questionCrtl } from '../../Home/Canvas/questionCrtl/questionCrtl';
const { ccclass, property } = _decorator;

@ccclass('HeroUi')
export class HeroUi extends Component {

    // 星级下拉组件节点（用于 start 绑定/onDestroy 解绑事件）
    private $menuNode: Node = null

    // 本页的下拉选项：星级筛选（含“全部”复位），由外部传给 menuView，不再依赖其内置列表
    private static readonly STAR_OPTIONS = ['全部', '5星', '4.5星', '4星', '3.5星', '3星', '2.5星', '2星', '1.5星', '1星'];

    protected start() {
        // 代码内接线星级筛选：按节点名直接取 Ui 下的 menuView 预制体实例（不依赖编辑器 ClickEvent 接线）
        const menuNode = this.node.getChildByName("menuView")
        if (menuNode) {
            this.$menuNode = menuNode
            const comp = menuNode.getComponent(menuView)
            if (comp) comp.setItems(HeroUi.STAR_OPTIONS)
            this.$menuNode.on('menu-selected', this.filterByStar, this)
        }
    }

    protected onDestroy() {
        if (this.$menuNode && this.$menuNode.isValid) {
            this.$menuNode.off('menu-selected', this.filterByStar, this)
        }
        this.$menuNode = null
    }

    // 回到主页
    async GoBack() {
        AudioMgr.inst.playOneShot("sound/other/click");
        const close = await util.message.load()
        director.preloadScene("Home", () => close())
        director.loadScene("Home")
    }

    // 帮助/玩法说明弹框：复用 Hero 场景 Canvas 下的 questionCrtl 节点（与 Home 各面板 questry 同款写法）
    async questioy() {
        AudioMgr.inst.playOneShot("sound/other/click");
        const message = `<size=28><color=#FFD700>护法帮助 · 技能 / 属性 / 种族 / 仙剑</color></size><br/><br/>

<size=24><color=#FFFFFF>一、技能效果分类</color><br/>
<color=#FF6B6B>火焰伤害</color><color=#E0E0E0>：火系技能伤害，可被魔法护盾格挡，受“火焰伤害增/减”buff影响。</color><br/>
<color=#44aaff>飞弹伤害</color><color=#E0E0E0>：弹道类伤害，可被魔法护盾格挡；铜仙剑的“飞弹抗性降低”放大的就是这类伤害。</color><br/>
<color=#88ff88>中毒伤害</color><color=#E0E0E0>：毒系伤害（紫仙剑、毒系技能），可被魔法护盾格挡，受“毒素伤害增/减”buff影响。</color><br/>
<color=#FFD700>治疗</color><color=#E0E0E0>：生命回复（含吸血转化），受装备治愈效率与“受到治疗增/减”buff影响。</color><br/>
<color=#E0E0E0>备注：物理伤害由【防护】减免、火焰/飞弹/中毒由【御灵】减免；【突击】增物理伤害、【灵能】增火焰/飞弹/中毒伤害，面板高于敌方对应项还会额外加成。</color><br/><br/>

<size=24><color=#FFFFFF>二、卡牌属性</color><br/>
<color=#E0E0E0>生命 / 攻击 / 防御 / 速度 / 穿透 / 格挡：基础值＋每级成长，不同卡成长不同，品质越高成长越好。</color><br/>
<color=#E0E0E0>速度决定出手顺序；穿透削弱对方防御的减伤效果。</color><br/>
<color=#E0E0E0>等级＋星级共同决定技能等级，技能数值随技能等级提升；协同技需与指定搭档同队才生效。</color><br/>
<color=#E0E0E0>飞升：满级后提升等级上限，每次＋5级，每级生命/攻击/防御/速度＋5%。</color><br/><br/>

<size=24><color=#FFFFFF>三、四大种族区别</color><br/>
<color=#bb77ff>仙族</color><color=#E0E0E0>：代表 三圣母·遁让——受飞弹/火焰/中毒重击时，概率与后场未阵亡仙族护法换位躲伤。</color><br/>
<color=#ff4444>妖族</color><color=#E0E0E0>：大鹏金翅雕登场提速全体妖族；王天君对妖族触发斩杀；地藏·审死优先献祭妖族队友。</color><br/>
<color=#44ee44>兽族</color><color=#E0E0E0>：白虎·血战到底在兽族死亡时全队叠生命上限/攻击；哮天犬·月之暗面与兽族队友分担伤害；青龙·龙威吸取兽族队友生命转护盾。</color><br/>
<color=#00E5FF>人族</color><color=#E0E0E0>：轩辕·吾乃轩辕对敌我全体追加伤害，人族越多敌方受伤越高、我方受伤越低。</color><br/>
<color=#E0E0E0>种族主要影响“同族联动技能”的加成与作用对象；本页顶部阵容按钮可按种族筛选。</color><br/><br/>

<size=24><color=#FFFFFF>四、护法操作速查</color><br/>
<color=#E0E0E0>上阵：卡牌详情设为上阵，编队最多5张；部分在场上场，其余场下待命，场上阵亡或遇换位/召入场类效果时场下单位补位。</color><br/>
<color=#E0E0E0>星级：在“强化”中用重复卡素材积累升星经验、搭银两提升星级（含半星），星级越高属性越强、技能等级越高。</color><br/>
<color=#E0E0E0>飞升：满级后服飞升丹提升等级上限，每次＋5级、每级生命/攻击/防御/速度＋5%；第2次起丹消耗每次×3。</color><br/>
<color=#E0E0E0>合成：统一消耗5张满级卡；素材星级全同→产出高半星卡，星级不一→产出素材内最高星；飞升卡作普通合成素材不返经验珠。</color><br/>
<color=#E0E0E0>图谱合成：消耗图谱指定的5张满级卡，产出图谱指定卡，返还20%对应经验珠。</color><br/>
<color=#E0E0E0>吸纳：主卡吸纳另一张卡获取其经验等级，吸纳卡等级须高于目标卡；目标卡满级无法吸纳，吸纳卡等级超目标卡上限时先确认。</color><br/>
<color=#E0E0E0>重生：消耗洗髓丹重置卡牌初始状态，返还20%的经验和飞升丹。</color><br/><br/>

<size=24><color=#FFFFFF>五、FAQ · 5把仙剑是什么？</color><br/>
<color=#E0E0E0>单个单位最多持有5把仙剑，整场不消失、同种可叠加；每把伤害＝持有者攻击×50%。</color><br/>
<color=#FFD700>金剑</color><color=#E0E0E0>＝真实伤害；</color><color=#88ff88>紫剑</color><color=#E0E0E0>＝中毒伤害；</color><color=#FF6B6B>火剑</color><color=#E0E0E0>＝火焰伤害；</color><color=#bb77ff>吸血剑</color><color=#E0E0E0>＝物理伤害并等额回血；</color><color=#44aaff>铜剑</color><color=#E0E0E0>＝目标飞弹抗性降50%（3回合）。</color><br/>
<color=#E0E0E0>获得来源：装备技能“万剑归宗”攻击时概率生成；青霞·朝紫慕青在场下时每回合开始概率召唤。</color><br/>
<color=#E0E0E0>齐射：任何身上有剑的单位每次攻击后都会把剑全部齐射出去（与是否装备万剑归宗无关）。</color><br/>
<color=#E0E0E0>合击：青霞在场下时，场上带剑护法攻击有概率召集场下全体仙剑一同齐射目标。</color>`
        const q = this.node.parent.getChildByName("questionCrtl")
        if (q) {
            q.getComponent(questionCrtl).read(message)
        }
    }

    // 当前过滤阵容
    private $currentCamp: string = ""
    // 当前过滤星级（menuView 下拉选择，null 表示全部）
    private $currentStar: number = null
    // 阵容/星级共用的实际过滤：两个条件同时生效，未设置的跳过
    private applyFilter(queue: CharacterStateCreate[]) {
        if (this.$currentCamp) queue = queue.filter(c => CharacterEnum[c.id] ? CharacterEnum[c.id].CharacterCamp === this.$currentCamp : c.camp === this.$currentCamp)
        if (this.$currentStar != null) queue = queue.filter(c => c.star === this.$currentStar)
        return queue
    }
    // 星级过滤（由 menuView 选项文字驱动，如 "5星"/"4.5星"/"全部"）
    async filterByStar(text: string) {
        const allHeros = this.node.parent.getChildByName("AllHeros").getComponent(HeroAllHeros)
        this.$currentStar = (text && text !== "全部") ? parseFloat(text.replace("星", "")) : null
        const config = getConfig()
        const close = await util.message.load()
        await allHeros.render(this.applyFilter(config.userData.characters.slice()))
        close()
    }
    // 阵容过滤
    async filterByCamp(e: EventMouse, camp: string) {
        const allHeros = this.node.parent.getChildByName("AllHeros").getComponent(HeroAllHeros)
        let cahracterQueue: CharacterStateCreate[] = []
        this.node.children.forEach(node => {
            const lightNode = node.getChildByName("Light")
            if (lightNode) lightNode.active = false
        })
        if (this.$currentCamp === camp) {
            // 取消选中：先清空阵营条件，再过滤渲染，才能展示全部（仍受星级过滤约束）
            this.$currentCamp = ""
            const config = getConfig()
            const close = await util.message.load()
            cahracterQueue = cahracterQueue.concat(config.userData.characters)
            cahracterQueue = this.applyFilter(cahracterQueue)
            await allHeros.render(cahracterQueue)
            close()
        } else {
            //   const meta = CharacterEnum[create.id]
            this.$currentCamp = camp
            const config = getConfig()
            const close = await util.message.load()
            cahracterQueue = cahracterQueue.concat(config.userData.characters)
            cahracterQueue = this.applyFilter(cahracterQueue)
            await allHeros.render(cahracterQueue)
            close()
            e.target.getChildByName("Light").active = true
        }
    }
}

