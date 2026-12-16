export const NOVICE_TASKS = [
  { id: 'arrival', title: '歡迎來到小島', activity: 'onboarding.completed', description: '認識小島的功能與陪伴方式，完成第一次平台介紹。', location: '進入小島後，閱讀平台的新手介紹。' },
  { id: 'weather', title: '今天的心情天氣', activity: 'mood.saved', description: '用一種天氣描述現在的心情，儲存第一筆心情紀錄。', location: '前往小島上的「心情氣象島」，選擇心情並儲存。' },
  { id: 'intention', title: '教師的第一步', activity: 'intention.saved', description: '留下一句成為教師的初心，讓未來的自己可以回頭看看。', location: '從小島進入「教師初心」，寫下並儲存你的想法。' },
  { id: 'scenario', title: '情境初體驗', activity: 'scenario.completed', description: '完成第一題教學情境練習，閱讀不同做法的回饋。', location: '前往情境練習，選擇一題作答並閱讀回饋。' },
  { id: 'adventure', title: '勇敢踏出一步', activity: 'adventure.completed', description: '完成第一次教學大冒險，記下一個實際嘗試後的觀察。', location: '前往教學大冒險，嘗試一項行動後回報觀察。' },
  { id: 'inspiration', title: '收好一個靈感', activity: 'resource.saved', description: '收藏第一份想在教學中使用的資源，替下一堂課留一點靈感。', location: '前往教學資源區，閱讀一則內容並加入收藏。' }
];

export const DAILY_ONCE = [
  { id: 'mood', kind: 'mood', title: '今天是什麼天氣？', icon: 'weather', activity: 'mood.saved', target: 1, description: '記錄現在的心情，選擇一個原因標籤，也可以選擇暫不說明。', location: '前往小島上的「心情氣象島」，記錄並儲存現在的心情。' },
  { id: 'achievement', kind: 'achievement', title: '記下一件微小成就', icon: 'sparkles', activity: 'achievement.saved', target: 1, description: '留下一件今天做得不錯的小事，寫一句具體的紀錄就好。', location: '前往「微小成就」，寫下一件小事並儲存。' }
];

