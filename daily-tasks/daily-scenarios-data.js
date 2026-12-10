import { EXTRA_SCENARIO_CONFIGS } from './daily-scenarios-extra.js';

export const LEGACY_SCENARIO_IDS = Object.freeze(['primary-homework-v1', 'kindergarten-transition-v1', 'junior-group-v1', 'senior-presentation-v1', 'special-transition-v1']);
export const SCHOOL_LEVELS = Object.freeze([
  { id: 'kindergarten', label: '幼兒園' }, { id: 'primary', label: '國小' },
  { id: 'junior', label: '國中' }, { id: 'senior', label: '高中職' },
  { id: 'special', label: '特殊教育' }
]);
export const SCENARIO_MODES = Object.freeze({ choice: '單選題', text: '一句話回答', branch: '分段情境' });
export const isSchoolLevel = value => SCHOOL_LEVELS.some(level => level.id === value);
const line = (role, text) => ({ role, kind: role === '老師' ? 'teacher' : 'student', text });
const feedback = (reference, reason, caution) => ({ reference, reason, caution });

// Original pilot exercises, not quotations from guidance documents or research.
// Keep provenance separate from the answers; expand after educator review.
const provenance = Object.freeze({ type: 'original-practice', review: 'pending-educator-review', version: 1 });
const sharedFinalFeedback = [
  feedback('「下次我們花一點時間，看看這個方法用起來怎麼樣。」', '把關心延續到下一次，確認今天的支持是否適合。', '約定應簡單、可執行，也保留調整做法的空間。'),
  feedback('「你想先試哪一步？卡住時，可以怎麼讓我知道？」', '讓學生參與下一步與求助方式的安排。', '後續仍需觀察實際情況，不因一次對話就假設困難已解決。')
];
const primary = {
  id: 'primary-homework-v1', level: 'primary', provenance,
  title: '作業還沒完成的早晨',
  background: '晨間收作業時，一位學生把作業簿壓在桌下，低著頭，遲遲沒有交出來。',
  lines: [line('學生', '老師，我今天又沒寫完……'), line('老師', '你願意跟我說說，是哪裡卡住了嗎？'), line('學生', '我看了很久，還是不知道第一題要怎麼開始。')],
  choices: ['先請學生說說哪裡卡住，了解他目前的想法。', '陪學生把第一題拆成一個可以開始的小步驟。', '先了解學生昨天做作業的時間與環境。'],
  feedback: [
    feedback('「你可以說說看，讀到哪一句開始不太明白嗎？」', '先聽學生描述理解的過程，讓後續協助有一個具體起點。', '詢問時留一點等待時間，避免把學生的沉默直接解讀成不願意。'),
    feedback('「我們先一起看看第一題，你想先從哪一小步開始？」', '把眼前的任務縮小，邀請學生參與決定第一步。', '留給學生嘗試的空間，不急著代替他完成整題。'),
    feedback('「昨天做作業的時候，有沒有什麼事情讓你很難開始？」', '先了解當時的安排與困難，再一起討論做得到的調整。', '在合適、能保護隱私的場合了解，不在同學面前追問家庭細節。')
  ],
  paths: [
    { title: '先聽懂，卡在哪裡', background: '你選擇先了解學生的想法，學生試著說出自己不明白的地方。',
      lines: [line('老師', '你可以說說看，讀到哪一句開始不太明白嗎？'), line('學生', '第一題有好多文字，我不知道它要我找什麼。')],
      question: '接下來，你會怎麼陪學生釐清題意？',
      choices: ['邀請學生用自己的話說說題目，再一起找出關鍵資訊。', '先示範怎麼讀題，請學生接著試一小段。'],
      feedback: [feedback('「你先說說你看到什麼，我們一起找一個重點。」', '從已經理解的部分開始，確認需要補充哪一步。', '不必要求一次說完整，保留停頓與修正的空間。'), feedback('「我先讀一句給你聽，下一句換你試試看。」', '提供示範，再把練習機會交回學生。', '示範後仍要確認理解，避免只跟著模仿。')],
      outcomes: ['我知道它要找什麼了，我想先自己試一題。', '老師讀一次後，我比較知道怎麼讀了，可以看我試嗎？'] },
    { title: '一起找到可以開始的一步', background: '你邀請學生把第一題拆小，學生提出了一個開始的方法。',
      lines: [line('老師', '先不急著做完，你想從哪一小步開始？'), line('學生', '我可以先畫出題目裡有的東西嗎？')],
      question: '你會怎麼接住學生的這個想法？', choices: ['讓學生先試著畫，再一起看看畫出了哪些資訊。', '先一起畫一小部分，再請學生接著完成。'],
      feedback: [feedback('「可以，你先畫畫看，我們等一下再一起看。」', '保留嘗試的主動性，並約定回看的時機。', '觀察過程比急著修正結果重要，必要時再補上提示。'), feedback('「我們先一起畫這一個，下一個換你試試。」', '共同開始，再逐步交回操作。', '留意自己是否做得太多，讓學生仍有實際參與。')],
      outcomes: ['我畫好了，現在比較知道要怎麼算。', '一起畫過之後，我想自己把下一個畫出來。'] },
    { title: '先了解生活裡的安排', background: '你選擇先了解昨天的情況，在一旁與學生簡短談談。',
      lines: [line('老師', '昨天做作業的時候，有沒有什麼事讓你很難開始？'), line('學生', '我昨天要幫忙照顧弟弟，後來很晚才有時間。')],
      question: '了解情況後，你會先討論哪一種支持？', choices: ['一起找一段在學校可以開始作業的時間。', '討論目前可行的一個小目標，再確認需要哪些支持。'],
      feedback: [feedback('「我們一起找找，在學校什麼時候能先做一小段？」', '從實際可用的時間著手。', '先確認休息與其他安排，不把協助變成額外壓力。'), feedback('「先想一個今天做得到的小目標，好嗎？」', '讓目標與目前情況相符，也讓學生參與討論。', '若困難持續，依校內分工尋求適當支持。')],
      outcomes: ['我想在放學前先做一小段，這樣比較有時間。', '今天我想先完成第一題，再跟你說哪裡需要幫忙。'] }
  ]
};

