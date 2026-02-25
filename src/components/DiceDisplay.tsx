import { useEffect, useState } from 'react';
import { Die, DieValue } from '../gameLogic';
import { cn } from '../utils/cn';

interface DiceFaceProps {
  value: DieValue;
  displayValue: DieValue;
  selected: boolean;
  clickable: boolean;
  onClick: () => void;
  rolling: boolean;
  highlight?: boolean;
}

const DOT_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 22], [72, 22], [28, 50], [72, 50], [28, 78], [72, 78]],
};

function DieFace({ displayValue, selected, clickable, onClick, rolling, highlight }: DiceFaceProps) {
  const dots = DOT_POSITIONS[displayValue] || [];

  return (
    <div
      onClick={clickable ? onClick : undefined}
      className={cn(
        'relative rounded-2xl border-4 transition-all duration-150 select-none flex-shrink-0',
        'w-16 h-16 md:w-20 md:h-20',
        clickable && 'cursor-pointer hover:scale-110 active:scale-95',
        selected
          ? 'border-yellow-400 bg-gradient-to-br from-yellow-50 to-amber-100 scale-110'
          : highlight && !rolling
          ? 'border-blue-400 bg-gradient-to-br from-blue-50 to-indigo-100'
          : 'border-amber-800 bg-gradient-to-br from-white to-gray-100',
        rolling && 'dice-rolling',
      )}
      style={{
        boxShadow: selected
          ? '0 0 16px 6px rgba(250,204,21,0.6), inset 0 1px 3px rgba(255,255,255,0.8)'
          : highlight && !rolling
          ? '0 0 12px 4px rgba(96,165,250,0.5), inset 0 1px 3px rgba(255,255,255,0.8)'
          : '4px 4px 0px rgba(100,60,10,0.4), inset 0 1px 3px rgba(255,255,255,0.9)',
      }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full p-2">
        {dots.map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={11}
            fill={selected ? '#92400e' : '#1e293b'}
            className="transition-all duration-150"
          />
        ))}
      </svg>
      {selected && !rolling && (
        <div className="absolute -top-2.5 -right-2.5 bg-yellow-400 border-2 border-yellow-600 rounded-full w-6 h-6 flex items-center justify-center shadow-md">
          <span className="text-xs font-black text-amber-900">↺</span>
        </div>
      )}
    </div>
  );
}

interface DiceDisplayProps {
  dice: Die[];
  rolling: boolean;
  canSelect: boolean;
  highlightIds?: number[];
  hasThrown: boolean; // Whether dice have been thrown at least once this turn
  onToggleSelect: (id: number) => void;
}

export function DiceDisplay({ dice, rolling, canSelect, highlightIds = [], hasThrown, onToggleSelect }: DiceDisplayProps) {
  const [flickerValues, setFlickerValues] = useState<DieValue[]>(dice.map((d) => d.value));

  useEffect(() => {
    if (!rolling) {
      setFlickerValues(dice.map((d) => d.value));
      return;
    }
    // Flicker random values during animation
    const interval = setInterval(() => {
      setFlickerValues(dice.map((d) => {
        if (d.selected || !d.held) {
          return (Math.floor(Math.random() * 6) + 1) as DieValue;
        }
        return d.value;
      }));
    }, 80);
    return () => clearInterval(interval);
  }, [rolling, dice]);

  // Before first throw, show empty dice
  if (!hasThrown && !rolling) {
    return (
      <div className="flex gap-3 md:gap-4 justify-center items-center flex-wrap py-2">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className={cn(
              'relative rounded-2xl border-4 transition-all duration-150 select-none flex-shrink-0',
              'w-16 h-16 md:w-20 md:h-20',
              'border-amber-800/50 bg-gradient-to-br from-gray-100 to-gray-200'
            )}
            style={{
              boxShadow: '4px 4px 0px rgba(100,60,10,0.2), inset 0 1px 3px rgba(255,255,255,0.5)',
            }}
          >
            <div className="w-full h-full flex items-center justify-center text-amber-600/40 text-2xl font-black">
              ?
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-3 md:gap-4 justify-center items-center flex-wrap py-2">
      {dice.map((die, idx) => (
        <DieFace
          key={die.id}
          value={die.value}
          displayValue={rolling ? flickerValues[idx] ?? die.value : die.value}
          selected={die.selected}
          clickable={canSelect && !rolling}
          onClick={() => onToggleSelect(die.id)}
          rolling={rolling}
          highlight={highlightIds.includes(die.id)}
        />
      ))}
    </div>
  );
}
