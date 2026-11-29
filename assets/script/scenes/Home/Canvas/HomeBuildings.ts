import { _decorator, AudioClip, AudioSource, Button, Component, director, EventTouch, find, instantiate, Label, math, Node, Prefab, screen, Sprite, SpriteFrame, tween, UITransform, v3, Vec3 } from 'cc';
import { util } from '../../../util/util';
import { getConfig, getToken } from '../../../common/config/config';
import { AudioMgr } from "../../../util/resource/AudioMgr";
import { CharacterState, CharacterStateCreate } from '../../../game/fight/character/CharacterState';
import { LCoin } from '../../../common/common/Language';
import { HolPreLoad } from '../../../prefab/HolPreLoad';
import { HomeCanvas } from '../HomeCanvas';
import { Rewards } from '../rewards/Rewards';
import { TradeCtrl } from './TradeCtrl/TradeCtrl';
const { ccclass, property } = _decorator;

@ccclass('HomeBuildings')
export class HomeBuildings extends Component {
    /**mask的uitransform */
    @property(UITransform)
    maskUITransform: UITransform = null!

    @property(Node)
    expBar: Node
    /**跑马灯label */
    @property(Node)
    pmdNode: Node = null!

    /**跑马灯的UITransform */
    @property(UITransform)
    pmdUITransform: UITransform = null!

    @property(Label)
    noticeLabel

