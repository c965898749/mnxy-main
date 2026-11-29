import { CharacterStateCreate } from "../../game/fight/character/CharacterState"
import { EquipmentStateCreate } from "../../game/fight/equipment/EquipmentState"
import { ItemStateCreate } from "../../game/fight/item/ItemState"

export class Resource {
    public gold: number = 0
    //   public  diamond: number = 0
    public soul: number = 0
}

class VolumeDetail {
    // 战斗音量
    fight: number = 4
    // 家园音量
    home: number = 4
    // 角色音量
    character: number = 4

    constructor(v?: Partial<VolumeDetail>) {
        if (!v) return
        Object.keys(v).forEach(k => this[k] = v[k])
    }
}

class ServerUrl {
    url = ""
}

let globalId: number = 1

class UserData extends Resource {
    public diamond: number = 0

    public userId: number

    public signCount: number;

    public lv: number = 1

    public exp: number = 0

    public chapter: string = '1-1-1'

    public bronze1: number = 1
    public silvertower: number = 1
    public goldentower: number = 1

    public nickname: string = "用户12138"

    public backpack: ItemStateCreate[] = []

    public equipments: EquipmentStateCreate[] = []

    public characters: CharacterStateCreate[] = []

    public useCardCount: string

    public gameImg: string

    public winCount: number = 0

    public rate: number = 0

    public stopLevel: number = 0

    public weiwanCount: number = 0
    public bronze: number = 0
    public darkSteel: number = 0
    public purpleGold: number = 0
    public crystal: number = 0
    // 功勋：活跃宝箱产出、功勋商城消耗的货币
    public gongxun: number = 0
    public myCode: string

    // 当前出战阵容号
    public currentFormation: number = 1
    // 已解锁阵容数（上限 8）
    public formationCount: number = 2


    // 已经收集到的英雄
    public hasCollectCharacterId: string[] = []

    constructor(or?: Partial<UserData>) {
        super()
        if (!or) { return }
        this.userId = or.userId
        this.signCount = or.signCount
        this.lv = or.lv || 1
        this.nickname = or.nickname || "用户12138"
        this.exp = or.exp || 1
        this.chapter = or.chapter || '1-1-1'
        this.gold = or.gold || 1000
        this.diamond = or.diamond || 100
        this.soul = or.soul || 1000
        this.gameImg = or.gameImg
        this.myCode = or.myCode
        this.currentFormation = or.currentFormation || 1
        this.formationCount = or.formationCount || 2
        this.winCount = or.winCount
        this.rate = or.rate || 0
        this.bronze = or.bronze || 0
        this.darkSteel = or.darkSteel || 0
        this.purpleGold = or.purpleGold || 0
        this.crystal = or.crystal || 0
        this.gongxun = or.gongxun || 0
        this.stopLevel = or.stopLevel || 0
        this.weiwanCount = or.weiwanCount || 0
        this.useCardCount = or.useCardCount || "0/0"
        this.bronze1 = or.bronze1 || 1
        this.silvertower = or.silvertower || 1
        this.goldentower = or.goldentower || 1
        this.hasCollectCharacterId = or.hasCollectCharacterId || []
            // 原有的物品
            ; (or.backpack || []).forEach(i => this.addNewItem(i.id, i.number))
            // 原有角色
            ; (or.characters || []).forEach(c => { this.addNewCharacter(c) })
            // 原有装备
            ; (or.equipments || []).forEach(e => { this.addNewEquipment(e) })
    }

    // 添加新装备
    public addNewEquipment(character: EquipmentStateCreate) {
        this.equipments.push({
            ...character,
        })
    }
    // // id
    // id: string
    // // uuid
    // uuid?: number
    // // 等级
    // lv: number
    // // 品质
    // quality: number

    // // 星级
    // star: number
    // //d队伍第几个
    // goIntoNum: number

    // stackCount: number

    // isChecked: number
    // 添加新角色
    public addNewCharacter(character: CharacterStateCreate) {
        const equipment: EquipmentStateCreate[] = [];
        (character.equipment || []).forEach(e => equipment.push({ ...e, uuid: ++globalId }))
        this.characters.push({
            ...character,
            star: character.star || 1,
            equipment,
            uuid: ++globalId
        })
        if (this.hasCollectCharacterId.indexOf(character.id) === -1)
            this.hasCollectCharacterId.push(character.id)
    }

