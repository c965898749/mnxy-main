import { Director, Node, NodePool, Prefab, director, instantiate } from "cc";

class PrefabNodePool {
    // 节点预制体
    private $prefab: Prefab

    // 节点池
    private $nodePool: NodePool

    // 获取节点数量
    public get size() { return this.$nodePool.size }

    // 节点池构造器
    constructor(p: Prefab) {
        this.$prefab = p
        this.$nodePool = new NodePool
        for (let i = 0; i < 5; i++) this,this.$nodePool.put(instantiate(p))
    }

    // 获取节点
    public get(): Node {
        if (this.$nodePool.size() <= 0) return instantiate(this.$prefab)
        return this.$nodePool.get()
    }

    // 返回节点
    public put(node: Node) {
        return this.$nodePool.put(node)
    }

    // 销毁池内全部节点：节点被 put 后已脱离场景树，不会随旧场景一起销毁，
    // 而本池按 Prefab 缓存在模块级 Map 里（bundle.load 也缓存 Prefab 本体），于是这些旧节点会跨场景存活。
    // 卡面预制体（HeroCardItem / HolCharacterAvatar）里带 sp.Skeleton（cacheMode=NO_CACHE，走原生 SkeletonRenderer），
    // 旧节点在新场景里被 get 出来后重新启用，其 native SkeletonRenderer 会带着上一个场景已释放的 _entity
    // 回到 middleware 渲染队列，引擎下一帧 SkeletonRenderer::render -> entity->clearDynamicRenderDrawInfos 命中野指针直接闪退
    // （表现为英雄/道具背包反复进出就崩）。
    public destroyPooled() {
        const count = this.$nodePool.size()
        for (let i = 0; i < count; i++) {
            const node = this.$nodePool.get()
            if (!node) break
            node.removeFromParent()
            node.destroy()
        }
        this.$nodePool.clear()
    }
}

// 缓存
const cach = new Map<Prefab , PrefabNodePool>()

// 场景切换完成后清空所有池里的旧节点（新场景一律重新 instantiate，不复用跨场景的陈旧节点）
director.on(Director.EVENT_AFTER_SCENE_LAUNCH, () => {
    cach.forEach(pool => pool.destroyPooled())
})

// 获取一个节点池
export function getNodePool(prefab: Prefab): PrefabNodePool {
    let nodePool = cach.get(prefab)
    if (nodePool) return nodePool
    nodePool = new PrefabNodePool(prefab)
    cach.set(prefab , nodePool)
    return nodePool
}