    //跑马灯移动速度
    @property()
    speed = 1
    @property(Node)
    Item: Node
    power: number = 0;
    notices = []
    initialized = false;
    /**跑马灯文本初始坐标 */
    private pmdOriginPos: Vec3 = null!
    @property(Node)
    btnDiaocan: Node = null;
    @property(Node)
    Tili: Node
    @property(Node)
    Huoli: Node
    @property(Node)
    energyLabel: Node//体力显示
    @property(Node)
    energyHuoliLabel: Node//活力力显示
    @property({ tooltip: "固定尺寸" })
    MaxEnergy = 5000//最大体力值
    // EnergyReturnTime: 600//体力回复时间
    timer = 0
    @property({ tooltip: "固定尺寸" })
    energy = 0
    huoliEnergy = 0
    @property(Node)
    introduceBack: Node
    @property(Node)
    introduceBack2: Node
    // onLoad() {
    //     let nodesToKeep = game.getPersistRootNodes() // 获取所有持久化节点
    //     nodesToKeep.forEach(node => {
    //         director.getScene().addChild(node); // 将节点重新添加到新场景中
    //     });
    // }
    protected async start() {
        // HolPreLoad 预加载进度条
        console.log(777)
        const holPreLoad = this.node.parent.getChildByName("HolPreLoad").getComponent(HolPreLoad)
        holPreLoad.setTips([
            "提示\n不同阵营之间相互克制，巧用阵营可以出奇制胜",
            "提示\n合理培养卡牌，低星卡牌也能发挥巨大作用",
            "提示\n记得领取每日奖励，积累资源更快成长",
            "提示\n闯关遇到瓶颈可以尝试调整上阵阵容",
            "提示\n完成成就任务可以获得丰厚额外奖励",
        ]);
        holPreLoad.setProcess(10)
        const config = getConfig()
        // 音乐们
        const musics = await util.bundle.loadDir<AudioClip>("sound/home", AudioClip)
        const music = musics[Math.floor(musics.length * Math.random())]
        let Canvas = find("Canvas")
        let audioSource = Canvas.getComponent(HomeCanvas).audioSource
        audioSource.clip = music
        audioSource.volume = config.volume * config.volumeDetail.home
        audioSource.play()
        holPreLoad.setProcess(30)
        if (this.isAroundChristmas()) {
            this.node.getChildByName("zhanhuan").getChildByName("zhanhuan2").active = true
            this.node.getChildByName("Conquer").getComponent(Sprite).spriteFrame =
                await util.bundle.load(`image/building/conquer2/spriteFrame`, SpriteFrame)
            this.node.getChildByName("Campaign").getComponent(Sprite).spriteFrame =
                await util.bundle.load(`image/building/zhangyi2/spriteFrame`, SpriteFrame)
            this.node.getChildByName("Shop").getComponent(Sprite).spriteFrame =
                await util.bundle.load(`image/building/shop2/spriteFrame`, SpriteFrame)
            this.node.getChildByName("Courage").getComponent(Sprite).spriteFrame =
                await util.bundle.load(`image/building/courage2/spriteFrame`, SpriteFrame)
        }
        holPreLoad.setProcess(50)
        // 当前进度
        let process = 50
        this.node.getChildByName("Top").getChildByName("Gold").getComponent(Label).string = LCoin(config.userData.gold)
        this.node.getChildByName("Top").getChildByName("Lv").getComponent(Label).string = "Lv " +
            util.sundry.formateNumber(config.userData.lv)
        // this.node.getChildByName("Top").getChildByName("Diamond").getChildByName("Label").getComponent(Label).string = config.userData.diamond + ""
        this.node.getChildByName("Top").getChildByName("Nickname").getComponent(Label).string = config.userData.nickname
        this.node.getChildByName("Top").getChildByName("Exp").getChildByName("ExpCount").getComponent(Label).string = config.userData.exp + "/1000"
        this.expBar.setScale(
            config.userData.exp / 1000,
            1,
            1
        )
        const create = config.userData.characters.filter(x => x.goIntoNum != 0)
        if (config.userData.gameImg) {
            this.node.getChildByName("Top").getChildByName("head_img").getChildByName("header_qitiandashen").getComponent(Sprite).spriteFrame =
                await util.bundle.load(config.userData.gameImg, SpriteFrame)
        }
        this.node.getChildByName("mid").getChildByName("user_win_count").getComponent(Label).string = config.userData.winCount + ""
        //初始化战力
        this.power = 0
        // 渲染队伍gameImg
        this.Item.children.forEach(n => n.children[0].getComponent(Sprite).spriteFrame = null)
        this.node.getChildByName("mid").getChildByName("user_card_count").getComponent(Label).string = config.userData.characters.length + "/" + config.userData.useCardCount
        for (let i = 0; i < create.length; i++) {
            var goIntoNum = create[i].goIntoNum
            this.Item.children[goIntoNum - 1].children[0].getComponent(Sprite).spriteFrame =
                await util.bundle.load(`game/texture/frames/hero/Header/${create[i].id}/spriteFrame`, SpriteFrame)
            this.power = this.power + parseInt(this.getZhanli(create[i]).toString())
        }
        //初始化跑马灯文本的位置
        //因为mask和label节点x锚点都是0，所以x坐标的初始位置是mask的长度
        let pos = this.pmdNode.getPosition()
        this.pmdOriginPos = v3(this.maskUITransform.width, pos.y, pos.z)
        this.pmdNode.setPosition(this.pmdOriginPos)
        // 监听进度条完成函数
        // 设置 100%
        //战力计算
        this.node.getChildByName("mid").getChildByName("user_fight_count").getComponent(Label).string = this.power + ""
        this.bindTradeEntry()
        holPreLoad.setProcess(100)
    }

    /**
     * 交易广场入口：other/Layout 下的 cave（原“洞府”）在场景里是个死按钮（Button.clickEvents 为空、全工程无人绑），
     * 直接复用它做入口，改名与绑事件都在运行时做，避免改 32 万行的 Home.scene
     */
    private bindTradeEntry() {
        const cave = this.node.getChildByName("other")?.getChildByName("Layout")?.getChildByName("cave")
        if (!cave) return
        const btn = cave.getComponent(Button)
        if (btn) {
            // 按压缩放反馈对齐同排的 chat/bag/seting（cave 预制里是 NONE）
            btn.transition = Button.Transition.SCALE
            btn.zoomScale = 0.8
        }
        // 先 off 再 on 防重复绑定
        cave.off("click")
        cave.on("click", this.openTrade, this)
        const lab = cave.getChildByName("Label")?.getComponent(Label)
        if (lab) lab.string = "交易"
    }

    public openTrade() {
        AudioMgr.inst.playOneShot("sound/other/click");
        TradeCtrl.open(0, 0)
        // 图标行是浮层，进面板后收起来，免得压在交易广场下面
        const other = this.node.getChildByName("other")
        if (other) other.active = false
    }

