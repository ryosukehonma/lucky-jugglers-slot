// ===== シンボル定義 =====
const SYM = {
  CHERRY: { ch: '🍒', name: 'チェリー' },
  GRAPE:  { ch: '🍇', name: 'ブドウ' },
  BELL:   { ch: '🔔', name: 'ベル' },
  REPLAY: { ch: '🔄', name: 'リプレイ' },
  BAR:    { ch: 'BAR', name: 'BAR' },
  SEVEN:  { ch: '7', name: 'セブン' },
  BLANK:  { ch: '⬛', name: '-' },
};

// 各リール21コマの配列(左・中・右で配置を変える=実機のリール配列を模したオリジナル配列)
const STRIPS = [
  buildStrip(['SEVEN','BLANK','BAR','BLANK','REPLAY','BLANK','CHERRY','BLANK','GRAPE','BLANK','BELL','BLANK','CHERRY','BLANK','BAR','BLANK','REPLAY','BLANK','GRAPE','BLANK','BELL']),
  buildStrip(['SEVEN','BLANK','BAR','BLANK','REPLAY','BLANK','BLANK','GRAPE','BLANK','BELL','BLANK','BLANK','BAR','BLANK','REPLAY','BLANK','GRAPE','BLANK','BELL','BLANK','BLANK']),
  buildStrip(['SEVEN','BLANK','BAR','BLANK','REPLAY','BLANK','CHERRY','BLANK','GRAPE','BLANK','BELL','BLANK','CHERRY','BLANK','BAR','BLANK','REPLAY','BLANK','GRAPE','BLANK','BELL']),
];

function buildStrip(names) { return names.map(n => SYM[n]); }

// ===== 設定ごとの抽選テーブル(分母方式、オリジナル近似値) =====
// big, reg, grape, cherry, bell, replay は当選率(1/x)
const SETTINGS = {
  1: { big: 1/360, reg: 1/480, grape: 1/6.0,  cherry: 1/30, bell: 1/100, replay: 1/7.3 },
  2: { big: 1/340, reg: 1/450, grape: 1/5.9,  cherry: 1/29, bell: 1/95,  replay: 1/7.3 },
  3: { big: 1/320, reg: 1/420, grape: 1/5.8,  cherry: 1/28, bell: 1/90,  replay: 1/7.3 },
  4: { big: 1/300, reg: 1/390, grape: 1/5.6,  cherry: 1/27, bell: 1/85,  replay: 1/7.3 },
  5: { big: 1/280, reg: 1/360, grape: 1/5.4,  cherry: 1/26, bell: 1/80,  replay: 1/7.3 },
  6: { big: 1/240, reg: 1/300, grape: 1/5.0,  cherry: 1/25, bell: 1/70,  replay: 1/7.3 },
};

// ===== 状態 =====
const state = {
  medals: 3000,
  diff: 0,
  games: 0,
  setting: 6,
  bet: 3,            // 1〜3枚賭け
  bonusType: null,   // 'BIG' | 'REG' | null
  bonusGamesLeft: 0,
  bonusMedalsGot: 0,
  spinning: false,
  reelStopped: [true, true, true],
  reelPos: [0, 0, 0],     // 現在の表示位置インデックス
  reelOffsetPx: [0, 0, 0],
  spinTimers: [null, null, null],
  pendingResult: null,    // この回の抽選結果
};

// ===== DOM =====
const elReels = [document.getElementById('reel0'), document.getElementById('reel1'), document.getElementById('reel2')];
const elMedals = document.getElementById('medals');
const elDiff = document.getElementById('diff');
const elGames = document.getElementById('games');
const elSetting = document.getElementById('settingSelect');
const elGogoLamp = document.getElementById('gogoLamp');
const elBonusBanner = document.getElementById('bonusBanner');
const elResultLine = document.getElementById('resultLine');
const leverBtn = document.getElementById('leverBtn');
const stopBtns = [document.getElementById('stop0'), document.getElementById('stop1'), document.getElementById('stop2')];
const betBtns = [document.getElementById('bet1'), document.getElementById('bet2'), document.getElementById('bet3')];
const plTop = document.getElementById('plTop');
const plCenter = document.getElementById('plCenter');
const plBottom = document.getElementById('plBottom');
const elCabinet = document.querySelector('.cabinet');
const reelWindows = document.querySelectorAll('.reel-window');