    // 添加新物品
    public addNewItem(id: string, num: number) {
        for (let i = 0; i < this.backpack.length; i++) {
            const item = this.backpack[i];
            if (item.id === id) {
                item.number += num
                return
            }
        }
        this.backpack.push({ id, number: num })
    }
}

class Config {

    // 版本
    public version: string = "0.0.1"

    // 总音量
    public volume: number = 0.1

    // 用户数据
    public userData: UserData = new UserData()

    // 详细音量
    public volumeDetail: VolumeDetail = new VolumeDetail()

    public ServerUrl: ServerUrl = new ServerUrl()

    constructor(con?: Partial<Config>) {
        if (!con) return
        if (con.version !== this.version) return
        Object.keys(con).forEach(k => this[k] = con[k])
        this.userData = new UserData(con.userData)
        this.volumeDetail = new VolumeDetail(con.volumeDetail)
    }

}

// 如果没有用户数据则创建一个新的数据
let config: Config = null

// 存储config信息
export function stockConfig() {
    config.userData.backpack = config.userData.backpack.filter(i => i.number > 0)
    localStorage.setItem("UserConfigData", JSON.stringify(config))
}

export function updateConfig() {
    // config.userData.characters = config.userData.characters
    localStorage.setItem("UserConfigData", JSON.stringify(config))
}


// 获取config
export function getConfig(): Config {

    const configJSON = localStorage.getItem("UserConfigData")
    config = configJSON ? new Config(JSON.parse(configJSON)) : new Config
    localStorage.setItem("UserConfigData", JSON.stringify(config))
    return config
}

export function getToken() {
    return localStorage.getItem("token")
}


export function updateTiAndHuoli(userInfo) {
    localStorage.setItem('Leave_EnergyNumber2', userInfo.tiliCount + "");
    localStorage.setItem('LastGetTime1', userInfo.tiliCountTime + "");
    localStorage.setItem('LastGetHuoliTime1', userInfo.huoliCountTime + "");
    localStorage.setItem('Leave_EnergyHuoliNumber2', userInfo.huoliCount + "");
}



/** 完整后端返回战斗结构 */
type BattleFullData = {
    battleLogs: any[];
    campA: any;
    campB: any;
    name0: string;
    name1: string;
    isWin: number;
};

/** 本地单条缓存结构 */
export interface BattleLogItem {
    battleId: string;
    saveTime: number;
    battleData: BattleFullData; // 存储后端整套map数据
    /**
     * 该条缓存归属的用户ID。
     * 一场战斗的 battleId 是攻守双方共用的，而 battleData 里的 name0/name1、campA/campB、isWin
     * 都是带视角的，因此禁止跨账号复用本地缓存，读取时会校验归属。
     */
    ownerId?: string;
}



export class BattleLogStorage {
    private readonly STORAGE_KEY = "battle_log_list";
    // 本地最大缓存战斗数量，超出删除最早一条，战斗日志单条体积大，建议调小
    private readonly MAX_STORE_COUNT = 200;


    /** 当前登录用户ID：直读 localStorage，不走 getConfig 以免触发它的写入副作用 */
    private currentUid(): string {
        try {
            const raw = localStorage.getItem("UserConfigData");
            // 登录流程里会 setItem("UserConfigData", null)，实际存的是字符串 "null"
            if (!raw || raw === "null" || raw === "undefined") return "";
            const uid = JSON.parse(raw)?.userData?.userId;
            return uid == null ? "" : String(uid);
        } catch (e) {
            return "";
        }
    }


    /** 按用户隔离的存储key：换号后读到不同的key，从根上避开上一个账号的录像 */
    private storageKey(): string {
        const uid = this.currentUid();
        return uid ? this.STORAGE_KEY + "_" + uid : this.STORAGE_KEY;
    }