    isAroundChristmas(): boolean {
        // 获取当前本地时间的日期对象
        const today = new Date();

        // 提取月份（注意：getMonth() 返回 0-11，所以12月对应 11）
        const month = today.getMonth();
        // 提取日期（1-31）
        const day = today.getDate();

        // 圣诞节是12月25日，前后3天即 25-3=22 到 25+3=28
        // 所以判断条件：12月 且 日期在 22-28 之间
        return month === 11 && day >= 22 && day <= 28;
    }

    public getZhanli(create: CharacterStateCreate) {
        // let zhanli = propts[PART_PROPTS.GongJi] * 25 + propts[PART_PROPTS.FangYu] * 25 + propts[PART_PROPTS.XueLiang] + propts[PART_PROPTS.BaoJi] * 2 + 500 * propts[PART_PROPTS.ShanBi] + 300 * (propts[PART_PROPTS.HuoGong] + propts[PART_PROPTS.HuoKang] + propts[PART_PROPTS.BingGong] + propts[PART_PROPTS.BingKang])
        let zhanli = create.attack * 25 + create.defence ? create.defence * 25 : 0 + create.maxHp + 300 * create.speed
        return zhanli;
    }


    onEnable() {
        if (!this.initialized) {
            // 初始化代码
            this.initialized = true;
        } else {

            this.refresh()
        }

    }


