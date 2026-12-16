// 先依稀有度權重抽一階，再於該階未收藏飾品中等機率抽一款。
// 已集滿的階層不再參與；剩餘階層依原權重重新分配機率。
globalThis.DecoratingLottery={
  weights:{daily:{common:75,rare:22,epic:3},achievement:{common:60,rare:30,epic:10}},
  pools(items,owned,tiers,weights=null){
    const remaining=items.filter(item=>!owned.has(item.id));
    const groups=tiers.map(tier=>({...tier,dropWeight:weights?.[tier.id]??tier.dropWeight,items:remaining.filter(item=>item.rarity===tier.id)})).filter(tier=>tier.items.length);
    const total=groups.reduce((sum,tier)=>sum+tier.dropWeight,0);
    return groups.map(tier=>({...tier,probability:tier.dropWeight/total}));
  },
  pick(pools,random=Math.random){
    if(!pools.length)return null;
    let roll=random();
    let chosen=pools[pools.length-1];
    for(const pool of pools){roll-=pool.probability;if(roll<0){chosen=pool;break;}}
    return chosen.items[Math.floor(random()*chosen.items.length)];
  }
};
