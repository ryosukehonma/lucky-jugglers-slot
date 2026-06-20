import { useState, useCallback, useRef } from 'react';

export interface Symbol {
  ch: string;
  name: string;
}

export const SYM: Record<string, Symbol> = {
  CHERRY: { ch: '🍒', name: 'チェリー' },
  GRAPE: { ch: '🍇', name: 'ブドウ' },
  BELL: { ch: '🔔', name: 'ベル' },
  REPLAY: { ch: '🔄', name: 'リプレイ' },
  BAR: { ch: 'BAR', name: 'BAR' },
  SEVEN: { ch: '7', name: 'セブン' },
  BLANK: { ch: '⬛', name: '-' },
};

const buildStrip = (names: string[]): Symbol[] => names.map(n => SYM[n as keyof typeof SYM]);

const STRIPS = [
  buildStrip(['SEVEN','BLANK','BAR','BLANK','REPLAY','BLANK','CHERRY','BLANK','GRAPE','BLANK','BELL','BLANK','CHERRY','BLANK','BAR','BLANK','REPLAY','BLANK','GRAPE','BLANK','BELL']),
  buildStrip(['SEVEN','BLANK','BAR','BLANK','REPLAY','BLANK','BLANK','GRAPE','BLANK','BELL','BLANK','BLANK','BAR','BLANK','REPLAY','BLANK','GRAPE','BLANK','BELL','BLANK','BLANK']),
  buildStrip(['SEVEN','BLANK','BAR','BLANK','REPLAY','BLANK','CHERRY','BLANK','GRAPE','BLANK','BELL','BLANK','CHERRY','BLANK','BAR','BLANK','REPLAY','BLANK','GRAPE','BLANK','BELL']),
];

const SETTINGS = {
  1: { big: 1/360, reg: 1/480, grape: 1/6.0, cherry: 1/30, bell: 1/100, replay: 1/7.3 },
  2: { big: 1/340, reg: 1/450, grape: 1/5.9, cherry: 1/29, bell: 1/95, replay: 1/7.3 },
  3: { big: 1/320, reg: 1/420, grape: 1/5.8, cherry: 1/28, bell: 1/90, replay: 1/7.3 },
  4: { big: 1/300, reg: 1/390, grape: 1/5.6, cherry: 1/27, bell: 1/85, replay: 1/7.3 },
  5: { big: 1/280, reg: 1/360, grape: 1/5.4, cherry: 1/26, bell: 1/80, replay: 1/7.3 },
  6: { big: 1/240, reg: 1/300, grape: 1/5.0, cherry: 1/25, bell: 1/70, replay: 1/7.3 },
};

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function lottery(setting: number): string {
  const t = SETTINGS[setting as keyof typeof SETTINGS];
  const r = Math.random();
  let acc = 0;
  acc += t.big; if (r < acc) return 'BIG';
  acc += t.reg; if (r < acc) return 'REG';
  acc += t.grape; if (r < acc) return 'GRAPE';
  acc += t.cherry; if (r < acc) return 'CHERRY';
  acc += t.bell; if (r < acc) return 'BELL';
  acc += t.replay; if (r < acc) return 'REPLAY';
  return 'MISS';
}

function neededSymbolForReel(res: string, i: number): string | null {
  switch (res) {
    case 'BIG': return 'SEVEN';
    case 'REG': return 'BAR';
    case 'GRAPE': return 'GRAPE';
    case 'CHERRY': return i === 0 ? 'CHERRY' : null;
    case 'BELL': return 'BELL';
    case 'REPLAY': return 'REPLAY';
    default: return null;
  }
}

export interface GameState {
  medals: number;
  diff: number;
  games: number;
  setting: number;
  bet: number;
  bonusType: 'BIG' | 'REG' | null;
  bonusGamesLeft: number;
  bonusMedalsGot: number;
  spinning: boolean;
  reelStopped: boolean[];
  reelPos: number[];
  pendingResult: string | null;
  message: string;
  resultMessage: string;
  isWinResult: boolean;
  paylineActive: [boolean, boolean, boolean];
}

export interface GameActions {
  placeBet: (amount: 1 | 2 | 3) => void;
  stopReel: (index: number) => void;
  changeSetting: (setting: number) => void;
  getReel: (index: number) => Symbol[];
  triggerWinAnimation: () => void;
  triggerScreenShake: () => void;
  triggerFlashReels: () => void;
  triggerHighlightSymbols: () => void;
}