elSetting.value = state.setting;
elSetting.addEventListener('change', () => { state.setting = Number(elSetting.value); });

// ===== リール初期描画(3コマ分を縦に並べる。中央が現在の有効ライン) =====
function renderReel(i) {
  const strip = STRIPS[i];
  const pos = state.reelPos[i];
  elReels[i].innerHTML = '';
  // 上1コマ・中央(有効ライン)・下1コマを表示
  for (let k = -1; k <= 1; k++) {
    const idx = mod(pos + k, strip.length);
    const div = document.createElement('div');
    div.className = 'symbol';
    div.textContent = strip[idx].ch;
    elReels[i].appendChild(div);
  }
  elReels[i].style.top = '-80px'; // 中央コマをウィンドウ中央に合わせる
}

function mod(n, m) { return ((n % m) + m) % m; }

// ===== ビジュアルエフェクト関数 =====
function shakeScreen() {
  elCabinet.classList.remove('win-animation');
  void elCabinet.offsetWidth; // リフロー強制
  elCabinet.classList.add('win-animation');
  setTimeout(() => elCabinet.classList.remove('win-animation'), 400);
}

function createConfetti(x = window.innerWidth / 2, y = window.innerHeight / 2) {
  const colors = ['gold', 'pink', 'cyan'];
  for (let i = 0; i < 20; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti ' + colors[Math.floor(Math.random() * colors.length)];
    confetti.style.left = x + 'px';
    confetti.style.top = y + 'px';
    confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(confetti);
    
    setTimeout(() => confetti.remove(), 1500);
  }
}

function flashReels() {
  reelWindows.forEach(reel => {
    reel.classList.add('spinning');
    setTimeout(() => reel.classList.remove('spinning'), 200);
  });
}

function highlightWinSymbols() {
  const symbols = document.querySelectorAll('.symbol.center-line');
  symbols.forEach(sym => {
    sym.classList.add('win');
    setTimeout(() => sym.classList.remove('win'), 300);
  });
}

function activateBonusBanner() {
  elBonusBanner.classList.add('active');
}

function deactivateBonusBanner() {
  elBonusBanner.classList.remove('active');
}

function playWinAnimation() {
  shakeScreen();
  flashReels();
  highlightWinSymbols();
  createConfetti();
}

for (let i = 0; i < 3; i++) renderReel(i);

// ===== BET(1〜3枚賭け。ジャグラーと同様に賭け枚数で有効ラインが変わる) =====
betBtns.forEach((btn, idx) => {
  const betAmount = idx + 1;
  btn.addEventListener('click', () => {
    if (state.spinning) return;
    state.bet = betAmount;
    updatePaylineDisplay();

    if (state.bonusType) {
      startBonusSpin();
      return;
    }
    if (state.medals < betAmount) {
      elResultLine.textContent = 'メダルが足りません';
      return;
    }
    state.medals -= betAmount;
    state.diff -= betAmount;
    updateInfo();
    lotteryAndSpin();
  });
});

function updatePaylineDisplay() {
  // 1枚=センターのみ、2枚=センター+トップ、3枚=センター+トップ+ボトム
  plCenter.classList.add('active');
  plTop.classList.toggle('active', state.bet >= 2);
  plBottom.classList.toggle('active', state.bet >= 3);
  betBtns.forEach((b, i) => b.classList.toggle('selected', i === state.bet - 1));
}
updatePaylineDisplay();

function updateInfo() {
  elMedals.textContent = state.medals;
  elDiff.textContent = (state.diff >= 0 ? '+' : '') + state.diff;
  elGames.textContent = state.games;
}

