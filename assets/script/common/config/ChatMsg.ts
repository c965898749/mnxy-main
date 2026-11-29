// 聊天频道类型
export enum ChannelType {
    WORLD = 1,     // 世界聊天
    CAVE = 2,      // 洞府聊天
    PRIVATE = 3    // 单人私聊
}

// 消息内容类型
export enum MsgContentType {
    TEXT = 1,
    VOICE = 2,      // 切磋录像
    IMAGE = 3,
    SYSTEM = 4,     // 系统播报（仅服务端注入）
    HONGBAO = 5,    // 节假日红包（仅服务端注入）
    SHOW_EQUIP = 6, // 晒装备
    SHOW_HERO = 7,  // 晒卡牌
    TRADE_AD = 8,   // 交易广告
}

export interface ChatMsg {
    channelType: ChannelType;
    content: string;
    senderName: string;
    contentType: MsgContentType;
    senderId: number;
    targetId: number;
    msgId: number;
    itemId: number;
    sendTime: string;
    // 发送人当时的战力：发消息时现算带上，世界频道展示用；旧缓存没这个字段，渲染按0兜底
    senderPower?: number;
    // 发送人头像路径：发消息时带 gameImg 存进消息，气泡旁头像用；旧消息没这个字段直接隐藏头像
    senderImg?: string;
    // 结构化扩展数据(JSON串)：红包id/挂单id/晒物快照；老消息没这个字段判空兜底
    extData?: string;
}

