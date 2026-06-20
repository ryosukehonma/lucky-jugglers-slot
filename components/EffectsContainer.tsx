'use client';

import { useRef, useEffect, useCallback } from 'react';

interface EffectsContainerProps {
  onShake: (callback: () => void) => void;
  onFlashReels: (callback: () => void) => void;
  onHighlightSymbols: (callback: () => void) => void;
  onCreateConfetti: (callback: () => void) => void;
}

export function EffectsContainer({
  onShake,
  onFlashReels,
  onHighlightSymbols,
  onCreateConfetti,
}: EffectsContainerProps) {
  const cabinetRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const shakeScreen = useCallback(() => {
    if (!cabinetRef.current) return;
    cabinetRef.current.classList.remove('win-animation');
    void cabinetRef.current.offsetWidth;
    cabinetRef.current.classList.add('win-animation');
    setTimeout(() => {
      cabinetRef.current?.classList.remove('win-animation');
    }, 400);
  }, []);

  const flashReels = useCallback(() => {
    const reelWindows = document.querySelectorAll('.reel-window');
    reelWindows.forEach(reel => {
      reel.classList.add('spinning');
      setTimeout(() => reel.classList.remove('spinning'), 200);
    });
  }, []);

  const highlightWinSymbols = useCallback(() => {
    const symbols = document.querySelectorAll('.symbol.center-line');
    symbols.forEach(sym => {
      sym.classList.add('win');
      setTimeout(() => sym.classList.remove('win'), 300);
    });
  }, []);

  const createConfetti = useCallback(() => {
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
  }, []);

  useEffect(() => {
    onShake(shakeScreen);
    onFlashReels(flashReels);
    onHighlightSymbols(highlightWinSymbols);
    onCreateConfetti(createConfetti);
  }, [onShake, onFlashReels, onHighlightSymbols, onCreateConfetti, shakeScreen, flashReels, highlightWinSymbols, createConfetti]);

  return <div ref={cabinetRef} className="cabinet" id="cabinet" />;
}
