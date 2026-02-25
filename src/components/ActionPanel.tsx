import { useState } from 'react';
import {
  Player,
  Die,
  ComboKey,
  SchoolKey,
  COMBO_LIST,
  checkCombo,
  checkSchool,
  checkSchoolWithBonus,
  calcSchoolTotal,
} from '../gameLogic';
import { cn } from '../utils/cn';

interface ActionPanelProps {
  player: Player;
  dice: Die[];
  isFirstThrow: boolean; // true if no rerolls used yet (throwCount === 1)
  rollsLeft: number;
  throwCount: number;
  onSchool: (classNum: SchoolKey) => void;
  onSchoolWithBonus: (classNum: SchoolKey, bonusCost: number) => void;
  onCombo: (key: ComboKey, score: number) => void;
  onCrossOut: (key: ComboKey | `school_${SchoolKey}`) => void;
  onHighlightDice: (ids: number[]) => void;
}

export function ActionPanel({
  player,
  dice,
  isFirstThrow,
  rollsLeft,
  throwCount,
  onSchool,
  onSchoolWithBonus,
  onCombo,
  onCrossOut,
  onHighlightDice,
}: ActionPanelProps) {
  const [crossOutTarget, setCrossOutTarget] = useState<ComboKey | `school_${SchoolKey}` | null>(null);
  const [showCrossOutList, setShowCrossOutList] = useState(false);

  const allRollsUsed = rollsLeft === 0 && throwCount >= 1;
  const hasThrown = throwCount >= 1;
  
  // Calculate available bonus (sum of school bonuses)
  const availableBonus = calcSchoolTotal(player.scores);

  // School availability - regular (3+ dice)
  const schoolActions = ([1, 2, 3, 4, 5, 6] as SchoolKey[]).map((k) => {
    const already = player.scores.school[k] !== null;
    const result = checkSchool(k, dice);
    return { k, already, result };
  });

  const availableSchool = schoolActions.filter((s) => !s.already && s.result.valid);
  
  // School with bonus - classes that can be closed using bonus points
  const schoolWithBonusActions = ([1, 2, 3, 4, 5, 6] as SchoolKey[]).map((k) => {
    const already = player.scores.school[k] !== null;
    const result = checkSchoolWithBonus(k, dice, availableBonus);
    return { k, already, result };
  });
  
  const availableSchoolWithBonus = schoolWithBonusActions.filter(
    (s) => !s.already && s.result.valid
  );
  // Only available school actions are shown

  // Combo availability
  const comboActions = COMBO_LIST.map((info) => {
    const already = player.scores.combos[info.key] !== null;
    const result = checkCombo(info.key, dice);
    const multiplied = isFirstThrow && result.valid;
    const displayScore = multiplied ? result.score * 2 : result.score;
    return { info, already, result, multiplied, displayScore };
  });

  const availableCombos = comboActions.filter((c) => !c.already && c.result.valid);

  // Cross-out candidates (all unfilled)
  const crossOutCombos = COMBO_LIST
    .filter((c) => player.scores.combos[c.key] === null)
    .map((c) => ({ id: c.key as ComboKey, label: c.label }));

  const crossOutOptions = [...crossOutCombos];

  const hasAvailableActions = availableSchool.length > 0 || availableCombos.length > 0;

  if (!hasThrown) {
    return (
      <div className="text-center text-gray-400 py-4 text-sm">
        Бросьте кубики, чтобы увидеть доступные действия
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* School section */}
      {availableSchool.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-amber-700 uppercase tracking-wide mb-2">🏫 Школа</h3>
          <div className="flex flex-wrap gap-2">
            {availableSchool.map(({ k, result }) => (
              <button
                key={k}
                onClick={() => onSchool(k)}
                onMouseEnter={() => {
                  const ids = dice
                    .filter((d) => d.value === k)
                    .map((d) => d.id);
                  onHighlightDice(ids.slice(0, result.diceCount));
                }}
                onMouseLeave={() => onHighlightDice([])}
                className={cn(
                  'px-4 py-2 rounded-xl font-bold text-sm transition-all',
                  'bg-amber-100 border-2 border-amber-400 text-amber-800',
                  'hover:bg-amber-200 hover:scale-105 shadow-sm hover:shadow-md'
                )}
              >
                Класс {k}
                <span className="ml-2 text-xs bg-amber-400 text-amber-900 rounded-full px-2 py-0.5">
                  {result.bonus > 0 ? `+${result.bonus}` : '✓'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* School with bonus section */}
      {availableSchoolWithBonus.length > 0 && availableBonus > 0 && (
        <div>
          <h3 className="text-sm font-bold text-purple-700 uppercase tracking-wide mb-2">
            💰 Закрыть за бонус <span className="text-xs font-normal text-purple-500">(доступно: {availableBonus} очков)</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {availableSchoolWithBonus.map(({ k, result }) => (
              <button
                key={k}
                onClick={() => onSchoolWithBonus(k, result.bonusCost)}
                onMouseEnter={() => {
                  const ids = dice
                    .filter((d) => d.value === k)
                    .map((d) => d.id);
                  onHighlightDice(ids);
                }}
                onMouseLeave={() => onHighlightDice([])}
                className={cn(
                  'px-4 py-2 rounded-xl font-bold text-sm transition-all',
                  'bg-purple-100 border-2 border-purple-400 text-purple-800',
                  'hover:bg-purple-200 hover:scale-105 shadow-sm hover:shadow-md'
                )}
              >
                Класс {k}
                <span className="ml-2 text-xs bg-purple-400 text-purple-900 rounded-full px-2 py-0.5">
                  {result.diceCount}🎲 + {result.neededDice}💰 = 3
                </span>
                <span className="ml-1 text-xs bg-red-200 text-red-800 rounded-full px-2 py-0.5">
                  -{result.bonusCost}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Combos section */}
      {availableCombos.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-indigo-700 uppercase tracking-wide mb-2">🎯 Комбинации</h3>
          <div className="flex flex-wrap gap-2">
            {availableCombos.map(({ info, result, multiplied, displayScore }) => (
              <button
                key={info.key}
                onClick={() => onCombo(info.key, displayScore)}
                onMouseEnter={() => onHighlightDice(result.diceUsed ?? [])}
                onMouseLeave={() => onHighlightDice([])}
                className={cn(
                  'px-4 py-2 rounded-xl font-bold text-sm transition-all',
                  multiplied
                    ? 'bg-emerald-100 border-2 border-emerald-500 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-indigo-100 border-2 border-indigo-400 text-indigo-800 hover:bg-indigo-200',
                  'hover:scale-105 shadow-sm hover:shadow-md'
                )}
              >
                {info.label}
                <span className={cn(
                  'ml-2 text-xs rounded-full px-2 py-0.5',
                  multiplied
                    ? 'bg-emerald-400 text-emerald-900'
                    : 'bg-indigo-400 text-white'
                )}>
                  {multiplied ? `${result.score}×2=${displayScore} ⚡` : displayScore}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* No available actions */}
      {!hasAvailableActions && hasThrown && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm text-center">
          Нет доступных комбинаций для текущих кубиков
        </div>
      )}

      {/* Cross-out section — only when all rolls used */}
      {allRollsUsed && (
        <div className="border-t border-gray-200 pt-4">
          {!hasAvailableActions && (
            <div className="text-red-600 font-semibold text-sm mb-2">
              ⚠️ Нет комбинаций — необходимо вычеркнуть одну!
            </div>
          )}
          {hasAvailableActions && (
            <div className="text-gray-500 text-sm mb-2">
              Или вычеркните комбинацию (если не хотите записывать):
            </div>
          )}

          {!showCrossOutList ? (
            <button
              onClick={() => setShowCrossOutList(true)}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-gray-100 border-2 border-gray-300 text-gray-700 hover:bg-red-50 hover:border-red-400 hover:text-red-700 transition-all"
            >
              ✗ Вычеркнуть комбинацию...
            </button>
          ) : (
            <div className="bg-gray-50 rounded-xl border border-gray-200 p-3 space-y-2">
              <div className="text-sm font-semibold text-gray-700 mb-2">Выберите что вычеркнуть:</div>
              <div className="flex flex-wrap gap-2">
                {crossOutOptions.map((opt) => (
                  <button
                    key={String(opt.id)}
                    onClick={() => setCrossOutTarget(opt.id)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm border-2 transition-all',
                      crossOutTarget === opt.id
                        ? 'bg-red-100 border-red-500 text-red-800 font-bold'
                        : 'bg-white border-gray-300 text-gray-700 hover:border-red-400'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => {
                    if (crossOutTarget) {
                      onCrossOut(crossOutTarget);
                      setShowCrossOutList(false);
                      setCrossOutTarget(null);
                    }
                  }}
                  disabled={!crossOutTarget}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-bold hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  Вычеркнуть ✗
                </button>
                <button
                  onClick={() => { setShowCrossOutList(false); setCrossOutTarget(null); }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-300 transition-all"
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
