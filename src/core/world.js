// Entity = 数字 ID；Component = 纯数据；System = 查询并处理数据的函数。
// 删除立即生效，查询使用快照，允许系统在遍历时生成/销毁实体。
class World {
  constructor() { this.nextId = 1; this.entities = new Map(); }
  create(components) { const id = this.nextId++; this.entities.set(id, components); return id; }
  get(id) { return this.entities.get(id); }
  destroy(id) { this.entities.delete(id); }
  query(...keys) {
    // Keep snapshot semantics without first allocating a pair for every entity
    // and a second full-world array on every 120 Hz system query.
    const result=[];
    this.entities.forEach((components,id)=>{
      for(let i=0;i<keys.length;i++)if(components[keys[i]]===undefined)return;
      result.push([id,components]);
    });
    return result;
  }
  clear() { this.entities.clear(); }
}
module.exports = { World };