// ===== 抽選 =====
function lottery() {
  const t = SETTINGS[state.setting];
  const r = Math.random();
  let acc = 0;
  acc += t.big;    if (r < acc) return 'BIG';
  acc += t.reg;    if (r < acc) return 'REG';
  acc += t.grape;  if (r < acc) return 'GRAPE';
  acc += t.cherry; if (r < acc) return 'CHERRY';
  acc += t.bell;   if (r < acc) return 'BELL';
  acc += t.replay; if (r < acc) return 'REPLAY';
  return 'MISS';
}

function lotteryAndSpin() {
  state.games++;
  state.pendingResult = lottery();
  startSpin();
}

// ===== スピン制御 =====
function startSpin() {
  state.spinning = true;
  elResultLine.textContent = '';
  leverBtn.disabled = true;
  betBtns.forEach(b => b.disabled = true);
  flashReels();
  for (let i = 0; i < 3; i++) {
    state.reelStopped[i] = false;
    stopBtns[i].disabled = false;
    spinLoop(i);
  }
}

function spinLoop(i) {
  function tick() {
    if (state.reelStopped[i]) return;
    state.reelPos[i] = mod(state.reelPos[i] + 1, STRIPS[i].length);
    renderReel(i);
    state.spinTimers[i] = setTimeout(tick, 70);
  }
  tick();
}

// ===== 各リール停止 =====
stopBtns.forEach((btn, i) => {
  btn.addEventListener('click', () => stopReel(i));
});

function stopReel(i) {
  if (state.reelStopped[i]) return;
  clearTimeout(state.spinTimers[i]);
  state.reelStopped[i] = true;
  btnDisable(i);

  // 目標シンボルへの引き込み(最大4コマスリップで実機を模す)
  const needed = neededSymbolForReel(i);
  if (needed) {
    const strip = STRIPS[i];
    for (let slip = 0; slip <= 4; slip++) {
      const idx = mod(state.reelPos[i] + slip, strip.length);
      if (strip[idx] === SYM[needed]) {
        state.reelPos[i] = idx;
        break;
      }
    }
  }
  renderReel(i);

  if (state.reelStopped.every(s => s)) {
    finishSpin();
  }
}

function btnDisable(i) { stopBtns[i].disabled = true; }

// 結果に応じて、このリールに必要なシンボルを返す(揃え可能な範囲で)
function neededSymbolForReel(i) {
  const res = state.pendingResult;
  switch (res) {
    case 'BIG': return 'SEVEN';
    case 'REG': return 'BAR';
    case 'GRAPE': return 'GRAPE';
    case 'CHERRY': return i === 0 ? 'CHERRY' : null; // 左リールのみ要求(他は自由)
    case 'BELL': return 'BELL';
    case 'REPLAY': return 'REPLAY';
    default: return null; // MISS:何もしない
  }
}

// ===== 停止後処理 =====
function finishSpin() {
  state.spinning = false;
  leverBtn.disabled = true;
  betBtns.forEach(b => b.disabled = false);

  const res = state.pendingResult;
  let payout = 0;
  let message = '';

  if (res === 'BIG' || res === 'REG') {
    state.bonusType = res;
    flashGogoLamp(true);
    activateBonusBanner();
    elBonusBanner.textContent = res === 'BIG' ? '🎉 BIGボーナス確定!! GO!GO!ジャグラー!! 🎉' : '🎊 REGボーナス確定!! 🎊';
    message = `${res}ボーナス成立! BETを押してボーナスゲームへ`;
    state.bonusGamesLeft = res === 'BIG' ? 30 : 12;
    state.bonusMedalsGot = 0;
    playWinAnimation();
  } else if (res === 'GRAPE') {
    payout = 8; message = 'ブドウ揃い! +8枚'; playWinAnimation();
  } else if (res === 'CHERRY') {
    payout = 2; message = 'チェリー揃い! +2枚'; playWinAnimation();
  } else if (res === 'BELL') {
    payout = 8; message = 'ベル揃い! +8枚'; playWinAnimation();
  } else if (res === 'REPLAY') {
    payout = 0; message = 'リプレイ! 次回BET不要'; playWinAnimation();
  } else {
    message = '残念...';
  }

  if (payout > 0) {
    state.medals += payout;
    state.diff += payout;
  }
  updateInfo();
  elResultLine.classList.toggle('win', payout > 0 || (res === 'BIG' || res === 'REG') || res === 'REPLAY');
  elResultLine.textContent = message;
}