    protected onDiaocanBtnClick() {
        AudioMgr.inst.playOneShot("sound/other/hongb");
        this.btnDiaocan.active = false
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
        fetch(config.ServerUrl.url + "hongb", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {

                    var map = data.data;
                    var user = map['user'];
                    const reward = map["rewards"];
                    config.userData.bronze1 = user.bronze1
                    config.userData.gold = user.gold
                    config.userData.diamond = user.diamond
                    config.userData.bronze = user.bronze
                    config.userData.darkSteel = user.darkSteel
                    config.userData.purpleGold = user.purpleGold
                    config.userData.crystal = user.crystal
                    config.userData.characters = user.characterList
                    localStorage.setItem("UserConfigData", JSON.stringify(config))
                    const rewardsFab = await util.bundle.load("prefab/rewards", Prefab)
                    const rewards = instantiate(rewardsFab)
                    this.node.parent.addChild(rewards)
                    await rewards
                        .getComponent(Rewards)
                        .read(reward)
                    // this.node.active = false
                    // find('Canvas').getComponent(HomeCanvas).audioSource.pause()
                    // this.node.parent.getChildByName("FightSuccess").active = true
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    async refresh() {
        this.btnDiaocan.active = false
        // 你的刷新逻辑
        console.log('节点被激活，正在刷新状态');
        // 例如，重新加载数据，更新UI等
        const config = getConfig()
        const create = config.userData.characters.filter(x => x.goIntoNum != 0)
        this.Item.children.forEach(n => n.children[0].getComponent(Sprite).spriteFrame = null)
        this.node.getChildByName("Top").getChildByName("Lv").getComponent(Label).string = "Lv " +
            util.sundry.formateNumber(config.userData.lv)
        this.node.getChildByName("Top").getChildByName("Gold").getComponent(Label).string =
            LCoin(config.userData.gold)
        //初始化战力
        this.power = 0
        // console.log(config.userData.gameImg, 444)
        if (config.userData.gameImg) {
            this.node.getChildByName("Top").getChildByName("head_img").getChildByName("header_qitiandashen").getComponent(Sprite).spriteFrame =
                await util.bundle.load(config.userData.gameImg, SpriteFrame)
        }
        for (let i = 0; i < create.length; i++) {
            var goIntoNum = create[i].goIntoNum
            this.Item.children[goIntoNum - 1].children[0].getComponent(Sprite).spriteFrame =
                await util.bundle.load(`game/texture/frames/hero/Header/${create[i].id}/spriteFrame`, SpriteFrame)
            this.power = this.power + parseInt(this.getZhanli(create[i]).toString())
        }
        this.node.getChildByName("mid").getChildByName("user_card_count").getComponent(Label).string = config.userData.characters.length + "/" + config.userData.useCardCount
        // this.node.getChildByName("Top").getChildByName("head_img").getChildByName("header_qitiandashen").getComponent(Sprite).spriteFrame =
        //     await util.bundle.load(config.userData.gameImg, SpriteFrame)
        this.node.getChildByName("mid").getChildByName("user_fight_count").getComponent(Label).string = this.power + ""
        this.node.getChildByName("mid").getChildByName("user_win_count").getComponent(Label).string = config.userData.winCount + ""
        this.expBar.setScale(
            config.userData.exp / 1000,
            1,
            1
        )
        this.node.getChildByName("Top").getChildByName("Exp").getChildByName("ExpCount").getComponent(Label).string = config.userData.exp + "/1000"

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
        fetch(config.ServerUrl.url + "isNewYear", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    if (data.data) {
                        this.btnDiaocan.active = true
                        tween(this.btnDiaocan).to(3, { x: 300, y: 220 }).to(3, { x: -300, y: 120 }).to(3, { x: 300, y: 20 }).to(3, { x: -300, y: -90 }).to(3, { x: 300, y: -80 }).to(3, { x: -300, y: -80 }).to(3, { x: 300, y: 20 }).to(3, { x: -300, y: 120 }).to(3, { x: 300, y: 220 }).to(3, { x: -300, y: 350 }).union().repeatForever().start()
                    }
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    async update(deltaTime: number) {
        if (this.timer >= 50) {
            this.setTili();
            // console.log("GetLeaveEnergyTime:", this.GetLeaveEnergyTime());
            this.timer = 0;
        }
        else {
            this.timer++;
        }
        const config = getConfig()
        await new Promise(res => setTimeout(res, 5000))
        if (this.pmdNode) {
            if (this.pmdNode.getPosition().x < -this.pmdUITransform.width) {
                //回到初始点
                //console.log(this.notices)
                if (this.notices.length > 0) {
                    this.noticeLabel.string = this.notices[0]
                    this.notices = this.notices.slice(1);
                } else {
                    const options = {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                    };
                    fetch(config.ServerUrl.url + "notice", options)
                        .then(response => {
                            if (!response.ok) {
                                throw new Error('Network response was not ok');
                            }
                            return response.json(); // 解析 JSON 响应
                        })
                        .then(async data => {
                            //console.log(data); // 处理响应数据
                            if (data.success == '1') {
                                this.notices = data.data
                            } else {
                                const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                            }
                        })
                        .catch(error => {
                            console.error('There was a problem with the fetch operation:', error);
                        }
                        );

                }
                this.pmdNode.setPosition(this.pmdOriginPos)
            } else {
                let originPos = this.pmdNode.getPosition()
                this.pmdNode.setPosition(v3(originPos.x - this.speed, originPos.y, originPos.z))
            }
        }
    }



    //体力系统
    setTili() {
        var EnergyReturnTime = 300
        this.energy = this.GetLeaveEnergy();
        this.huoliEnergy = this.GetLeaveHuoliEnergy();
        //cc.log(this.energy);
        var LeaveEnergy = this.GetLeaveEnergy();
        var LeaveHuoliEnergy = this.GetLeaveHuoliEnergy();
        var lastTime = parseInt(localStorage.getItem('LastGetTime1'));
        if (!lastTime) {
            lastTime = 0;
        }
        var lastTime2 = parseInt(localStorage.getItem('LastGetHuoliTime1'));
        if (!lastTime2) {
            lastTime2 = 0;
        }
        let nowTime = new Date().getTime();
        var tiliCount = Math.floor((nowTime - lastTime) / 1000 / EnergyReturnTime)
        var hiliCount = Math.floor((nowTime - lastTime2) / 1000 / EnergyReturnTime)
        // 修正问题2：移除多余的 Math.round，保证剩余秒数精确性
        var passedEnergySeconds = (nowTime - lastTime) / 1000; // 体力已流逝秒数
        var EnergyTime = EnergyReturnTime - (passedEnergySeconds % EnergyReturnTime); // 下次体力恢复剩余秒数
        // 活力下次恢复剩余秒数（同理，保持一致性）
        var passedHuoliSeconds = (nowTime - lastTime2) / 1000;
        var HuoliTime = EnergyReturnTime - (passedHuoliSeconds % EnergyReturnTime);
        if (tiliCount < 0) {
            tiliCount = 0;
        }
        if (hiliCount < 0) {
            hiliCount = 0;
        }
        this.SetLeaveEnergyTime(EnergyTime);
        this.SetLeaveEnergyHuoliTime(HuoliTime);
        if (tiliCount < 0) {
            tiliCount = 0;
        }
        if (hiliCount < 0) {
            hiliCount = 0;
        }
        if (this.energy > this.MaxEnergy) {
            let lastDate = this.GetLeaveEnergyTime();
            if (this.CheckLoginDate(lastDate)) {
                this.energy = this.MaxEnergy;
                this.SetLeaveEnergy(this.MaxEnergy);
            }
        } else if ((tiliCount + LeaveEnergy) >= this.MaxEnergy) {
            this.energy = this.MaxEnergy;
            localStorage.setItem('LastGetTime1', nowTime + "");
            this.SetLeaveEnergy(this.energy);
        } else if (tiliCount > 0) {
            this.energy = tiliCount + LeaveEnergy;
            localStorage.setItem('LastGetTime1', nowTime + "");
            this.SetLeaveEnergy(this.energy);
        }


        if (this.huoliEnergy > this.MaxEnergy) {
            let lastDate = this.GetLeaveHuoliEnergyTime();
            if (this.CheckLoginHuoliDate(lastDate)) {
                this.huoliEnergy = this.MaxEnergy;
                this.SetLeaveHuoliEnergy(this.MaxEnergy);
            }
        } else if ((hiliCount + LeaveHuoliEnergy) >= this.MaxEnergy) {
            this.huoliEnergy = this.MaxEnergy;
            localStorage.setItem('LastGetHuoliTime1', nowTime + "");
            this.SetLeaveHuoliEnergy(this.huoliEnergy);
        } else if (hiliCount > 0) {
            this.huoliEnergy = hiliCount + LeaveHuoliEnergy;
            localStorage.setItem('LastGetHuoliTime1', nowTime + "");
            this.SetLeaveHuoliEnergy(this.huoliEnergy);
        }



        if (this.energyLabel) {
            this.energyLabel.getComponent(Label).string = this.energy + "/" + this.MaxEnergy;
            this.Tili.setScale(
                this.energy / this.MaxEnergy,
                1,
                1
            )
        }
        if (this.energyHuoliLabel) {
            this.energyHuoliLabel.getComponent(Label).string = this.huoliEnergy + "/" + this.MaxEnergy;
            this.Huoli.setScale(
                this.huoliEnergy / this.MaxEnergy,
                1,
                1
            )
        }
    }

    //体力
    GetLeaveEnergy() {
        var key = 'Leave_EnergyNumber2';
        var str = localStorage.getItem(key);
        if (str) {
            return parseInt(str);
        }
        return 0;
    }
    GetLeaveHuoliEnergy() {
        var key = 'Leave_EnergyHuoliNumber2';
        var str = localStorage.getItem(key);
        if (str) {
            return parseInt(str);
        }
        return 0;
    }
    SetLeaveEnergy(i) {
        var key = 'Leave_EnergyNumber2';
        if (i < 0) {
            i = 0;
        }
        var value = i + "";
        localStorage.setItem(key, value);
    }
    SetLeaveHuoliEnergy(i) {
        if (i < 0) {
            i = 0;
        }
        var key = 'Leave_EnergyHuoliNumber2';
        var value = i + "";
        localStorage.setItem(key, value);
    }
    //体力获取时间
    GetLeaveEnergyTime() {
        var key = 'Leave_EnergyTimes1';
        var str = localStorage.getItem(key);
        if (str) {
            return parseInt(str);
        }
        return 600;
    }
    //体力获取时间
    GetLeaveHuoliEnergyTime() {
        var key = 'Leave_EnergyHuoliTimes1';
        var str = localStorage.getItem(key);
        if (str) {
            return parseInt(str);
        }
        return 600;
    }
    SetLeaveEnergyTime(i) {
        var key = 'Leave_EnergyTimes1';
        var value = i + "";
        localStorage.setItem(key, value);
    }
    SetLeaveEnergyHuoliTime(i) {
        var key = 'Leave_EnergyHuoliTimes1';
        var value = i + "";
        localStorage.setItem(key, value);
    }
    CheckLoginDate(time) {
        var lastTime = new Date(time);
        var now = new Date();
        if (now.getFullYear() !== lastTime.getFullYear() ||
            now.getMonth() !== lastTime.getMonth() ||
            now.getDate() !== lastTime.getDate()) {
            // this.needReset = true;
            return true;
        }
        // cc.log("不需要重置", lastTime.toDateString(), now.toDateString())
        return false;
    }
    CheckLoginHuoliDate(time) {
        var lastTime = new Date(time);
        var now = new Date();
        if (now.getFullYear() !== lastTime.getFullYear() ||
            now.getMonth() !== lastTime.getMonth() ||
            now.getDate() !== lastTime.getDate()) {
            // this.needReset = true;
            return true;
        }
        // cc.log("不需要重置", lastTime.toDateString(), now.toDateString())
        return false;
    }



    // protected onDestroy(): void {
    //     // 触摸事件销毁
    //     this.node.off(Node.EventType.TOUCH_MOVE, this.onNodeTouchMove, this)
    //     this.node.off(Node.EventType.TOUCH_END, this.onNodeTouchEnd, this)
    // }

    // private $FrameSize: math.Size

    // // 触摸移动场景
    // private $lastPositionX = -1
    // private onNodeTouchMove(event: EventTouch) {
    //     const currentPositionX = event.touch.getLocationX()
    //     if (this.$lastPositionX !== -1) {
    //         const positionX = this.node.position.x + (currentPositionX - this.$lastPositionX) * 0.9
    //         if (Math.abs(positionX) <= (1826 - this.$FrameSize.width) / 2)
    //             this.node.setPosition(
    //                 positionX,
    //                 this.node.position.y,
    //                 this.node.position.z
    //             )
    //     }
    //     this.$lastPositionX = currentPositionX
    //     return
    // }
    // private onNodeTouchEnd() {
    //     this.$lastPositionX = -1
    // }

    // 打开关卡选择场景
    public async OpenLevelMap() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("otherCtrl").active = false
        this.node.parent.getChildByName("JinjiCtrl").active = false
        this.node.parent.getChildByName("CardCrtl").active = false
        this.node.parent.getChildByName("EquipmentCtrl").active = false
        this.node.parent.getChildByName("ShopCtrl").active = false
        this.node.parent.getChildByName("PveCtrl").active = false
        this.node.parent.getChildByName("synthesisCtrl").active = false
        this.node.parent.getChildByName("MyFriendsCrtl").active = false
        this.node.parent.getChildByName("ArenaCrtl").active = false
        this.node.parent.getChildByName("ArenaApplyCrtl").active = false
        this.node.parent.getChildByName("ArenaDetailCrtl").active = false
        this.node.parent.getChildByName("MapCrtl").active = true
    }

    // 打开商店场景
    public async OpenShopMap() {
        AudioMgr.inst.playOneShot("sound/other/click");
    }

    // 打开勇气试炼
    public async OpenCourageMap() {
        AudioMgr.inst.playOneShot("sound/other/click");
    }

    // 打开抽卡界面
    public async OpenDrawCard() {
        AudioMgr.inst.playOneShot("sound/other/click");
    }


    // 打开征服之塔
    public async OpenConquer() {
        AudioMgr.inst.playOneShot("sound/other/click");
    }
    // 打开背包
    async OpenHero() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("otherCtrl").active = false
        this.node.parent.getChildByName("JinjiCtrl").active = false
        this.node.parent.getChildByName("MapCrtl").active = false
        this.node.parent.getChildByName("EquipmentCtrl").active = false
        this.node.parent.getChildByName("ShopCtrl").active = false
        this.node.parent.getChildByName("PveCtrl").active = false
        this.node.parent.getChildByName("synthesisCtrl").active = false
        this.node.parent.getChildByName("MyFriendsCrtl").active = false
        this.node.parent.getChildByName("MessageCrtl").active = false
        this.node.parent.getChildByName("ArenaCrtl").active = false
        this.node.parent.getChildByName("eqQianghuaCtrl").active = false
        this.node.parent.getChildByName("ArenaApplyCrtl").active = false
        this.node.parent.getChildByName("ArenaDetailCrtl").active = false
        this.node.parent.getChildByName("CardCrtl").active = true
    }


    // 打开召唤
    public async Zhaohuan() {
        //console.log(111)
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("RecruitCtrl").active = true
    }

    // d队伍
    public async Tiem() {
        //console.log(111)
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("TiemCtrl").active = true
    }
    //回到主页
    public async BackHome() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("RecruitCtrl").active = false
        this.node.parent.getChildByName("TiemCtrl").active = false
        this.node.parent.getChildByName("JinjiCtrl").active = false
        this.node.parent.getChildByName("JinjichangCtrl").active = false
        this.node.parent.getChildByName("qianghuaCtrl").active = false
        this.node.parent.getChildByName("otherCtrl").active = false
        this.node.parent.getChildByName("CardCrtl").active = false
        this.node.parent.getChildByName("MapCrtl").active = false
        this.node.parent.getChildByName("EquipmentCtrl").active = false
        this.node.parent.getChildByName("ShopCtrl").active = false
        this.node.parent.getChildByName("PveCtrl").active = false
        this.node.parent.getChildByName("eqQianghuaCtrl").active = false
        this.node.parent.getChildByName("synthesisCtrl").active = false
        this.node.parent.getChildByName("MyFriendsCrtl").active = false
        this.node.parent.getChildByName("MessageCrtl").active = false
        this.node.parent.getChildByName("ArenaCrtl").active = false
        this.node.parent.getChildByName("ArenaApplyCrtl").active = false
        this.node.parent.getChildByName("ArenaDetailCrtl").active = false
        this.node.parent.getChildByName("Buildings").active = true
    }
    //挑战
    public async Tiaozhan() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("otherCtrl").active = false
        this.node.parent.getChildByName("CardCrtl").active = false
        this.node.parent.getChildByName("MapCrtl").active = false
        this.node.parent.getChildByName("EquipmentCtrl").active = false
        this.node.parent.getChildByName("ShopCtrl").active = false
        this.node.parent.getChildByName("PveCtrl").active = false
        this.node.parent.getChildByName("synthesisCtrl").active = false
        this.node.parent.getChildByName("MessageCrtl").active = false
        this.node.parent.getChildByName("qianghuaCtrl").active = false
        this.node.parent.getChildByName("eqQianghuaCtrl").active = false
        this.node.parent.getChildByName("ArenaApplyCrtl").active = false
        this.node.parent.getChildByName("ArenaDetailCrtl").active = false
        this.node.parent.getChildByName("JinjiCtrl").active = true
    }

    //强化
    public async Qianhua() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("qianghuaCtrl").active = true
    }