export const DAILY_POOL = [
  { id: 'inspiration-a', kind: 'inspiration', title: '收藏一個教學靈感', icon: 'bulb', activity: 'resource.saved', target: 1, description: '閱讀一則教學點子，收藏一個想嘗試的做法。', location: '前往教學資源區，選擇一則內容閱讀並收藏。' },
  { id: 'inspiration-b', kind: 'inspiration', title: '替下一堂課找點靈感', icon: 'bulb', activity: 'resource.saved', target: 1, description: '找一份適合下次課堂的資源，放進自己的收藏。', location: '前往教學資源區，瀏覽適合的主題並收藏一則資源。' },
  { id: 'inspiration-c', kind: 'inspiration', title: '收集兩個不同的點子', icon: 'bulb', activity: 'resource.saved', target: 2, description: '閱讀並收藏兩則不同的教學資源，為備課留下選擇。', location: '前往教學資源區，閱讀兩則不同內容並分別加入收藏。' },
  { id: 'reflection-a', kind: 'reflection', title: '和過去的自己聊聊', icon: 'book', activity: 'reflection.saved', target: 1, description: '回看一筆舊紀錄，留下一個現在的新想法。', location: '前往個人紀錄區，開啟一筆舊紀錄並儲存新的反思。' },
  { id: 'reflection-b', kind: 'reflection', title: '看看自己走過的路', icon: 'book', activity: 'reflection.saved', target: 1, description: '找一個曾經覺得困難的時刻，記下現在想對自己說的話。', location: '前往個人紀錄區，回看過去的事件並補上一則反思。' },
  { id: 'reflection-c', kind: 'reflection', title: '留下一個新的發現', icon: 'book', activity: 'reflection.saved', target: 1, description: '回看自己的教學紀錄，記下一個現在才注意到的細節。', location: '前往個人紀錄區，閱讀一筆教學紀錄並儲存新的發現。' },
  { id: 'care-a', kind: 'care', title: '留一點時間給自己', icon: 'leaf', activity: 'selfcare.completed', target: 1, description: '選一個適合當下的自我照顧行動，照自己的步調完成。', location: '前往自我照顧區，選擇一個小行動，完成後留下確認。' },
  { id: 'care-b', kind: 'care', title: '為忙碌按一下暫停', icon: 'leaf', activity: 'selfcare.completed', target: 1, description: '暫時放下手邊的事，完成一個自己選擇的休息行動。', location: '前往自我照顧區，選擇一個休息方式，完成後確認。' },
  { id: 'care-c', kind: 'care', title: '今天也照顧一下自己', icon: 'leaf', activity: 'selfcare.completed', target: 1, description: '看看現在需要什麼，選一個做得到的小行動照顧自己。', location: '前往自我照顧區，選擇並完成一個適合自己的行動。' },
  { id: 'ideas-a', kind: 'ideas', title: '發想一個課堂提問', icon: 'pencil', activity: 'lessonidea.saved', target: 1, description: '從「生活中的聲音」出發，想出一個可以帶進課堂的問題。', location: '前往教學題材發想區，記下並儲存一個課堂提問。' },
  { id: 'ideas-b', kind: 'ideas', title: '把日常變成教學題材', icon: 'pencil', activity: 'lessonidea.saved', target: 1, description: '從身邊的一件小事，發想一個與教學有關的活動或問題。', location: '前往教學題材發想區，儲存一則來自生活的教學構想。' },
  { id: 'ideas-c', kind: 'ideas', title: '準備一個備用點子', icon: 'pencil', activity: 'lessonidea.saved', target: 1, description: '替下一堂課想一個簡單的備用活動，留著需要時使用。', location: '前往教學題材發想區，記錄並儲存一個活動構想。' },
  { id: 'island-a', kind: 'island', title: '替小島換個小風景', icon: 'island', activity: 'island.updated', target: 1, description: '調整一處小島布置，儲存自己喜歡的樣子。', location: '回到小島，開啟布置功能，移動或更換一個擺設並儲存。' },
  { id: 'island-b', kind: 'island', title: '整理一個喜歡的角落', icon: 'island', activity: 'island.updated', target: 1, description: '替小島的一個角落調整擺設，讓它更接近喜歡的模樣。', location: '回到小島的布置功能，調整一處擺設後儲存。' },
  { id: 'island-c', kind: 'island', title: '讓小島有一點新意', icon: 'island', activity: 'island.updated', target: 1, description: '試著移動或更換一個擺設，留下今天的小變化。', location: '回到小島，使用布置功能調整一項擺設並儲存。' },
  { id: 'outfit-a', kind: 'outfit', title: '今天想穿什麼呢', icon: 'shirt', activity: 'avatar.updated', target: 1, description: '為角色更換一件服飾或配件，儲存新的造型。', location: '前往角色外觀設定，更換一項服飾或配件後儲存。' },
  { id: 'outfit-b', kind: 'outfit', title: '替角色換個新心情', icon: 'shirt', activity: 'avatar.updated', target: 1, description: '挑選一項喜歡的服飾或配件，搭配出今天的造型。', location: '前往角色外觀設定，調整搭配並儲存。' },
  { id: 'outfit-c', kind: 'outfit', title: '試試不一樣的搭配', icon: 'shirt', activity: 'avatar.updated', target: 1, description: '更換角色的一項外觀，試一種不同的搭配。', location: '前往角色外觀設定，更換服飾或配件並儲存。' },
  { id: 'game-a', kind: 'game', title: '玩一局，換換心情', icon: 'game', activity: 'minigame.completed', target: 1, description: '完成一局紓壓小遊戲，依照自己的步調遊玩。', location: '從小島進入紓壓小遊戲，選一款遊戲並完成一局。' },
  { id: 'game-b', kind: 'game', title: '留一小段遊戲時間', icon: 'game', activity: 'minigame.completed', target: 1, description: '選一款想玩的紓壓小遊戲，輕鬆完成一局。', location: '前往紓壓小遊戲區，選擇喜歡的遊戲並完成一局。' },
  { id: 'game-c', kind: 'game', title: '讓自己輕鬆一下', icon: 'game', activity: 'minigame.completed', target: 1, description: '暫時把待辦放在一旁，玩一局自己選擇的小遊戲。', location: '前往紓壓小遊戲區，依照遊戲提示完成一局。' }

];

