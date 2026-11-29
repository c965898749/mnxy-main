import { _decorator, Button, Component, Label, Node, Prefab, sp, Sprite, SpriteFrame, tween, v3 } from 'cc';
import { getConfig, getToken } from 'db://assets/script/common/config/config';
import { CharacterStateCreate } from 'db://assets/script/game/fight/character/CharacterState';
import { AudioMgr } from 'db://assets/script/util/resource/AudioMgr';
import { util } from 'db://assets/script/util/util';
import { SelectCardCtrl } from '../qianghua/SelectCardCtrl';
import { RecuitCardItem } from '../RecruitCard/RecuitCardItem';
import { CharacterEnum } from 'db://assets/script/game/fight/character/CharacterEnum';
import { questionCrtl } from '../questionCrtl/questionCrtl';
const { ccclass, property } = _decorator;

@ccclass('synthesisCtrl')
export class synthesisCtrl extends Component {
    @property({ type: Node, tooltip: "招募单张抽卡" }) onceCard: Node = null;
    @property({ type: Node, tooltip: "任务列表" }) ContentNode: Node = null;
    @property({ type: Node, tooltip: "任务列表" }) ContentNode2: Node = null;
    @property({ type: Button }) buttonOk: Button = null;
    @property(Node)
    hechen: Node
    @property(Node)
    tuPu: Node
    @property(Node)
    chouKa: Node
    @property(Node)
    noTupuhecheng: Node
    @property(Node)
    tupuhecheng: Node
    @property(Node)
    z1: Node
    z1Id = null
    @property(Node)
    z2: Node
    z2Id = null
    @property(Node)
    z3: Node
    z3Id = null
    @property(Node)
    z4: Node
    z4Id = null
    @property(Node)
    z5: Node
    z5Id = null
    @property(Node)
    Star: Node
    @property(Node)
    Gold1: Node
    @property(Node)
    Gold2: Node
    @property(Node)
    t1: Node
    @property(Node)
    t2: Node
    @property(Node)
    t3: Node
    @property(Node)
    t4: Node
    @property(Node)
    t5: Node
    @property(Node)
    t6: Node
    @property(Node)
    others: Node
    tuPuhenchenList = []
    index = 0
    henc = false;
    public cahracterQueue: CharacterStateCreate[] = []
    start() {
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            // token: token,
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "tuPuhenchenList", options)
            .then(response => {

                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    this.tuPuhenchenList = data.data
                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    update(deltaTime: number) {

    }

    async hechenBtn() {
        AudioMgr.inst.playOneShot("sound/other/click");
        if (this.z1Id == null || this.z2Id == null || this.z3Id == null || this.z4Id == null || this.z5Id == null) {
            return await util.message.prompt({ message: "请选择合成卡" })
        }
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            str: this.z1Id + "," + this.z2Id + "," + this.z3Id + "," + this.z4Id + "," + this.z5Id
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "findHechenCard", options)
            .then(response => {

                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    let hut = this.hechen.getComponent(sp.Skeleton)
                    hut.node.active = true
                    AudioMgr.inst.playOneShot("sound/other/getcard");
                    hut.setAnimation(0, "animation", false)
                    tween(this.z1)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    tween(this.z2)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    tween(this.z3)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    tween(this.z4)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    tween(this.z5)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    hut.setCompleteListener(() => {
                        hut.node.active = false;
                        this.z1.position = v3(3.955, -150.385)
                        this.z2.position = v3(-241.24, 5.932)
                        this.z3.position = v3(247.172, 7.91)
                        this.z4.position = v3(-213.557, 290.674)
                        this.z5.position = v3(191.805, 300.561)
                        this.z1Id = null
                        this.z1.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
                        this.z2Id = null
                        this.z2.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
                        this.z3Id = null
                        this.z3.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
                        this.z4Id = null
                        this.z4.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
                        this.z5Id = null
                        this.z5.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
                    })
                    var map = data.data;
                    let dto = map['dto'];
                    let user = map['user'];
                    // 合成召唤消耗材料英雄后回填刷新后的装备列表，避免同一会话内 hero 显示残留
                    if (user.eqCharactersList) config.userData.equipments = user.eqCharactersList
                    this.onceCard.active = true;
                    if (this.onceCard.children.length > 0) {
                        let comp = this.onceCard.getChildByName("RecuitCardItem").getComponent(RecuitCardItem);
                        comp.init(dto.hero, () => {
                            this.buttonOk.node.active = true;
                        });
                        config.userData.characters = dto.characters
                        config.userData.gold = user.gold
                        localStorage.setItem("UserConfigData", JSON.stringify(config))
                    } else {
                        const nodePool = util.resource.getNodePool(
                            await util.bundle.load("/prefab/RecuitCardItem", Prefab)
                        )
                        const node = nodePool.get()
                        const characterAvatar = node.getComponent(RecuitCardItem)
                        this.onceCard.addChild(node)
                        characterAvatar.init(dto.hero, () => {
                            this.buttonOk.node.active = true;
                        });
                        config.userData.characters = dto.characters
                        config.userData.gold = user.gold
                        localStorage.setItem("UserConfigData", JSON.stringify(config))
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
    async hechenBtn2() {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        const token = getToken()
        const postData = {
            token: token,
            userId: config.userData.userId,
            id: this.tuPuhenchenList[this.index].id
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };
        fetch(config.ServerUrl.url + "hechenCard", options)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json(); // 解析 JSON 响应
            })
            .then(async data => {
                if (data.success == '1') {
                    let hut = this.hechen.getComponent(sp.Skeleton)
                    hut.node.active = true
                    AudioMgr.inst.playOneShot("sound/other/getcard");
                    hut.setAnimation(0, "animation", false)
                    tween(this.t1)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    tween(this.t2)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    tween(this.t3)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    tween(this.t4)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    tween(this.t5)
                        .to(0.5, { position: v3(0, 116.665) })
                        .start();
                    hut.setCompleteListener(() => {
                        hut.node.active = false;
                        this.t1.position = v3(3.955, -150.385)
                        this.t2.position = v3(-241.24, 5.932)
                        this.t3.position = v3(247.172, 7.91)
                        this.t4.position = v3(-213.557, 290.674)
                        this.t5.position = v3(191.805, 300.561)
                    })
                    var map = data.data;
                    let dto = map['dto'];
                    let user = map['user'];
                    // 合成消耗材料英雄后回填刷新后的装备列表，避免同一会话内 hero 显示残留
                    if (user.eqCharactersList) config.userData.equipments = user.eqCharactersList
                    this.onceCard.active = true;
                    // AudioMgr.inst.playOneShot("sound/other/click");
                    if (this.onceCard.children.length > 0) {
                        let comp = this.onceCard.getChildByName("RecuitCardItem").getComponent(RecuitCardItem);
                        comp.init(dto.hero, () => {
                            this.buttonOk.node.active = true;
                        });
                        config.userData.characters = dto.characters
                        config.userData.gold = user.gold
                        localStorage.setItem("UserConfigData", JSON.stringify(config))
                    } else {
                        const nodePool = util.resource.getNodePool(
                            await util.bundle.load("/prefab/RecuitCardItem", Prefab)
                        )
                        const node = nodePool.get()
                        const characterAvatar = node.getComponent(RecuitCardItem)
                        this.onceCard.addChild(node)
                        // AudioMgr.inst.playOneShot("sound/other/getcard");
                        characterAvatar.init(dto.hero, () => {
                            this.buttonOk.node.active = true;
                        });
                        config.userData.characters = dto.characters
                        config.userData.gold = user.gold
                        localStorage.setItem("UserConfigData", JSON.stringify(config))
                    }

                } else {
                    const close = util.message.confirm({ message: data.errorMsg || "服务器异常" })
                }
            })
            .catch(error => {
                //console.error('There was a problem with the fetch operation:', error);
            }
            );
    }

    isOk() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.onceCard.removeAllChildren();
        this.buttonOk.node.active = false;
        this.onceCard.active = false;
    }

    async tuPuBtn() {
        AudioMgr.inst.playOneShot("sound/other/click");
        if (this.henc) {
            this.tuPu.getComponent(Sprite).spriteFrame = await util.bundle.load('image/synthesis/h1/spriteFrame', SpriteFrame)
            this.chouKa.getComponent(Sprite).spriteFrame = await util.bundle.load('image/synthesis/synthesis/spriteFrame', SpriteFrame)
            this.noTupuhecheng.active = true;
            this.tupuhecheng.active = false
        } else {
            this.tuPu.getComponent(Sprite).spriteFrame = await util.bundle.load('image/synthesis/h2/spriteFrame', SpriteFrame)
            this.chouKa.getComponent(Sprite).spriteFrame = await util.bundle.load('image/synthesis/synthesis2/spriteFrame', SpriteFrame)
            this.noTupuhecheng.active = false;
            this.tupuhecheng.active = true
            const nodePool = util.resource.getNodePool(
                await util.bundle.load("prefab/HolCharacterAvatar", Prefab)
            )
            const childrens = [...this.ContentNode.children]
            for (let i = 0; i < childrens.length; i++) {
                const node = childrens[i];
                node.off("click")
                node.getComponent(Button).transition = 0
                nodePool.put(node)
            }
            for (let i = 0; i < this.tuPuhenchenList.length; i++) {
                let character = this.tuPuhenchenList[i]
                const node = nodePool.get()
                node.getChildByName("Avatar").getComponent(Sprite).spriteFrame = await util.bundle.load(`game/texture/frames/hero/Header/${character.id}/spriteFrame`, SpriteFrame)
                node.getComponent(Button).transition = 3
                node.getComponent(Button).zoomScale = 0.9
                this.ContentNode.addChild(node)
                // 绑定事件
                node.on("click", () => this.tupuhenchen(character.id))
                if (i >= 18) {
                    break
                }
                continue
            }
        }
        this.henc = !this.henc
    }

    async tupuhenchen(id) {
        AudioMgr.inst.playOneShot("sound/other/click");
        let i = this.tuPuhenchenList.findIndex(x => x.id == id)
        this.index = i
        let tuCharacter = this.tuPuhenchenList[i].materials
        this.t1.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
            await util.bundle.load(`game/texture/frames/hero/Header/${tuCharacter[0].id}/spriteFrame`, SpriteFrame)

        this.t2.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
            await util.bundle.load('game/texture/frames/hero/Header/' + tuCharacter[1].id + '/spriteFrame', SpriteFrame)

        this.t3.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
            await util.bundle.load('game/texture/frames/hero/Header/' + tuCharacter[2].id + '/spriteFrame', SpriteFrame)

        this.t4.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
            await util.bundle.load('game/texture/frames/hero/Header/' + tuCharacter[3].id + '/spriteFrame', SpriteFrame)

        this.t5.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
            await util.bundle.load('game/texture/frames/hero/Header/' + tuCharacter[4].id + '/spriteFrame', SpriteFrame)

        this.t6.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
            await util.bundle.load('game/texture/frames/hero/Header/' + id + '/spriteFrame', SpriteFrame)
        this.Gold2.getComponent(Label).string = "本次合成需要" + this.tuPuhenchenList[i].extraCost + "银两"
    }

    goback() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.node.active = false;
        this.node.parent.getChildByName("CardCrtl").active = true
    }

    public async zhuSelectCard(event: Event, customEventData: string) {
        AudioMgr.inst.playOneShot("sound/other/click");
        const config = getConfig()
        this.cahracterQueue = []
        this.cahracterQueue = config.userData.characters
        const myMap = new Map<string, number>();
        if (this.z1Id) {
            myMap.set(this.z1Id, (myMap.get(this.z1Id) || 0) + 1);
        }
        if (this.z2Id) {
            myMap.set(this.z2Id, (myMap.get(this.z2Id) || 0) + 1);
        }
        if (this.z3Id) {
            myMap.set(this.z3Id, (myMap.get(this.z3Id) || 0) + 1);
        }
        if (this.z4Id) {
            myMap.set(this.z4Id, (myMap.get(this.z4Id) || 0) + 1);
        }
        if (this.z5Id) {
            myMap.set(this.z5Id, (myMap.get(this.z5Id) || 0) + 1);
        }
        for (const [key, value] of myMap.entries()) {
            this.cahracterQueue = this.cahracterQueue.filter(x => {
                if (key == x.id && x.stackCount - value < 0) return false;
                return true;
            });
            this.cahracterQueue.forEach(x => {
                if (x.id === key) {
                    x.stackCount -= value;
                    x.lv=1;
                }
            });
        }
        await this.render(this.cahracterQueue, customEventData)
    }

    async render(characterQueue: CharacterStateCreate[], z: string) {
        await this.node.parent.getChildByName("SelectCardCtrl")
            .getComponent(SelectCardCtrl)
            .render(characterQueue, async (c, n) => {
                n.active = false
                this.clickFun(c, z)
                return
            })
    }

    async clickFun(create, z) {
        var id = create.id
        AudioMgr.inst.playOneShot("sound/other/click");
        if ("z1" == z) {
            this.z1Id = id
            this.z1.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
                await util.bundle.load(`game/texture/frames/hero/Header/${create.id}/spriteFrame`, SpriteFrame)
            console.log(11)
        } else if ("z2" == z) {
            this.z2Id = id
            this.z2.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
                await util.bundle.load('game/texture/frames/hero/Header/' + create.id + '/spriteFrame', SpriteFrame)
        } else if ("z3" == z) {
            this.z3Id = id
            this.z3.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
                await util.bundle.load('game/texture/frames/hero/Header/' + create.id + '/spriteFrame', SpriteFrame)
        } else if ("z4" == z) {
            this.z4Id = id
            this.z4.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
                await util.bundle.load('game/texture/frames/hero/Header/' + create.id + '/spriteFrame', SpriteFrame)
        } else if ("z5" == z) {
            this.z5Id = id
            this.z5.getChildByName("Avatar").getComponent(Sprite).spriteFrame =
                await util.bundle.load('game/texture/frames/hero/Header/' + create.id + '/spriteFrame', SpriteFrame)
        }
        if (this.z1Id != null && this.z2Id != null && this.z3Id != null && this.z4Id != null && this.z5Id != null) {
            const config = getConfig()
            const token = getToken()
            console.log(config.userData.userId, 555)
            const postData = {
                token: token,
                userId: config.userData.userId,
                str: this.z1Id + "," + this.z2Id + "," + this.z3Id + "," + this.z4Id + "," + this.z5Id
            };
            const options = {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(postData),
            };
            fetch(config.ServerUrl.url + "checkHechen", options)
                .then(response => {

                    return response.json(); // 解析 JSON 响应
                })
                .then(async data => {
                    if (data.success == '1') {
                        var data = data.data;
                        this.Star.getComponent(Label).string = data
                        // 将字符串转换为数字
                        const num = parseFloat(data);
                        const multiple = (num - 1) / 0.5 + 1;
                        this.Gold1.getComponent(Label).string = multiple * 50000 + ""
                    } else {
                        this.Star.getComponent(Label).string = "0"
                        this.Gold1.getComponent(Label).string = "0"
                    }
                })
                .catch(error => {
                    console.error('There was a problem with the fetch operation:', error);
                }
                );
        }

    }
    canleBtn() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.z1Id = null
        this.z1.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
        this.z2Id = null
        this.z2.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
        this.z3Id = null
        this.z3.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
        this.z4Id = null
        this.z4.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
        this.z5Id = null
        this.z5.getChildByName("Avatar").getComponent(Sprite).spriteFrame = null
    }
    async moreBtn() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.others.active = true
        const config = getConfig()
        // const close = await util.message.load()
        const cahracterQueue = []
        // await this.render(config.userData.characters)
        let characters = this.tuPuhenchenList
        const nodePool = util.resource.getNodePool(
            await util.bundle.load("prefab/HolCharacterAvatar", Prefab)
        )
        const childrens = [...this.ContentNode2.children]
        for (let i = 0; i < childrens.length; i++) {
            const node = childrens[i];
            node.off("click")
            node.getComponent(Button).transition = 0
            nodePool.put(node)
        }
        for (const character of characters) {
            const node = nodePool.get()
            node.getChildByName("Avatar").getComponent(Sprite).spriteFrame = await util.bundle.load(`game/texture/frames/hero/Header/${character.id}/spriteFrame`, SpriteFrame)
            node.getComponent(Button).transition = 3
            node.getComponent(Button).zoomScale = 0.9
            this.ContentNode2.addChild(node)
            // 绑定事件
            node.on("click", () => { this.others.active = false; this.tupuhenchen(character.id) })
            continue
        }
        return
    }
    closeMoreBtn() {
        AudioMgr.inst.playOneShot("sound/other/click");
        this.others.active = false
    }

        async questry() {
            var message = `<size=28><color=#FFD700>卡牌合成规则说明</color></size><br/><br/>

<size=24><color=#FFFFFF>一、通用合成前提</color><br/>
<color=#E0E0E0>所有合成玩法统一要求：消耗5张满级卡牌作为素材</color><br/><br/>

<size=24><color=#FFFFFF>二、普通合成规则</color><br/>
<color=#E0E0E0>1. 素材星级全部相同：合成产出高半星级卡牌</color><br/>
<color=#E0E0E0>2. 素材星级不一致：合成产出素材内最高星级卡牌</color><br/>
<color=#FF4444>备注：普通合成使用飞升卡作为素材，不返还经验珠</color><br/><br/>

<size=24><color=#FFFFFF>三、图谱合成规则</color><br/>
<color=#E0E0E0>1. 必须消耗5张图谱指定的满级卡牌才可合成</color><br/>
<color=#FF4444>备注：图谱合成消耗飞升卡素材，返还20%对应经验珠</color>`
            await this.node.parent.getChildByName("questionCrtl")
                .getComponent(questionCrtl)
                .read(message)
        }

}