    //强化
    public async Other() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("JinjiCtrl").active = false
        this.node.parent.getChildByName("CardCrtl").active = false
        this.node.parent.getChildByName("MapCrtl").active = false
        this.node.parent.getChildByName("EquipmentCtrl").active = false
        this.node.parent.getChildByName("ShopCtrl").active = false
        this.node.parent.getChildByName("PveCtrl").active = false
        this.node.parent.getChildByName("eqQianghuaCtrl").active = false
        this.node.parent.getChildByName("synthesisCtrl").active = false
        this.node.parent.getChildByName("MyFriendsCrtl").active = false
        this.node.parent.getChildByName("MessageCrtl").active = false
        this.node.parent.getChildByName("ArenaCrtl").active = false
        this.node.parent.getChildByName("ArenaApplyCrtl").active = false
        this.node.parent.getChildByName("ArenaDetailCrtl").active = false
        this.node.parent.getChildByName("otherCtrl").active = true
    }

    //强化
    public async OpenEquipment() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("JinjiCtrl").active = false
        this.node.parent.getChildByName("CardCrtl").active = false
        this.node.parent.getChildByName("MapCrtl").active = false
        this.node.parent.getChildByName("otherCtrl").active = false
        this.node.parent.getChildByName("ShopCtrl").active = false
        this.node.parent.getChildByName("PveCtrl").active = false
        this.node.parent.getChildByName("eqQianghuaCtrl").active = false
        this.node.parent.getChildByName("synthesisCtrl").active = false
        this.node.parent.getChildByName("MyFriendsCrtl").active = false
        this.node.parent.getChildByName("MessageCrtl").active = false
        this.node.parent.getChildByName("ArenaCrtl").active = false
        this.node.parent.getChildByName("ArenaApplyCrtl").active = false
        this.node.parent.getChildByName("ArenaDetailCrtl").active = false
        this.node.parent.getChildByName("EquipmentCtrl").active = true
    }

    public async OpenShop() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("Buildings").active = false
        this.node.parent.getChildByName("JinjiCtrl").active = false
        this.node.parent.getChildByName("CardCrtl").active = false
        this.node.parent.getChildByName("MapCrtl").active = false
        this.node.parent.getChildByName("otherCtrl").active = false
        this.node.parent.getChildByName("EquipmentCtrl").active = false
        this.node.parent.getChildByName("PveCtrl").active = false
        this.node.parent.getChildByName("eqQianghuaCtrl").active = false
        this.node.parent.getChildByName("synthesisCtrl").active = false
        this.node.parent.getChildByName("MyFriendsCrtl").active = false
        this.node.parent.getChildByName("MessageCrtl").active = false
        this.node.parent.getChildByName("ArenaCrtl").active = false
        this.node.parent.getChildByName("ArenaApplyCrtl").active = false
        this.node.parent.getChildByName("ArenaDetailCrtl").active = false
        this.node.parent.getChildByName("ShopCtrl").active = true
    }



    public jianLi() {
        AudioMgr.inst.playOneShot("sound/other/click");
        // this.node.parent.getChildByName("SignInCtrl").active = true
        // this.node.parent.getChildByName("SignInCtrl").scale = new Vec3(0, 0, 0)
        // tween(this.node.parent.getChildByName("SignInCtrl"))
        //     .to(1, { scale: new Vec3(1, 1, 1) }, { easing: 'elasticOut' })
        //     .start();
        this.node.parent.getChildByName("DailyView").active = true
        this.node.parent.getChildByName("DailyView").scale = new Vec3(0, 0, 0)
        tween(this.node.parent.getChildByName("DailyView"))
            .to(1, { scale: new Vec3(1, 1, 1) }, { easing: 'elasticOut' })
            .start();
    }

    openUserInfo() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("UserInfoCrtl").active = true
    }

    openCeremonialGiftView() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("CeremonialGiftView").active = true
    }

    closentroduceBack() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack.active = false
    }
    openIntroduce() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack.active = true
    }
    closentroduceBack2() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack2.active = false
    }
    openIntroduce2() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.introduceBack2.active = true
    }
    public openOther() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.getChildByName("other").active = !this.node.getChildByName("other").active
    }


    public openSet() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("SetCtrl").active = true
        this.node.getChildByName("other").active = !this.node.getChildByName("other").active
    }

    public openChat() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.parent.getChildByName("ChatCrtl").active = true
        this.node.getChildByName("other").active = !this.node.getChildByName("other").active
    }

    openBag() {
        AudioMgr.inst.playOneShot("sound/other/click");
        director.loadScene("BagCrtl")
    }

    clickUseFun(event: Event, itemId: string) {
        // useBagItem
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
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
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    // useBagItem 返回的是 { rewards, user } 结构（与 receive/本文件上方那处一致），
                    // 早期这里直接把 data.data 当 UserInfo 用，characterList/gold/tiliCount 全取到 undefined，
                    // config.userData.characters 被写成 undefined → 一 refresh 首页卡组就“全部清空”（服务端数据没丢，只是本地缓存被覆盖）
                    const payload = data.data || {};
                    const userInfo = payload.user || payload;
                    // 兜底：只有确实拿到用户快照才覆盖本地资产，任何一次异常返回都不允许把卡组/货币写空
                    if (userInfo && userInfo.characterList) {
                        config.userData.gold = userInfo.gold
                        config.userData.characters = userInfo.characterList
                        localStorage.setItem("UserConfigData", JSON.stringify(config))
                        localStorage.setItem('Leave_EnergyNumber2', userInfo.tiliCount + "");
                        localStorage.setItem('LastGetTime1', userInfo.tiliCountTime + "");
                        localStorage.setItem('LastGetHuoliTime1', userInfo.huoliCountTime + "");
                        localStorage.setItem('Leave_EnergyHuoliNumber2', userInfo.huoliCount + "");
                    }
                    // const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
                this.refresh()
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );
    }
}

