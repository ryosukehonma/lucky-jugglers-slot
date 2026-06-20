'use client';

import { Symbol } from '@/lib/useSlotGame';

interface ReelProps {
  symbols: Symbol[];
  isSpinning: boolean;
  isStopped: boolean;
  onWin: boolean;
}

export function Reel({ symbols, isSpinning, isStopped, onWin }: ReelProps) {
  return (
    <div className={`reel-window ${isSpinning ? 'spinning' : ''}`}>
      <div className="reel">
        {symbols.map((symbol, index) => (
          <div
            key={index}
            className={`symbol ${index === 1 ? 'center-line' : ''} ${onWin && index === 1 ? 'win' : ''}`}
          >
            {symbol.ch}
          </div>
        ))}
      </div>
    </div>
  );
}