    /** 读取本地缓存列表（localStorage 整体存JSON字符串） */
    private getAllLocalList(): BattleLogItem[] {
        const uid = this.currentUid();
        // 旧版不分用户的全局key会串号，升级后直接清除，不再参与命中
        if (uid && localStorage.getItem(this.STORAGE_KEY)) {
            localStorage.removeItem(this.STORAGE_KEY);
        }
        const key = this.storageKey();
        const jsonStr = localStorage.getItem(key);
        if (!jsonStr) return [];
        try {
            const list = JSON.parse(jsonStr);
            return Array.isArray(list) ? list : [];
        } catch (err) {
            localStorage.removeItem(key);
            return [];
        }
    }


    /** 写入本地，数组转JSON字符串持久化，增加溢出容错 */
    private saveToLocal(list: BattleLogItem[]) {
        const key = this.storageKey();
        try {
            const jsonStr = JSON.stringify(list);
            localStorage.setItem(key, jsonStr);
        } catch (e) {
            console.warn("BattleLogStorage 存储溢出，降级处理", e);
            // 存储超限：减半裁剪重试
            const shrinkList = list.slice(-Math.floor(list.length / 2));
            try {
                const jsonStr = JSON.stringify(shrinkList);
                localStorage.setItem(key, jsonStr);
            } catch {
                // 仍然失败，直接清空
                localStorage.removeItem(key);
            }
        }
    }


    /** 删除单条失效战斗缓存 */
    public removeLocalBattle(battleId: string) {
        let list = this.getAllLocalList();
        list = list.filter(item => item.battleId !== battleId);
        this.saveToLocal(list);
    }


    /** 根据战斗ID查询本地缓存 */
    public getLocalBattle(battleId: string): BattleLogItem | null {
        const uid = this.currentUid();
        const list = this.getAllLocalList();
        return list.find(item => item.battleId === battleId
            // 兜底：归属不匹配的脏数据一律不命中，回源服务端重拉
            && (!item.ownerId || !uid || item.ownerId === uid)) ?? null;
    }


    /** 新增/更新缓存，自动控容量 */
    public saveBattleItem(item: BattleLogItem) {
        // 归属由本类统一打标，各业务调用方无需改动
        const uid = this.currentUid();
        const stamped: BattleLogItem = { ...item, ownerId: uid || item.ownerId }
        let list = this.getAllLocalList();
        // 去重，同ID只保留最新
        list = list.filter(v => v.battleId !== stamped.battleId);
        list.push(stamped);
        // 超过上限循环删最旧
        while (list.length > this.MAX_STORE_COUNT) {
            list.shift();
        }
        this.saveToLocal(list);
    }


    /** 统一获取完整战斗数据入口 */
    public async getBattleFullInfo(battleId: string): Promise<BattleFullData> {
        // 1. 优先读本地缓存
        const localItem = this.getLocalBattle(battleId);
        if (localItem) {
            return localItem.battleData;
        }

        // 2. 本地无数据，请求后端
        const fullBattleData = await this.requestBattleServer(battleId);

        // 3. 存入本地缓存
        const saveItem: BattleLogItem = {
            battleId: battleId,
            saveTime: Date.now(),
            battleData: fullBattleData
        };
        this.saveBattleItem(saveItem);

        return fullBattleData;
    }


    /** POST 请求 playBattle 接口，完全适配你的后端逻辑 */
    private async requestBattleServer(fightId: string): Promise<BattleFullData> {
        const token = getToken();
        const postData = {
            token: token,
            id: fightId
        };
        const options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData),
        };

        const res = await fetch(config.ServerUrl.url + "playBattle", options);
        if (!res.ok) throw new Error("网络请求失败");
        const data = await res.json();

        // 后端 BaseResp.success 是 int，JSON 回来是数字 1；这里必须用宽松比较（与全项目 data.success == '1' 口径一致），
        // 用 === "1" 会恒不相等，本地没缓存的观看方永远拉不到录像，聊天分享的录像就只有发录像的人能播
        if (data.success == '2') {
            throw new Error("TOKEN_EXPIRED");
        }

        // 2. success=0 代表：Redis7天过期 / 服务端本地文件已删除 → 战斗记录失效
        if (data.success != '1') {
            // 清理本地旧缓存，避免永久存失效数据
            this.removeLocalBattle(fightId);
            throw new Error("BATTLE_RECORD_EXPIRED");
        }

        let map = data.data;
        // 兜底：极端场景后端返回字符串JSON，自动解析
        if (typeof map === "string") {
            try {
                map = JSON.parse(map);
            } catch (parseErr) {
                throw new Error("战斗数据JSON解析失败");
            }
        }

        // map 结构：battleLogs、campA、campB、name0、name1、isWin
        return map as BattleFullData;
    }


    /** 清空当前用户的战斗本地缓存（连带清掉旧版全局key） */
    public clearAll() {
        localStorage.removeItem(this.storageKey());
        localStorage.removeItem(this.STORAGE_KEY);
    }
}

