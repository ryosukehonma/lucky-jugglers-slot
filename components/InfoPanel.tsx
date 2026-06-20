'use client';

interface InfoPanelProps {
  medals: number;
  diff: number;
  games: number;
  setting: number;
  onSettingChange: (setting: number) => void;
}

export function InfoPanel({ medals, diff, games, setting, onSettingChange }: InfoPanelProps) {
  return (
    <div className="info-panel">
      <div className="info-box">
        <span className="label">メダル</span>
        <span>{medals}</span>
      </div>
      <div className="info-box">
        <span className="label">差枚</span>
        <span>{diff >= 0 ? '+' : ''}{diff}</span>
      </div>
      <div className="info-box">
        <span className="label">ゲーム数</span>
        <span>{games}</span>
      </div>
      <div className="info-box" style={{ gridColumn: 'span 1' }}>
        <label className="label" htmlFor="setting">
          設定
        </label>
        <select 
          id="setting"
          value={setting} 
          onChange={(e) => onSettingChange(Number(e.target.value))}
        >
          {[1, 2, 3, 4, 5, 6].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