// ===== ボーナス中スピン =====
function startBonusSpin() {
  if (state.spinning) return;
  if (state.medals < state.bet) {
    elResultLine.textContent = 'メダルが足りません';
    return;
  }
  state.medals -= state.bet;
  state.diff -= state.bet;
  state.games++;
  // ボーナス中はブドウ高確率(小役ラッシュを簡易表現)
  const r = Math.random();
  state.pendingResult = r < 0.55 ? 'GRAPE' : (r < 0.65 ? 'BELL' : 'MISS');
  startSpin();
}

// finishSpin をボーナス対応に拡張
const originalFinishSpin = finishSpin;
finishSpin = function () {
  state.spinning = false;
  betBtns.forEach(b => b.disabled = false);
  const res = state.pendingResult;

  if (state.bonusType) {
    let got = 0;
    if (res === 'GRAPE') { got = 8; playWinAnimation(); }
    else if (res === 'BELL') { got = 8; playWinAnimation(); }
    state.medals += got;
    state.diff += got;
    state.bonusMedalsGot += got;
    state.bonusGamesLeft--;
    updateInfo();
    elResultLine.textContent = got > 0 ? `+${got}枚 (ボーナス中獲得:${state.bonusMedalsGot}枚)` : 'ハズレ';

    if (state.bonusGamesLeft <= 0 || state.bonusMedalsGot >= (state.bonusType === 'BIG' ? 240 : 96)) {
      elBonusBanner.textContent = `ボーナス終了! 獲得 ${state.bonusMedalsGot}枚`;
      deactivateBonusBanner();
      flashGogoLamp(false);
      state.bonusType = null;
      state.bonusGamesLeft = 0;
    }
    return;
  }

  // 通常時はオリジナル処理を実行
  let payout = 0;
  let message = '';

  if (res === 'BIG' || res === 'REG') {
    state.bonusType = res;
    flashGogoLamp(true);
    activateBonusBanner();
    elBonusBanner.textContent = res === 'BIG' ? '🎉 BIGボーナス確定!! GO!GO!ジャグラー!! 🎉' : '🎊 REGボーナス確定!! 🎊';
    message = `${res}ボーナス成立! BETを押してボーナスゲームへ`;
    state.bonusGamesLeft = res === 'BIG' ? 30 : 12;
    state.bonusMedalsGot = 0;
    playWinAnimation();
  } else if (res === 'GRAPE') {
    payout = 8; message = 'ブドウ揃い! +8枚'; playWinAnimation();
  } else if (res === 'CHERRY') {
    payout = 2; message = 'チェリー揃い! +2枚'; playWinAnimation();
  } else if (res === 'BELL') {
    payout = 8; message = 'ベル揃い! +8枚'; playWinAnimation();
  } else if (res === 'REPLAY') {
    payout = 0; message = 'リプレイ! 次回BET不要'; playWinAnimation();
  } else {
    message = '残念...';
  }

  if (payout > 0) {
    state.medals += payout;
    state.diff += payout;
  }
  updateInfo();
  elResultLine.classList.toggle('win', payout > 0 || (res === 'BIG' || res === 'REG') || res === 'REPLAY');
  elResultLine.textContent = message;
};

// ===== レバー(BETすると自動で押せる扱いにする・演出用に残す) =====
leverBtn.addEventListener('click', () => {}); // 演出のみ、BETがレバー代わり

function flashGogoLamp(on) {
  if (on) elGogoLamp.classList.add('on');
  else { elGogoLamp.classList.remove('on'); elBonusBanner.textContent=''; }
}

updateInfo();