export const RAFFLE_ODDS = Object.freeze({
  daily: Object.freeze({ common: 0.75, rare: 0.22, epic: 0.03 }),
  achievement: Object.freeze({ common: 0.60, rare: 0.30, epic: 0.10 })
});

export const RAFFLE_PRIZES = Object.freeze([
  ...[
    ['knit-beanie', '針織毛帽', '🧶'], ['sprout-clip', '嫩芽髮夾', '🌱'], ['straw-hat', '草編帽', '👒'],
    ['beret', '柔軟貝雷帽', '🧢'], ['round-glasses', '圓框眼鏡', '👓'], ['sunglasses', '太陽眼鏡', '🕶️'],
    ['star-cheek-patch', '星星臉貼', '⭐'], ['knit-scarf', '針織圍巾', '🧣']
  ].map(([id, name, icon]) => ({ id, name, icon, tier: 'common' })),
  ...[
    ['flower-crown', '花朵冠圈', '🌼'], ['bandana', '印花頭巾', '🎀'], ['bowtie', '小領結', '👔'],
    ['leaf-cape', '葉片披肩', '🍃'], ['warm-mug', '暖心茶杯', '☕'], ['teaching-notebook', '靈感手札', '📒'],
    ['star-lantern', '星光提燈', '🏮']
  ].map(([id, name, icon]) => ({ id, name, icon, tier: 'rare' })),
  ...[
    ['clover-bouquet', '幸運草花束', '🍀'], ['wooden-fish', '手作木魚', '🐟'], ['canvas-satchel', '帆布側背包', '🎒'],
    ['leaf-backpack', '森林葉片背包', '🌿'], ['sunny-pinwheel', '晴日風車', '🌞']
  ].map(([id, name, icon]) => ({ id, name, icon, tier: 'epic' }))
]);

export const TASK_EVENTS = Object.freeze({
  activity: 'teacher-tasks:activity',
  complete: 'teacher-tasks:completed',
  reward: 'teacher-tasks:reward-claimed',
  close: 'teacher-tasks:closed',
  open: 'teacher-tasks:open',
  change: 'teacher-tasks:changed'
});

// Read-only compatibility catalog; never used for new daily assignments.
export const LEGACY_SCENARIO_TASKS = [
  { id: 'scenario-a', kind: 'scenario', title: '情境任務：教室裡的小練習', icon: 'conversation', activity: 'scenario.completed', target: 1, description: '讀一段教育現場的小情境，試著回應，並閱讀參考回饋。', location: '點選這張每日任務卡，在中央視窗完成情境練習。' },
  { id: 'scenario-b', kind: 'scenario', title: '情境任務：接住一個教學時刻', icon: 'conversation', activity: 'scenario.completed', target: 1, description: '從一個校園互動時刻開始，想想可以怎麼處理。', location: '點選這張每日任務卡，在中央視窗完成情境練習。' },
  { id: 'scenario-c', kind: 'scenario', title: '情境任務：下一步怎麼回應', icon: 'conversation', activity: 'scenario.completed', target: 1, description: '練習一種處理方式，看看後續可以如何關心。', location: '點選這張每日任務卡，在中央視窗完成情境練習。' }
];