// 全局单例，所有外部直接导入这个实例
export const battleCache = new BattleLogStorage();


import { ChatMsg, ChannelType } from "./ChatMsg";


export class ChatStorage {
    // 每个频道本地存储key前缀
    private readonly STORAGE_PREFIX = "chat_cache_";
    // 单频道最大缓存条数，超出删除最早一条
    private readonly MAX_STORE_COUNT = 100;
    // 升级前不带归属段的旧key，只认这三种形式，新key前缀后先跟服务器名不会撞上
    private readonly LEGACY_KEY = /^chat_cache_(world|cave_\d+|private_\d+_\d+)$/;


    /**
     * 当前登录用户ID：和 BattleLogStorage 一样直读 localStorage，不走 getConfig 以免触发它的写入副作用
     */
    private currentUid(): string {
        try {
            const raw = localStorage.getItem("UserConfigData");
            // 登录流程里会 setItem("UserConfigData", null)，实际存的是字符串 "null"
            if (!raw || raw === "null" || raw === "undefined") return "";
            const uid = JSON.parse(raw)?.userData?.userId;
            return uid == null ? "" : String(uid);
        } catch (e) {
            return "";
        }
    }


    /**
     * 缓存归属段：服务器 + 登录用户
     * 两套后端实例各自一份 Redis，但本地缓存是同一台设备共用的；各服 userId 还会重号，
     * key 不带这两个维度就会把 A 服的世界聊天、另一个服同 id 好友的私聊串到当前会话里显示
     */
    private ownerTag(): string {
        let server = "";
        try {
            const raw = localStorage.getItem("UserConfigData");
            if (raw && raw !== "null" && raw !== "undefined") {
                const cfg = JSON.parse(raw);
                // 只取 host+port，非字母数字一律换成下划线，避免 key 里出现 : / 这类字符
                const url: string = cfg?.ServerUrl?.url || "";
                server = url.replace(/^https?:\/\//, "").replace(/[^0-9A-Za-z]+/g, "_");
            }
        } catch (e) {
            // 解析失败就按无归属处理，退回降级key也比抛错打断聊天好
        }
        const uid = this.currentUid();
        return server + (uid ? "_" + uid : "");
    }


    // 根据频道生成唯一localStorage key（世界独立key，数组存储多条）
    private getStorageKey(channelType: ChannelType, targetId: number): string {
        // 归属段为空时这里会拼出 chat_cache__world（双下划线），与旧key不会重合
        const owner = this.ownerTag();
        switch (channelType) {
            case ChannelType.WORLD:
                // 世界频道：每个服每个号一份，内部存完整消息数组，多条
                return this.STORAGE_PREFIX + owner + "_world";
            case ChannelType.CAVE:
                return this.STORAGE_PREFIX + owner + "_cave_" + targetId;
            case ChannelType.PRIVATE:
                // targetId 统一按“对方”传，下面这个 min/max 与后端 buildChannelKey(3,…) 同口径
                const self = Number(this.currentUid()) || 0;
                const other = Number(targetId) || 0;
                const min = Math.min(self, other);
                const max = Math.max(self, other);
                return this.STORAGE_PREFIX + owner + "_private_" + min + "_" + max;
            default:
                throw new Error("未知聊天频道类型");
        }
    }


    /**
     * 从一条消息里取出“对方”ID
     * 私聊消息的 targetId 是发送者填的收件人：我发出去的 = 对方ID，收到的 = 我自己的ID，
     * 直接拿 msg.targetId 算会话key会把收到的消息存进 private_我_我，所以这里按发送者是不是我来翻成对方ID
     */
    private otherIdOf(msg: ChatMsg): number {
        if (msg.channelType != ChannelType.PRIVATE) return msg.targetId
        const self = Number(this.currentUid()) || 0
        return msg.senderId == self ? msg.targetId : msg.senderId
    }


    /**
     * 清掉升级前不带归属段的旧缓存（ChatCrtl 首次初始化时调一次）
     * 旧数据混着两个服的消息，不清掉会继续被本地兜底渲染出来
     */
    public clearLegacy() {
        const removeKeys: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && this.LEGACY_KEY.test(k)) removeKeys.push(k);
        }
        removeKeys.forEach(k => localStorage.removeItem(k));
    }


    /** 读取当前频道本地缓存数组（所有频道统一数组存储，返回多条列表） */
    public getAllLocalList(channelType: ChannelType, targetId: number): ChatMsg[] {
        const key = this.getStorageKey(channelType, targetId);
        const jsonStr = localStorage.getItem(key);
        if (!jsonStr) return [];
        try {
            const list = JSON.parse(jsonStr);
            // 强制校验为数组，防止脏数据单对象覆盖
            return Array.isArray(list) ? list : [];
        } catch (err) {
            // JSON损坏直接清空，返回空数组
            localStorage.removeItem(key);
            return [];
        }
    }


    /** 写入当前频道完整数组到本地持久化，增加溢出容错 */
    private saveToLocal(channelType: ChannelType, targetId: number, list: ChatMsg[]) {
        const key = this.getStorageKey(channelType, targetId);
        try {
            const jsonStr = JSON.stringify(list);
            localStorage.setItem(key, jsonStr);
        } catch (e) {
            console.warn("ChatStorage 存储溢出，降级处理", e);
            const shrinkList = list.slice(-Math.floor(list.length / 2));
            try {
                const jsonStr = JSON.stringify(shrinkList);
                localStorage.setItem(key, jsonStr);
            } catch {
                localStorage.removeItem(key);
            }
        }
    }


    /** 新增单条消息，插入数组头部，自动控100条上限（所有频道通用） */
    public saveChatItem(msg: ChatMsg) {
        let list = this.getAllLocalList(msg.channelType, this.otherIdOf(msg));
        // msgId去重，避免重复消息
        list = list.filter(item => item.msgId !== msg.msgId);
        // 新消息放最前面
        list.unshift(msg);
        // 超过上限删除最旧尾部数据
        while (list.length > this.MAX_STORE_COUNT) {
            list.pop();
        }
        this.saveToLocal(msg.channelType, this.otherIdOf(msg), list);
    }


    /** 新增单条消息，插入数组尾部，自动控100条上限（所有频道通用） */
    public saveChatItem2(msg: ChatMsg) {
        let list = this.getAllLocalList(msg.channelType, this.otherIdOf(msg));
        // msgId去重，避免重复消息
        list = list.filter(item => item.msgId !== msg.msgId);
        // 新消息追加到数组最后面
        list.push(msg);
        // 超过上限删除头部最旧数据
        while (list.length > this.MAX_STORE_COUNT) {
            list.shift();
        }
        this.saveToLocal(msg.channelType, this.otherIdOf(msg), list);
    }


    public saveToLocals(list: ChatMsg[]) {
        for (const msg of list) {
            this.saveChatItem(msg);
        }
    }


    /** 清空单个频道本地全部数组缓存（私聊传对方ID） */
    public clearSingleChannel(channelType: ChannelType, targetId: number) {
        const key = this.getStorageKey(channelType, targetId);
        localStorage.removeItem(key);
    }


    /** 清空全部聊天本地缓存（切换账号调用） */
    public clearAllChatCache() {
        const removeKeys: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(this.STORAGE_PREFIX)) {
                removeKeys.push(k);
            }
        }
        removeKeys.forEach(k => localStorage.removeItem(k));
    }
}
// 全局单例，所有外部直接导入这个实例
export const chatCache = new ChatStorage();
