// ================= 实力评估：纯前端本地估算 =================
// 想调整评分口径，只改下面第 1~6 节的常量即可，逻辑部分不用动。
(function () {
  'use strict';

  var STORAGE_KEY = 'cpp_skill_score_v1';
  var FULL_CIRC = 326.73; // 环形进度条周长 = 2πr，r = 52

  /* ---------- 1. 公开权重（合计必须 = 100） ---------- */
  var WEIGHTS = [
    { key: 'basic',    label: '基础语法', weight: 20 },
    { key: 'stl',      label: 'STL',      weight: 20 },
    { key: 'algo',     label: '算法',     weight: 30 },
    { key: 'practice', label: '刷题量',   weight: 20 },
    { key: 'project',  label: '项目实践', weight: 10 }
  ];

  /* ---------- 2. 阶段 → 各维度基准分（0-100） ---------- */
  var STAGES = {
    syntax:  { basic: 70,  stl: 30, algo: 15, project: 10 },
    stl:     { basic: 90,  stl: 75, algo: 40, project: 20 },
    algo:    { basic: 100, stl: 92, algo: 75, project: 35 },
    project: { basic: 100, stl: 98, algo: 88, project: 90 }
  };

  /* ---------- 3. 最高难度 → 算法维度加成 ---------- */
  var DIFFICULTY_BONUS = { d1: 0, d2: 6, d3: 12, d4: 20, d5: 27, d6: 34 };

  /* ---------- 4. 通过题数 → 刷题量维度（分档线性插值） ---------- */
  var SOLVED_ANCHORS = [
    [0, 0], [10, 18], [30, 32], [80, 48], [150, 60],
    [300, 72], [600, 85], [1000, 93], [2000, 100]
  ];

  /* ---------- 5. 等级划分 ---------- */
  var TIERS = [
    { max: 29,  name: 'Lv.1 新手上路',   color: '#94a3b8', note: '先把 if / for / 函数 / 数组写熟，再刷 20 道入门题。' },
    { max: 44,  name: 'Lv.2 语法熟练',   color: '#38bdf8', note: '能写完整程序了，开始啃 vector / string / map，每天固定 1 题。' },
    { max: 59,  name: 'Lv.3 STL 上手',   color: '#22c55e', note: '容器会用之后，重点是「算法 + 题量」两条腿一起走。' },
    { max: 74,  name: 'Lv.4 算法入门',   color: '#f59e0b', note: '能独立做普及 / 提高- 了，试着做整场模拟赛并写题解。' },
    { max: 87,  name: 'Lv.5 提高组水平', color: '#f97316', note: '稳定通过提高组题目，下一步是从「会做」到「限时做对」。' },
    { max: 100, name: 'Lv.6 大神区',     color: '#ec4899', note: '这套权重已经压不住你了，去实战和打比赛吧。' }
  ];

  /* ---------- 6. 短板建议 ---------- */
  var DIM_TIPS = {
    basic:    '回炉基础语法：循环、函数、数组、字符串处理，每种各写 5 道小题。',
    stl:      '把 vector / string / map / set / sort / 前缀和 刷到条件反射。',
    algo:     '按专题突破：二分、贪心、DP、图论、搜索，每个专题 10 题。',
    project:  '动手做个小项目：命令行小工具、小游戏，或者继续给这个主页加功能。',
    practice: '题量是硬指标：定「每天 2 题 + 每周 1 场模拟赛」。'
  };

  /* ================= 计算 ================= */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function toCount(value) {
    var n = parseInt(value, 10);
    if (!isFinite(n) || n < 0) return 0;
    return Math.min(n, 99999);
  }

  function interp(x, anchors) {
    if (x <= anchors[0][0]) return anchors[0][1];
    for (var i = 1; i < anchors.length; i++) {
      if (x <= anchors[i][0]) {
        var x0 = anchors[i - 1][0], y0 = anchors[i - 1][1];
        var x1 = anchors[i][0], y1 = anchors[i][1];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      }
    }
    return anchors[anchors.length - 1][1];
  }

  function tierOf(total) {
    for (var i = 0; i < TIERS.length; i++) {
      if (total <= TIERS[i].max) return TIERS[i];
    }
    return TIERS[TIERS.length - 1];
  }

  function labelOf(key) {
    for (var i = 0; i < WEIGHTS.length; i++) {
      if (WEIGHTS[i].key === key) return WEIGHTS[i].label;
    }
    return key;
  }

  function weightOf(key) {
    for (var i = 0; i < WEIGHTS.length; i++) {
      if (WEIGHTS[i].key === key) return WEIGHTS[i].weight;
    }
    return 0;
  }

  function computeScore(input) {
    var stage = STAGES[input.stage] || STAGES.syntax;
    var bonus = DIFFICULTY_BONUS[input.difficulty] || 0;

    var dims = {
      basic: stage.basic,
      stl: stage.stl,
      algo: clamp(stage.algo + bonus, 0, 100),
      project: stage.project
    };

    // 通过题数不可能多于刷题量，超了按刷题量算
    var solved = input.attempted > 0 ? Math.min(input.solved, input.attempted) : input.solved;
    var rate = input.attempted > 0 ? clamp(solved / input.attempted, 0, 1) : null;

    // 通过率只做 ±10% 的轻微修正，避免小样本把自己刷高
    var rateFactor = rate === null ? 1 : 1 + (rate - 0.5) * 0.2;
    dims.practice = clamp(interp(solved, SOLVED_ANCHORS) * rateFactor, 0, 100);

    var total = 0;
    for (var i = 0; i < WEIGHTS.length; i++) {
      total += dims[WEIGHTS[i].key] * WEIGHTS[i].weight / 100;
    }
    total = clamp(total, 0, 100);

    // 短板 = 「缺口 × 权重」最大的维度，也就是提升起来最划算的那一项
    var weakest = WEIGHTS[0].key, worst = -1;
    for (var j = 0; j < WEIGHTS.length; j++) {
      var deficit = (100 - dims[WEIGHTS[j].key]) * WEIGHTS[j].weight / 100;
      if (deficit > worst) { worst = deficit; weakest = WEIGHTS[j].key; }
    }

    return {
      total: Math.round(total),
      dims: dims,
      tier: tierOf(Math.round(total)),
      weakest: weakest,
      weakestDeficit: worst,
      rate: rate,
      solved: solved
    };
  }

  /* ================= DOM ================= */
  var form = document.getElementById('scoreForm');
  if (!form) return; // 页面里没有这个板块就安静退出

  var els = {
    attempted: document.getElementById('attempted'),
    solved: document.getElementById('solved'),
    difficulty: document.getElementById('difficulty'),
    warn: document.getElementById('scoreWarn'),
    card: document.getElementById('scoreCard'),
    ring: document.getElementById('ringFill'),
    value: document.getElementById('scoreValue'),
    tier: document.getElementById('scoreTier'),
    note: document.getElementById('scoreNote'),
    stats: document.getElementById('scoreStats'),
    dims: document.getElementById('scoreDims'),
    tip: document.getElementById('scoreTip'),
    share: document.getElementById('scoreShare'),
    reset: document.getElementById('scoreReset')
  };

  // 五条维度进度条只创建一次，之后只改数值
  var dimNodes = {};
  (function buildDims() {
    els.dims.innerHTML = '';
    WEIGHTS.forEach(function (w) {
      var row = document.createElement('div');
      row.className = 'dim-row';

      var head = document.createElement('div');
      head.className = 'dim-head';
      var name = document.createElement('span');
      name.className = 'dim-name mono';
      name.textContent = w.label;
      var weight = document.createElement('span');
      weight.className = 'dim-weight mono';
      weight.textContent = w.weight + '%';
      var points = document.createElement('span');
      points.className = 'dim-points mono';
      head.appendChild(name);
      head.appendChild(weight);
      head.appendChild(points);

      var track = document.createElement('div');
      track.className = 'dim-track';
      var fill = document.createElement('div');
      fill.className = 'dim-fill';
      track.appendChild(fill);

      row.appendChild(head);
      row.appendChild(track);
      els.dims.appendChild(row);

      dimNodes[w.key] = { points: points, fill: fill };
    });
  })();

  /* ================= 读写表单 ================= */
  function readForm() {
    var checked = form.querySelector('input[name="stage"]:checked');
    return {
      stage: checked ? checked.value : 'syntax',
      attempted: toCount(els.attempted.value),
      solved: toCount(els.solved.value),
      difficulty: els.difficulty.value || 'd1'
    };
  }

  function setRadioValue(value) {
    var radios = form.querySelectorAll('input[name="stage"]');
    for (var i = 0; i < radios.length; i++) {
      if (radios[i].value === value) radios[i].checked = true;
    }
  }

  function setSelectValue(value) {
    var options = els.difficulty.options;
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === value) els.difficulty.selectedIndex = i;
    }
  }

  function applyInput(input) {
    if (!input) return;
    setRadioValue(input.stage);
    if (typeof input.attempted === 'number' && input.attempted > 0) els.attempted.value = String(input.attempted);
    if (typeof input.solved === 'number' && input.solved > 0) els.solved.value = String(input.solved);
    setSelectValue(input.difficulty);
  }

  /* ================= 渲染 ================= */
  // persist = false 用于「打开别人分享的链接」：只展示，不覆盖访客自己存的数据
  function render(persist) {
    var input = readForm();
    var res = computeScore(input);
    var untouched = input.solved === 0 && input.attempted === 0;

    els.ring.style.strokeDashoffset = (FULL_CIRC * (1 - res.total / 100)).toFixed(2);
    els.value.textContent = String(res.total);
    els.card.style.setProperty('--ring-color', res.tier.color);
    els.tier.textContent = res.tier.name;
    els.note.textContent = untouched
      ? '先按真实情况选阶段、填刷题量，分数会更准。'
      : res.tier.note;

    var bits = [];
    if (input.solved > 0) bits.push('通过 ' + res.solved + ' 题');
    if (res.rate !== null) bits.push('通过率 ' + Math.round(res.rate * 100) + '%');
    var diffIndex = els.difficulty.selectedIndex;
    if (diffIndex >= 0) bits.push('最高难度 ' + els.difficulty.options[diffIndex].text);
    els.stats.textContent = bits.join(' · ');

    WEIGHTS.forEach(function (w) {
      var v = res.dims[w.key];
      dimNodes[w.key].points.textContent = v.toFixed(1);
      dimNodes[w.key].fill.style.width = clamp(v, 0, 100) + '%';
    });

    if (res.weakestDeficit < 1) {
      els.tip.textContent = '五个维度比较均衡，保持题感就行。';
    } else {
      els.tip.textContent = labelOf(res.weakest) + '（权重 ' + weightOf(res.weakest) + '%）· '
        + DIM_TIPS[res.weakest];
    }

    var invalid = input.attempted > 0 && input.solved > input.attempted;
    els.warn.hidden = !invalid;
    els.warn.textContent = invalid ? '通过题数大于刷题量，已按刷题量计入。' : '';

    if (persist !== false) save(input);
  }

  /* ================= 持久化 / 分享链接 ================= */
  function save(input) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
    } catch (e) { /* 隐私模式下写入失败就忽略 */ }
  }

  function readStorage() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : null;
    } catch (e) {
      return null;
    }
  }

  function readUrlInput() {
    if (typeof URLSearchParams === 'undefined') return null;
    var p = new URLSearchParams(location.search);
    if (!p.has('stage') && !p.has('s') && !p.has('a') && !p.has('d')) return null;
    return {
      stage: p.get('stage') || 'syntax',
      attempted: toCount(p.get('a')),
      solved: toCount(p.get('s')),
      difficulty: p.get('d') || 'd1'
    };
  }

  function shareUrl() {
    var input = readForm();
    var p = new URLSearchParams();
    p.set('stage', input.stage);
    if (input.attempted) p.set('a', String(input.attempted));
    if (input.solved) p.set('s', String(input.solved));
    p.set('d', input.difficulty);
    var base = location.protocol === 'file:'
      ? location.href.split('#')[0].split('?')[0]
      : location.origin + location.pathname;
    return base + '?' + p.toString() + '#score';
  }

  function copyText(text) {
    return new Promise(function (resolve, reject) {
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        if (ok) resolve(); else reject(new Error('copy-failed'));
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(resolve, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ================= 事件 ================= */
  els.share.addEventListener('click', function () {
    var original = els.share.textContent;
    copyText(shareUrl()).then(function () {
      els.share.textContent = '已复制 ✓';
      setTimeout(function () { els.share.textContent = original; }, 1600);
    }, function () {
      els.share.textContent = '复制失败，请手动复制地址栏';
      setTimeout(function () { els.share.textContent = original; }, 2200);
    });
  });

  els.reset.addEventListener('click', function () {
    form.reset();
    els.difficulty.selectedIndex = 0;
    render();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    // 清掉分享参数，避免刷新又被填回来
    if (location.search && history.replaceState) {
      try {
        history.replaceState(null, '', location.pathname + (location.hash || '#score'));
      } catch (e) { /* file:// 下可能不允许，忽略 */ }
    }
  });

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    render();
  });

  /* ================= 初始化 ================= */
  var urlInput = readUrlInput();
  applyInput(urlInput || readStorage());
  render(!urlInput);
})();
