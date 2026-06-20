'use client';

interface ControlsProps {
  spinning: boolean;
  reelStopped: boolean[];
  onStopReel: (index: number) => void;
  onBet: (amount: 1 | 2 | 3) => void;
  medals: number;
  selectedBet: number;
  bonusType: string | null;
}

export function Controls({
  spinning,
  reelStopped,
  onStopReel,
  onBet,
  medals,
  selectedBet,
  bonusType,
}: ControlsProps) {
  return (
    <>
      <div className="bet-row">
        {[1, 2, 3].map(amount => (
          <button
            key={amount}
            className={`bet-btn ${selectedBet === amount ? 'selected' : ''}`}
            onClick={() => onBet(amount as 1 | 2 | 3)}
            disabled={spinning || (medals < amount && !bonusType)}
          >
            {amount}枚BET
          </button>
        ))}
      </div>
      <div className="controls">
        {[0, 1, 2].map(i => (
          <button
            key={i}
            className="stop"
            onClick={() => onStopReel(i)}
            disabled={!spinning || reelStopped[i]}
          >
            STOP {i + 1}
          </button>
        ))}
        <button className="lever" disabled>
          🎰 LEVER
        </button>
      </div>
    </>
  );
}
