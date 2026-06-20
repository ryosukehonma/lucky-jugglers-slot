'use client';

import { useEffect, useRef, useState } from 'react';
import { useSlotGame } from '@/lib/useSlotGame';
import { Reels } from './Reels';
import { InfoPanel } from './InfoPanel';
import { Controls } from './Controls';

export function SlotMachine() {
  const {
    state,
    actions,
    setWinAnimationCallback,
    setScreenShakeCallback,
    setFlashReelsCallback,
    setHighlightSymbolsCallback,
  } = useSlotGame();

  const [flashReels, setFlashReels] = useState(false);
  const [showHighlight, setShowHighlight] = useState(false);
  const cabinetRef = useRef<HTMLDivElement>(null);

  // Setup effect callbacks
  useEffect(() => {
    setScreenShakeCallback(() => {
      if (!cabinetRef.current) return;
      cabinetRef.current.classList.remove('win-animation');
      void cabinetRef.current.offsetWidth;
      cabinetRef.current.classList.add('win-animation');
      setTimeout(() => {
        cabinetRef.current?.classList.remove('win-animation');
      }, 400);
    });

    setFlashReelsCallback(() => {
      setFlashReels(true);
      setTimeout(() => setFlashReels(false), 200);
    });

    setHighlightSymbolsCallback(() => {
      setShowHighlight(true);
      setTimeout(() => setShowHighlight(false), 300);
    });

    setWinAnimationCallback(() => {
      const colors = ['gold', 'pink', 'cyan'];
      const x = window.innerWidth / 2;
      const y = window.innerHeight / 2;

      for (let i = 0; i < 20; i++) {
        const confetti = document.createElement('div');
        confetti.className = `confetti ${colors[Math.floor(Math.random() * colors.length)]}`;
        confetti.style.left = x + 'px';
        confetti.style.top = y + 'px';
        confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
        document.body.appendChild(confetti);

        setTimeout(() => confetti.remove(), 1500);
      }
    });
  }, [
    setScreenShakeCallback,
    setFlashReelsCallback,
    setHighlightSymbolsCallback,
    setWinAnimationCallback,
  ]);

  const reels = [
    actions.getReel(0),
    actions.getReel(1),
    actions.getReel(2),
  ];

  return (
    <div ref={cabinetRef} className="cabinet" style={{ margin: '0 auto' }}>
      <div className="top-panel">
        <h1>GO!GO!ジャグラー</h1>
        <div className={`gogo-lamp ${state.bonusType ? 'on' : ''}`}>
          {state.bonusType ? '🔴 GO!GO!' : '⚪ GOGOLAMP'}
        </div>
      </div>

      <Reels
        reels={reels}
        spinning={state.spinning}
        reelStopped={state.reelStopped}
        isWinResult={state.isWinResult}
        flashReels={flashReels}
      />

      <InfoPanel
        medals={state.medals}
        diff={state.diff}
        games={state.games}
        setting={state.setting}
        onSettingChange={actions.changeSetting}
      />

      <div className={`bonus-banner ${state.bonusType ? 'active' : ''}`}>
        {state.bonusType === 'BIG'
          ? '🎉 BIGボーナス確定!! GO!GO!ジャグラー!! 🎉'
          : state.bonusType === 'REG'
          ? '🎊 REGボーナス確定!! 🎊'
          : 'ボーナス待機中...'}
      </div>

      <Controls
        spinning={state.spinning}
        reelStopped={state.reelStopped}
        onStopReel={actions.stopReel}
        onBet={actions.placeBet}
        medals={state.medals}
        selectedBet={state.bet}
        bonusType={state.bonusType}
      />

      <div className="result-line">
        {state.resultMessage}
      </div>
    </div>
  );
}
