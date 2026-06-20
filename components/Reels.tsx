'use client';

import { Reel } from './Reel';
import { Symbol } from '@/lib/useSlotGame';

interface ReelsProps {
  reels: Symbol[][];
  spinning: boolean;
  reelStopped: boolean[];
  isWinResult: boolean;
  flashReels: boolean;
}

export function Reels({ reels, spinning, reelStopped, isWinResult, flashReels }: ReelsProps) {
  return (
    <div className="reels">
      <div className="payline-marks">
        <span className="pl-mark active"></span>
        <span className="pl-mark"></span>
        <span className="pl-mark"></span>
      </div>
      {reels.map((reel, index) => (
        <Reel
          key={index}
          symbols={reel}
          isSpinning={spinning && !reelStopped[index]}
          isStopped={reelStopped[index]}
          onWin={isWinResult}
        />
      ))}
    </div>
  );
}