export const useSlotGame = () => {
  const [state, setState] = useState<GameState>({
    medals: 3000,
    diff: 0,
    games: 0,
    setting: 6,
    bet: 3,
    bonusType: null,
    bonusGamesLeft: 0,
    bonusMedalsGot: 0,
    spinning: false,
    reelStopped: [true, true, true],
    reelPos: [0, 0, 0],
    pendingResult: null,
    message: '',
    resultMessage: '',
    isWinResult: false,
    paylineActive: [true, false, false],
  });

  const spinTimersRef = useRef<(NodeJS.Timeout | null)[]>([null, null, null]);
  const winAnimationCallbackRef = useRef<() => void>(() => {});
  const screenShakeCallbackRef = useRef<() => void>(() => {});
  const flashReelsCallbackRef = useRef<() => void>(() => {});
  const highlightSymbolsCallbackRef = useRef<() => void>(() => {});

  const setWinAnimationCallback = useCallback((cb: () => void) => {
    winAnimationCallbackRef.current = cb;
  }, []);

  const setScreenShakeCallback = useCallback((cb: () => void) => {
    screenShakeCallbackRef.current = cb;
  }, []);

  const setFlashReelsCallback = useCallback((cb: () => void) => {
    flashReelsCallbackRef.current = cb;
  }, []);

  const setHighlightSymbolsCallback = useCallback((cb: () => void) => {
    highlightSymbolsCallbackRef.current = cb;
  }, []);

  const triggerWinAnimation = useCallback(() => {
    screenShakeCallbackRef.current();
    flashReelsCallbackRef.current();
    highlightSymbolsCallbackRef.current();
    winAnimationCallbackRef.current();
  }, []);

  const finishSpin = useCallback(() => {
    setState(prevState => {
      if (prevState.spinning === false) return prevState;

      const res = prevState.pendingResult || 'MISS';
      let payout = 0;
      let message = '';
      let newBonusType = prevState.bonusType;
      let newBonusGamesLeft = prevState.bonusGamesLeft;
      let newBonusMedalsGot = prevState.bonusMedalsGot;

      if (prevState.bonusType) {
        let got = 0;
        if (res === 'GRAPE' || res === 'BELL') {
          got = 8;
          triggerWinAnimation();
        }
        newBonusMedalsGot = prevState.bonusMedalsGot + got;
        newBonusGamesLeft = prevState.bonusGamesLeft - 1;
        message = got > 0 ? `+${got}枚 (ボーナス中獲得:${newBonusMedalsGot}枚)` : 'ハズレ';

        if (newBonusGamesLeft <= 0 || newBonusMedalsGot >= (prevState.bonusType === 'BIG' ? 240 : 96)) {
          message = `ボーナス終了! 獲得 ${newBonusMedalsGot}枚`;
          newBonusType = null;
          newBonusGamesLeft = 0;
        }

        return {
          ...prevState,
          spinning: false,
          medals: prevState.medals + got,
          diff: prevState.diff + got,
          bonusType: newBonusType,
          bonusGamesLeft: newBonusGamesLeft,
          bonusMedalsGot: newBonusMedalsGot,
          resultMessage: message,
          message: '',
        };
      }

      if (res === 'BIG' || res === 'REG') {
        newBonusType = res;
        payout = 0;
        message = `${res}ボーナス成立! BETを押してボーナスゲームへ`;
        newBonusGamesLeft = res === 'BIG' ? 30 : 12;
        newBonusMedalsGot = 0;
        triggerWinAnimation();
      } else if (res === 'GRAPE') {
        payout = 8;
        message = 'ブドウ揃い! +8枚';
        triggerWinAnimation();
      } else if (res === 'CHERRY') {
        payout = 2;
        message = 'チェリー揃い! +2枚';
        triggerWinAnimation();
      } else if (res === 'BELL') {
        payout = 8;
        message = 'ベル揃い! +8枚';
        triggerWinAnimation();
      } else if (res === 'REPLAY') {
        payout = 0;
        message = 'リプレイ! 次回BET不要';
        triggerWinAnimation();
      } else {
        message = '残念...';
      }

      return {
        ...prevState,
        spinning: false,
        bonusType: newBonusType,
        bonusGamesLeft: newBonusGamesLeft,
        bonusMedalsGot: newBonusMedalsGot,
        medals: prevState.medals + payout,
        diff: prevState.diff + payout,
        resultMessage: message,
        isWinResult: payout > 0 || (res === 'BIG' || res === 'REG') || res === 'REPLAY',
        message: '',
      };
    });
  }, [triggerWinAnimation]);

  const spinLoop = useCallback((reelIndex: number) => {
    const tick = () => {
      setState(prevState => {
        if (prevState.reelStopped[reelIndex]) return prevState;

        const newPos = mod(prevState.reelPos[reelIndex] + 1, STRIPS[reelIndex].length);
        const newReelPos = [...prevState.reelPos];
        newReelPos[reelIndex] = newPos;

        return { ...prevState, reelPos: newReelPos };
      });

      spinTimersRef.current[reelIndex] = setTimeout(tick, 70);
    };
    tick();
  }, []);

  const stopReel = useCallback((reelIndex: number) => {
    setState(prevState => {
      if (prevState.reelStopped[reelIndex]) return prevState;

      clearTimeout(spinTimersRef.current[reelIndex] || undefined);
      const strip = STRIPS[reelIndex];
      const needed = neededSymbolForReel(prevState.pendingResult || '', reelIndex);
      let newPos = prevState.reelPos[reelIndex];

      if (needed) {
        for (let slip = 0; slip <= 4; slip++) {
          const idx = mod(newPos + slip, strip.length);
          if (strip[idx].name === SYM[needed as keyof typeof SYM].name) {
            newPos = idx;
            break;
          }
        }
      }

      const newReelStopped = [...prevState.reelStopped];
      newReelStopped[reelIndex] = true;

      const newReelPos = [...prevState.reelPos];
      newReelPos[reelIndex] = newPos;

      const allStopped = newReelStopped.every(s => s);

      return {
        ...prevState,
        reelStopped: newReelStopped,
        reelPos: newReelPos,
      };
    });

    setTimeout(() => {
      setState(prevState => {
        if (prevState.reelStopped.every(s => s)) {
          finishSpin();
        }
        return prevState;
      });
    }, 0);
  }, [finishSpin]);

  const startSpin = useCallback(() => {
    setState(prevState => ({
      ...prevState,
      spinning: true,
      reelStopped: [false, false, false],
      resultMessage: '',
    }));

    flashReelsCallbackRef.current();

    for (let i = 0; i < 3; i++) {
      spinLoop(i);
    }
  }, [spinLoop]);

  const placeBet = useCallback((amount: 1 | 2 | 3) => {
    setState(prevState => {
      if (prevState.spinning) return prevState;

      const newBet = amount;
      const newPayline: [boolean, boolean, boolean] = [true, newBet >= 2, newBet >= 3];

      if (prevState.bonusType) {
        if (prevState.medals < newBet) {
          return { ...prevState, bet: newBet, paylineActive: newPayline };
        }

        const r = Math.random();
        const result = r < 0.55 ? 'GRAPE' : (r < 0.65 ? 'BELL' : 'MISS');

        setState(p => ({
          ...p,
          spinning: true,
          reelStopped: [false, false, false],
          games: p.games + 1,
          medals: p.medals - newBet,
          diff: p.diff - newBet,
          pendingResult: result,
        }));

        flashReelsCallbackRef.current();
        for (let i = 0; i < 3; i++) {
          spinLoop(i);
        }

        return { ...prevState, bet: newBet, paylineActive: newPayline };
      }

      if (prevState.medals < newBet) {
        return { ...prevState, bet: newBet, paylineActive: newPayline };
      }

      const lotteryResult = lottery(prevState.setting);

      setState(p => ({
        ...p,
        games: p.games + 1,
        medals: p.medals - newBet,
        diff: p.diff - newBet,
        pendingResult: lotteryResult,
      }));

      return { ...prevState, bet: newBet, paylineActive: newPayline };
    });

    setTimeout(() => startSpin(), 0);
  }, [startSpin, spinLoop]);

  const changeSetting = useCallback((setting: number) => {
    setState(prevState => ({
      ...prevState,
      setting: Math.max(1, Math.min(6, setting)),
    }));
  }, []);

  const getReel = useCallback((index: number): Symbol[] => {
    const symbols: Symbol[] = [];
    const strip = STRIPS[index];
    const pos = state.reelPos[index];

    for (let k = -1; k <= 1; k++) {
      const idx = mod(pos + k, strip.length);
      symbols.push(strip[idx]);
    }

    return symbols;
  }, [state.reelPos]);

  const actions: GameActions = {
    placeBet,
    stopReel,
    changeSetting,
    getReel,
    triggerWinAnimation,
    triggerScreenShake: () => screenShakeCallbackRef.current(),
    triggerFlashReels: () => flashReelsCallbackRef.current(),
    triggerHighlightSymbols: () => highlightSymbolsCallbackRef.current(),
  };

  return {
    state,
    actions,
    setWinAnimationCallback,
    setScreenShakeCallback,
    setFlashReelsCallback,
    setHighlightSymbolsCallback,
  };
};
