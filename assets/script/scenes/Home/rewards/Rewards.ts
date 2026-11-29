import { _decorator, Component, Label, Node, Sprite, SpriteFrame } from 'cc';
import { AudioMgr } from '../../../util/resource/AudioMgr';
import { util } from '../../../util/util';
import { CharacterEnum } from '../../../game/fight/character/CharacterEnum';
const { ccclass, property } = _decorator;

@ccclass('Rewards')
export class Rewards extends Component {
    @property(Node)
    itemNode: Node
    start() {
        AudioMgr.inst.playOneShot("sound/other/uplvlorpvelvl");
    }
    async read(rewards) {
        if (rewards) {
            this.itemNode.active = true
            for (var i = 0; i < rewards.length; i++) {
                // 预制体奖励槽位固定，超出部分不展示，避免 children[i] 越界（如九霄箱等多个产出礼包）
                const slot = this.itemNode.children[i]
                if (!slot) break
                slot.getChildByName("Label").getComponent(Label).string = rewards[i].rewardAmount
                if ("1" == rewards[i].rewardType) {
                    //灵石
                    slot.getChildByName("hero").getComponent(Sprite).spriteFrame =
                        await util.bundle.load('image/ui/icon_08/spriteFrame', SpriteFrame)
                } else if ("2" == rewards[i].rewardType) {
                    //金边
                    slot.getChildByName("hero").getComponent(Sprite).spriteFrame =
                        await util.bundle.load('image/ui/icon_22/spriteFrame', SpriteFrame)
                } else if ("3" == rewards[i].rewardType) {
                    //魂魄
                    slot.getChildByName("hero").getComponent(Sprite).spriteFrame =
                        await util.bundle.load('image/ui/qiu/spriteFrame', SpriteFrame)
                } else if ("7" == rewards[i].rewardType) {
                    //功勋
                    slot.getChildByName("hero").getComponent(Sprite).spriteFrame =
                        await util.bundle.load('image/ui/icon_sd_zsl/spriteFrame', SpriteFrame)
                } else if ("4" == rewards[i].rewardType) {
                    //护法、装备
                    const meta = CharacterEnum[rewards[i].itemId]
                    slot.getChildByName("hero").getComponent(Sprite).spriteFrame =
                        await util.bundle.load('game/texture/frames/hero/Header/' + rewards[i].itemId + '/spriteFrame', SpriteFrame)
                    // 客户端未注册该卡（CharacterEnum 查不到）时用后端下发的 itemName 兑底，不能直接取 meta.name 否则抛异常闪退
                    slot.getChildByName("Label").getComponent(Label).string = meta ? meta.name : rewards[i].itemName
                } else if ("6" == rewards[i].rewardType || "5" == rewards[i].rewardType) {
                    //材料
                    slot.getChildByName("hero").getComponent(Sprite).spriteFrame =
                        await util.bundle.load(rewards[i].img, SpriteFrame)
                    slot.getChildByName("Label").getComponent(Label).string = rewards[i].itemName
                }
            }

        } else {
            this.node.getChildByName("reward").active = false
        }
    }
    update(deltaTime: number) {

    }
    close() {
        this.node.destroy();
    }
}