// Each path is a possible continuation, not a predicted student outcome.
function exercise(config) {
  return { ...config, provenance,
    lines: [line(config.role || '學生', config.opening), line('老師', config.invitation), line(config.role || '學生', config.concern)],
    feedback: config.references.map((reference, i) => feedback(reference, config.reasons[i], config.caution)),
    paths: config.continuations.map((path, i) => ({
      title: ['先了解當下的需要', '一起試一個小步驟', '找到適合的支持'][i],
      background: '沿著你剛才選擇的做法，對話繼續進行。',
      lines: [line('老師', config.references[i].replaceAll('「', '').replaceAll('」', '')), line(config.role || '學生', path)],
      question: config.nextQuestion, choices: config.nextChoices,
      feedback: [feedback(config.nextReferences[0], '先保留表達與嘗試的空間，再一起回看需要什麼協助。', config.caution), feedback(config.nextReferences[1], '提供一點共同開始的支持，並持續確認對方的意願。', config.caution)],
      outcomes: config.outcomes[i]
    }))
  };
}
export const SCENARIO_QUESTIONS = Object.freeze([
  primary,
  exercise({ id: 'kindergarten-transition-v1', level: 'kindergarten', role: '幼兒', title: '積木時間快結束了',
    background: '積木活動準備結束，一位幼兒抱著剛蓋好的作品，不願意開始收拾。其他幼兒也在等下一個活動。',
    opening: '我還沒蓋好，不要收！', invitation: '你好像還想再蓋一下，可以讓我看看嗎？', concern: '我怕收起來，就沒有我的城堡了。',
    choices: ['先蹲下來聽幼兒說說捨不得的地方。', '預告收拾順序，陪幼兒先收一小部分。', '一起想一個保留作品記憶的方法。'],
    references: ['「你最想留下城堡的哪個地方呢？」', '「我們先收旁邊的積木，城堡留到最後一起收，好嗎？」', '「我們可以畫下城堡，記住下次想接著蓋的地方。」'],
    reasons: ['先辨識幼兒在意的事情，再討論轉換活動。', '把轉換拆小，讓幼兒知道接下來會發生什麼。', '用可行的方式接住珍惜作品的感受。'],
    caution: '保留等待與選擇的時間；不拉扯幼兒或急著拆掉作品。保留作品的安排也要考量空間與全班流程。',
    continuations: ['我最喜歡這個門，還想加一個屋頂。', '那你可以陪我先收旁邊嗎？', '我想畫下來，下次再蓋一次。'],
    nextQuestion: '接下來，你會怎麼陪幼兒轉換活動？', nextChoices: ['讓幼兒選一個做得到的小步驟，約好一起確認。', '先示範或陪做一小部分，再邀請幼兒接著試。'],
    nextReferences: ['「你想先畫一筆，還是先收旁邊這幾塊？」', '「我先陪你做第一步，接下來你想試哪一個？」'],
    outcomes: [['我想先畫這個門，再收積木。', '你陪我開始，我比較知道怎麼收。'], ['我先收這三塊，等一下再一起收城堡。', '一起收過旁邊後，我想試著收下一塊。'], ['我畫好門了，可以把圖放好嗎？', '你陪我畫完第一筆，我想自己畫屋頂。']] }),
  exercise({ id: 'junior-group-v1', level: 'junior', title: '分組時，沒有人開口',
    background: '分組討論開始後，一組學生一直沉默。其中一位學生把椅子稍微移開，其他人也沒有分配工作。',
    opening: '老師，我不知道要做什麼。', invitation: '我們先看看，現在卡在哪一個地方？', concern: '大家都說隨便，我也不太敢講。',
    choices: ['先私下了解學生不敢開口的原因。', '把討論拆成每人先寫一個點子的步驟。', '陪小組討論可以接受的分工方式。'],
    references: ['「你願意先跟我說，哪個部分讓你不好開口嗎？」', '「先各自寫一個點子，再決定怎麼分享，好嗎？」', '「我們先列出工作，看看每個人願意試哪一項。」'],
    reasons: ['了解學生的顧慮，避免把沉默視為不合作。', '降低同時公開發言的壓力。', '使分工可見，讓參與方式有討論空間。'],
    caution: '避免公開點名責備或強迫揭露人際困難；若持續被排除，需另外了解與追蹤。',
    continuations: ['我怕說了之後，又被說很奇怪。', '先寫下來，我比較有辦法想。', '我想整理資料，但不知道能不能選。'],
    nextQuestion: '你會怎麼讓下一步更容易參與？', nextChoices: ['邀請學生選擇先寫下、私下說或向小組分享。', '陪小組示範一次傾聽與回應，再交回討論。'],
    nextReferences: ['「你可以選一個現在比較自在的分享方式。」', '「我們先練習聽完一個點子，再說看到的重點。」'],
    outcomes: [['我先寫下來，等一下再決定要不要分享。', '剛才有人聽我說完，我想再試一個點子。'], ['我寫好了，想先給同組一個人看看。', '試過一輪後，我比較知道怎麼接別人的話。'], ['我想先把資料整理在表格裡。', '一起確認分工後，我知道可以先做哪一項。']] }),
  exercise({ id: 'senior-presentation-v1', level: 'senior', title: '報告前的一句「我不行」',
    background: '分組報告前，一位學生留在座位上，告訴你不想上臺。距離這一組的報告還有一些時間。',
    opening: '老師，我真的沒辦法上去。', invitation: '我們先在旁邊談談，你最擔心哪個部分？', concern: '我怕一緊張就什麼都忘記。',
    choices: ['先了解學生擔心的具體情況。', '陪學生把報告拆成一段可準備的小內容。', '與學生討論符合學習目標的支持方式。'],
    references: ['「是開始第一句，還是被大家看著的時候最難？」', '「先看看你準備的內容，挑一小段練習，好嗎？」', '「我們一起看看，有什麼安排能幫你參與這次練習。」'],
    reasons: ['釐清困難，才能提供適合的協助。', '將眼前的挑戰拆小，保留嘗試機會。', '兼顧學習目標與當下需要。'],
    caution: '不在同學面前逼問或承諾未確認的評分變更；後續安排需說明清楚並持續追蹤。',
    continuations: ['第一句開始前，我最容易腦袋空白。', '如果只先練這一段，我可以試試。', '我可以先看提示卡，和組員一起開始嗎？'],
    nextQuestion: '討論之後，你會怎麼支持學生試一小步？', nextChoices: ['讓學生選一段先練習，再一起回看感受。', '陪學生與組員確認提示與接話方式。'],
    nextReferences: ['「你想先練哪一句？練過後我們再看看需要什麼。」', '「我們先約好卡住時怎麼示意、由誰接話。」'],
    outcomes: [['我想先試著說開場這一句。', '有人知道怎麼接話，我比較能開始。'], ['我練過第一段了，想再看一下提示卡。', '和組員確認過後，我知道卡住時能怎麼做。'], ['我想先拿提示卡練習這一段。', '我們約好先由組員開場，再換我接下一句。']] }),
  exercise({ id: 'special-transition-v1', level: 'special', title: '下一個活動還不清楚',
    background: '課堂準備轉換活動，一位學生停在原本的位置。你還不確定學生是否理解接下來的安排，以及目前需要哪種協助。',
    opening: '還不要，我不知道接下來做什麼。', invitation: '我們先一起看看接下來的安排。', concern: '我想先知道，這個做完會去哪裡。',
    choices: ['先用學生熟悉的溝通方式確認他的理解與意願。', '用清楚的順序提示說明接下來的一小步。', '確認環境、時間或感官刺激是否需要調整。'],
    references: ['「你可以用說的、指的，或平常用的方式告訴我。」', '「先把這一個放好，再一起看下一張活動提示。」', '「我們可以先找比較合適的位置，再確認下一步。」'],
    reasons: ['先確認學生能理解也能表達，不預設特定溝通能力。', '讓轉換順序具體可見，減少不確定。', '把環境因素也納入觀察與討論。'],
    caution: '依學生平常使用的支持方式、個別需要及團隊安排調整；不強拉轉換，也不以同一做法套用所有學生。',
    continuations: ['我想先指給你看，我還要用這個。', '我知道下一張是什麼了，但想再等一下。', '這邊有點吵，我想換到旁邊看看。'],
    nextQuestion: '你會怎麼確認這個支持是否合適？', nextChoices: ['用熟悉的溝通方式讓學生選一個可行的下一步。', '陪學生示範一小步，觀察回應後再調整。'],
    nextReferences: ['「我們用你熟悉的方式，選一個現在能做的步驟。」', '「先一起試這一小步，不合適我們再調整。」'],
    outcomes: [['我想先把這個放好，再看下一張。', '一起試過後，我知道可以先做哪一步。'], ['我想先等一下，再拿下一張提示。', '你陪我確認過，我想試著拿下一個物品。'], ['旁邊比較安靜，我想先在這裡看提示。', '調整位置後，我比較能看清楚下一個安排。']] }),
  ...EXTRA_SCENARIO_CONFIGS.map(exercise)
]);

export function scenarioNode(session, index = session.step) {
  const question = SCENARIO_QUESTIONS.find(item => item.id === session.questionId);
  if (!question) return null;
  if (index === 0) return { ...question, question: session.mode === 'text' ? '如果你是老師，接下來會怎麼回應？' : '如果你是老師，你會先怎麼做？' };
  const path = question.paths[session.choices[0] ?? 0];
  if (index === 1) return path;
  return {
    title: '把今天的小進展留住', background: '沿著剛才的處理方式，對方說出了自己的下一步想法。',
    lines: [line(question.level === 'kindergarten' ? '幼兒' : '學生', path.outcomes[session.choices[1] ?? 0]), line('老師', '好，我們一起想想，之後怎麼確認你需要的幫忙。')],
    question: '最後，你會如何安排後續關心？', choices: ['約定下次簡短確認進度的時間。', '請對方說出接下來的小目標，約好遇到困難時怎麼求助。'], feedback: sharedFinalFeedback
  };
}
export function scenarioFeedback(session, index = session.step) {
  const node = scenarioNode(session, index);
  // Free text is a reflection exercise; it is never scored or evaluated by AI.
  return node.feedback[session.mode === 'text' ? 0 : session.choices[index] ?? 0];
}
