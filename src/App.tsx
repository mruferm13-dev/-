import { useState, useEffect, useRef } from 'react';
import {
  Player,
  Die,
  DieValue,
  ComboKey,
  SchoolKey,
  GamePhase,
  createPlayer,
  createInitialDice,
  createInitialScores,
  rollDice,
  checkSchool,
  isGameOver,
  calcFinalTotal,
  COMBO_LIST,
} from './gameLogic';
import { DiceDisplay } from './components/DiceDisplay';
import { ScoreTable } from './components/ScoreTable';
import { ActionPanel } from './components/ActionPanel';
import { RulesModal } from './components/RulesModal';
import { cn } from './utils/cn';

const MAX_ROLLS = 3;

export function App() {
  const [players, setPlayers] = useState<Player[]>([
    createPlayer('Игрок 1'),
    createPlayer('Игрок 2'),
  ]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [dice, setDice] = useState<Die[]>(createInitialDice());
  const [rollsLeft, setRollsLeft] = useState(2); // rerolls left (max 2)
  const [throwCount, setThrowCount] = useState(0); // how many times thrown
  const [phase, setPhase] = useState<GamePhase>('setup');
  const [rolling, setRolling] = useState(false);
  const [highlightDice, setHighlightDice] = useState<number[]>([]);
  const [actionLog, setActionLog] = useState<string[]>([]);
  const [showGameOver, setShowGameOver] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const rollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentPlayer = players[currentPlayerIndex];
  const hasThrown = throwCount >= 1;
  const allRollsUsed = throwCount >= MAX_ROLLS || rollsLeft <= 0;
  const isFirstThrow = throwCount === 1 && rollsLeft === 2; // exactly after first throw, no rerolls used

  function addLog(msg: string) {
    setActionLog((prev) => [msg, ...prev].slice(0, 20));
  }

  function addPlayer() {
    const name = newPlayerName.trim();
    if (!name) return;
    setPlayers((prev) => [...prev, createPlayer(name)]);
    setNewPlayerName('');
  }

  function removePlayer(id: string) {
    setPlayers((prev) => {
      const next = prev.filter((p) => p.id !== id);
      return next;
    });
  }

  function startGame() {
    if (players.length === 0) return;
    setCurrentPlayerIndex(0);
    setDice(createInitialDice());
    setRollsLeft(2);
    setThrowCount(0);
    setPhase('rolling');
    setRolling(false);
    setHighlightDice([]);
    setActionLog([]);
    setShowGameOver(false);
  }

  function resetGame() {
    // Reset all players' scores
    setPlayers((prev) => prev.map((p) => ({
      ...p,
      scores: createInitialScores(),
    })));
    setCurrentPlayerIndex(0);
    setDice(createInitialDice());
    setRollsLeft(2);
    setThrowCount(0);
    setPhase('rolling');
    setRolling(false);
    setHighlightDice([]);
    setActionLog([]);
    setShowGameOver(false);
  }

  function handleRoll() {
    if (rolling) return;
    if (throwCount === 0) {
      // First throw — roll all
      setRolling(true);
      const newDice = createInitialDice().map((d, i) => ({
        ...d,
        id: i,
        selected: false,
        value: (Math.floor(Math.random() * 6) + 1) as DieValue,
      }));
      rollTimeoutRef.current = setTimeout(() => {
        setDice(newDice);
        setRolling(false);
        setThrowCount(1);
        setRollsLeft(2);
        setPhase('choosing');
      }, 1500);
    } else {
      // Reroll selected dice
      const selectedCount = dice.filter((d) => d.selected).length;
      if (selectedCount === 0) {
        setDice((prev) => prev.map((d) => ({ ...d, selected: true })));
        return;
      }
      setRolling(true);
      const newDice = rollDice(dice);
      const newRollsLeft = rollsLeft - 1;
      const newThrowCount = throwCount + 1;
      rollTimeoutRef.current = setTimeout(() => {
        setDice(newDice);
        setRolling(false);
        setRollsLeft(newRollsLeft);
        setThrowCount(newThrowCount);
      }, 1200);
    }
  }

  // Skip animation on click
  function skipAnimation() {
    if (!rolling) return;
    if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);
    setRolling(false);
  }

  function toggleDie(id: number) {
    if (!hasThrown || rolling || allRollsUsed) return;
    setDice((prev) => prev.map((d) => d.id === id ? { ...d, selected: !d.selected } : d));
  }

  function applySchool(classNum: SchoolKey) {
    const result = checkSchool(classNum, dice);
    if (!result.valid) return;
    let updatedPlayers: Player[] = [];
    setPlayers((prev) => {
      updatedPlayers = prev.map((p, i) => {
        if (i !== currentPlayerIndex) return p;
        return {
          ...p,
          scores: {
            ...p.scores,
            school: { ...p.scores.school, [classNum]: result.bonus },
          },
        };
      });
      return updatedPlayers;
    });
    addLog(`${currentPlayer.name} закрыл класс ${classNum} (+${result.bonus} бонуса)`);
    setTimeout(() => nextTurn(updatedPlayers), 0);
  }

  function applySchoolWithBonus(classNum: SchoolKey, bonusCost: number) {
    // Find where to subtract bonuses from
    let updatedPlayers: Player[] = [];
    setPlayers((prev) => {
      let remainingCost = bonusCost;
      const player = prev[currentPlayerIndex];
      const newSchool = { ...player.scores.school };
      
      // Subtract bonus cost from existing school bonuses (starting from highest classes)
      for (let k = 6; k >= 1 && remainingCost > 0; k--) {
        const key = k as SchoolKey;
        const currentBonus = newSchool[key];
        if (currentBonus !== null && currentBonus > 0) {
          const subtract = Math.min(currentBonus, remainingCost);
          newSchool[key] = currentBonus - subtract;
          remainingCost -= subtract;
        }
      }
      
      // Close the target class with 0 bonus (just closed)
      newSchool[classNum] = 0;
      
      updatedPlayers = prev.map((p, i) => {
        if (i !== currentPlayerIndex) return p;
        return {
          ...p,
          scores: {
            ...p.scores,
            school: newSchool,
          },
        };
      });
      return updatedPlayers;
    });
    addLog(`${currentPlayer.name} закрыл класс ${classNum} за ${bonusCost} бонусных очков`);
    setTimeout(() => nextTurn(updatedPlayers), 0);
  }

  function applyCombo(key: ComboKey, score: number) {
    let updatedPlayers: Player[] = [];
    setPlayers((prev) => {
      updatedPlayers = prev.map((p, i) => {
        if (i !== currentPlayerIndex) return p;
        return {
          ...p,
          scores: {
            ...p.scores,
            combos: { ...p.scores.combos, [key]: score },
          },
        };
      });
      return updatedPlayers;
    });
    const info = COMBO_LIST.find((c) => c.key === key);
    addLog(`${currentPlayer.name} записал "${info?.label}" — ${score} очков${score > 0 && isFirstThrow ? ' ⚡ (x2!)' : ''}`);
    setTimeout(() => nextTurn(updatedPlayers), 0);
  }

  function applyCrossOut(target: ComboKey | `school_${SchoolKey}`) {
    let updatedPlayers: Player[] = [];
    setPlayers((prev) => {
      updatedPlayers = prev.map((p, i) => {
        if (i !== currentPlayerIndex) return p;
        if (target.startsWith('school_')) {
          const k = Number(target.replace('school_', '')) as SchoolKey;
          return {
            ...p,
            scores: {
              ...p.scores,
              school: { ...p.scores.school, [k]: 0 },
            },
          };
        } else {
          const k = target as ComboKey;
          return {
            ...p,
            scores: {
              ...p.scores,
              combos: { ...p.scores.combos, [k]: 0 },
            },
          };
        }
      });
      return updatedPlayers;
    });
    const label = target.startsWith('school_')
      ? `Школа ${target.replace('school_', '')}`
      : COMBO_LIST.find((c) => c.key === target)?.label ?? target;
    addLog(`${currentPlayer.name} вычеркнул "${label}"`);
    setTimeout(() => nextTurn(updatedPlayers), 0);
  }

  function nextTurn(updatedPlayers?: Player[]) {
    const playersToCheck = updatedPlayers ?? players;
    if (isGameOver(playersToCheck)) {
      setShowGameOver(true);
      setPhase('gameover');
      return;
    }

    const nextIndex = (currentPlayerIndex + 1) % players.length;
    setCurrentPlayerIndex(nextIndex);
    // Keep current dice values but reset state for the next player
    setDice((prev) => prev.map(d => ({ ...d, held: false, selected: false })));
    setRollsLeft(2);
    setThrowCount(0);
    setPhase('rolling');
    setRolling(false);
    setHighlightDice([]);
  }

  // Cleanup
  useEffect(() => {
    return () => {
      if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);
    };
  }, []);

  const getRollButtonLabel = () => {
    if (throwCount === 0) return '🎲 Бросить кубики';
    const sel = dice.filter((d) => d.selected).length;
    if (sel === 0) return '🎲 Перебросить (выберите кубики)';
    return `🎲 Перебросить (${sel} кубик${sel === 1 ? '' : sel < 5 ? 'а' : 'ов'})`;
  };

  const winner = showGameOver
    ? [...players].sort((a, b) => calcFinalTotal(b.scores) - calcFinalTotal(a.scores))[0]
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-950 via-amber-900 to-stone-900 text-white">
      {/* Header */}
      <header className="bg-black/30 backdrop-blur-sm border-b border-amber-700/50 px-4 py-3 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl md:text-3xl font-black tracking-wide text-amber-300">
            🎲 Покер на костях
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowRules(true)}
              className="bg-amber-500 hover:bg-amber-400 text-amber-950 font-black px-4 py-1.5 rounded-lg text-sm shadow-lg transition-all hover:scale-105 active:scale-95"
            >
              Комбинации & Правила
            </button>
            {phase !== 'setup' && phase !== 'gameover' && (
              <div className="flex gap-2">
                <button
                  onClick={resetGame}
                  className="text-sm text-red-400 hover:text-red-200 border border-red-600 px-3 py-1.5 rounded-lg transition-colors hover:bg-red-900/30"
                >
                  🔄 Заново
                </button>
                <button
                  onClick={() => setPhase('setup')}
                  className="text-sm text-amber-400 hover:text-amber-200 border border-amber-600 px-3 py-1.5 rounded-lg transition-colors"
                >
                  ← В меню
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <RulesModal isOpen={showRules} onClose={() => setShowRules(false)} />

      {/* Game Over Screen */}
      {showGameOver && winner && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-br from-amber-800 to-amber-900 rounded-3xl p-8 max-w-lg w-full text-center shadow-2xl border-2 border-amber-400">
            <div className="text-6xl mb-4">🏆</div>
            <h2 className="text-3xl font-black text-amber-300 mb-2">Игра окончена!</h2>
            <p className="text-xl text-white mb-6">
              Победитель: <span className="font-bold text-yellow-300">{winner.name}</span>
              <br />
              <span className="text-2xl font-black">{calcFinalTotal(winner.scores)} очков</span>
            </p>

            <div className="bg-black/30 rounded-2xl p-4 mb-6 text-left space-y-2">
              {[...players]
                .sort((a, b) => calcFinalTotal(b.scores) - calcFinalTotal(a.scores))
                .map((p, i) => (
                  <div key={p.id} className="flex justify-between items-center">
                    <span className={cn('font-semibold', i === 0 && 'text-yellow-300')}>
                      {i + 1}. {p.name}
                    </span>
                    <span className={cn('font-bold text-lg', i === 0 && 'text-yellow-300')}>
                      {calcFinalTotal(p.scores)}
                    </span>
                  </div>
                ))}
            </div>

            <button
              onClick={() => { setShowGameOver(false); setPhase('setup'); }}
              className="px-8 py-3 bg-amber-400 text-amber-900 rounded-2xl font-black text-lg hover:bg-amber-300 transition-all hover:scale-105"
            >
              Новая игра
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto p-4 space-y-4">
        {/* Setup Screen */}
        {phase === 'setup' && (
          <div className="max-w-xl mx-auto space-y-6 pt-8">
            <div className="bg-black/30 rounded-3xl p-6 border border-amber-700/50">
              <h2 className="text-xl font-bold text-amber-300 mb-4">👥 Игроки</h2>

              <div className="space-y-2 mb-4">
                {players.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 bg-white/10 rounded-xl px-4 py-2">
                    <span className="flex-1 font-semibold text-amber-100">🎲 {p.name}</span>
                    <button
                      onClick={() => removePlayer(p.id)}
                      className="text-red-400 hover:text-red-300 text-sm hover:bg-red-900/30 px-2 py-1 rounded-lg transition-all"
                    >
                      Удалить
                    </button>
                  </div>
                ))}
                {players.length === 0 && (
                  <p className="text-amber-500/70 text-sm italic">Добавьте хотя бы одного игрока</p>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                  placeholder="Имя игрока..."
                  className="flex-1 bg-white/10 border border-amber-600/50 rounded-xl px-4 py-2 text-white placeholder-amber-500/60 focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={addPlayer}
                  className="px-4 py-2 bg-amber-500 text-amber-900 font-bold rounded-xl hover:bg-amber-400 transition-all"
                >
                  + Добавить
                </button>
              </div>
            </div>

            {/* Rules quick reference */}
            <div className="bg-black/20 rounded-2xl p-5 border border-amber-800/50 text-sm text-amber-200/80 space-y-2">
              <h3 className="font-bold text-amber-300 mb-2">📋 Комбинации</h3>
              <div className="grid grid-cols-2 gap-1">
                {[
                  ['Пара', 'Две одинаковых'],
                  ['Две пары', 'Две пары'],
                  ['Треугольник', 'Три одинаковых'],
                  ['Квадрат', 'Четыре одинаковых'],
                  ['Стрит М', '1-2-3-4-5'],
                  ['Стрит Б', '2-3-4-5-6'],
                  ['Фулл', '3+2 одинаковых'],
                  ['Покер', 'Пять одинаковых'],
                  ['Шанс', 'Сумма всех кубиков'],
                ].map(([n, d]) => (
                  <div key={n}>
                    <span className="font-medium text-amber-300">{n}:</span> {d}
                  </div>
                ))}
              </div>
              <div className="mt-2 text-amber-400/70 text-xs">
                ⚡ Комбинация с первого броска — очки удваиваются!<br/>
                🏫 Школа: нужно минимум 3 одинаковых. За лишние — бонус.<br/>
                💀 Незакрытые классы школы — штраф 100 очков каждый.
              </div>
            </div>

            <button
              onClick={startGame}
              disabled={players.length === 0}
              className="w-full py-4 bg-gradient-to-r from-amber-500 to-amber-400 text-amber-900 font-black text-xl rounded-2xl hover:from-amber-400 hover:to-amber-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:scale-105 shadow-lg shadow-amber-900/50"
            >
              🎲 Начать игру!
            </button>
          </div>
        )}

        {/* Game Screen */}
        {(phase === 'rolling' || phase === 'choosing') && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            {/* Left: Game Area */}
            <div className="xl:col-span-2 space-y-4">
              {/* Current player banner */}
              <div className="bg-gradient-to-r from-amber-700/80 to-amber-600/80 rounded-2xl p-4 border border-amber-500/50">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="text-amber-300 text-sm font-medium">Ход игрока</p>
                    <h2 className="text-2xl md:text-3xl font-black text-white">{currentPlayer?.name}</h2>
                  </div>
                  <div className="text-right">
                    <div className="text-amber-300 text-sm">Бросков осталось</div>
                    <div className="flex gap-1 justify-end mt-1">
                      {Array.from({ length: 2 }).map((_, i) => (
                        <div
                          key={i}
                          className={cn(
                            'w-4 h-4 rounded-full border-2',
                            i < rollsLeft && throwCount > 0
                              ? 'bg-emerald-400 border-emerald-300'
                              : 'bg-gray-600 border-gray-500'
                          )}
                        />
                      ))}
                    </div>
                    <div className="text-xs text-amber-300/70 mt-1">
                      Бросок {Math.min(throwCount + 1, 3)} из {MAX_ROLLS}
                    </div>
                  </div>
                </div>
              </div>

              {/* Players quick bar */}
              <div className="flex gap-2 flex-wrap">
                {players.map((p, i) => (
                  <div
                    key={p.id}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-sm font-semibold border transition-all',
                      i === currentPlayerIndex
                        ? 'bg-amber-500 text-amber-900 border-amber-400'
                        : 'bg-white/10 text-amber-200/70 border-amber-800/50'
                    )}
                  >
                    {i === currentPlayerIndex ? '🎲 ' : ''}{p.name}
                    <span className="ml-1 text-xs opacity-70">({calcFinalTotal(p.scores)})</span>
                  </div>
                ))}
              </div>

              {/* Dice area */}
              <div
                className="bg-gradient-to-br from-green-900 to-green-800 rounded-3xl p-6 border-4 border-green-700 shadow-inner relative overflow-hidden"
                onClick={rolling ? skipAnimation : undefined}
                style={{ cursor: rolling ? 'pointer' : 'default' }}
              >
                {/* Table felt texture */}
                <div className="absolute inset-0 opacity-10"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 0, transparent 50%)',
                    backgroundSize: '8px 8px',
                  }}
                />

                <div className="relative">
                  {rolling && (
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                      <span className="text-white/50 text-sm bg-black/30 px-3 py-1 rounded-full">
                        Нажмите для пропуска анимации
                      </span>
                    </div>
                  )}

                  <DiceDisplay
                    dice={dice}
                    rolling={rolling}
                    canSelect={hasThrown && !allRollsUsed && !rolling}
                    highlightIds={highlightDice}
                    hasThrown={hasThrown}
                    onToggleSelect={toggleDie}
                  />
                </div>

                {hasThrown && !rolling && !allRollsUsed && (
                  <p className="text-green-300/70 text-xs text-center mt-3">
                    Нажмите на кубики для выбора переброса ↺
                  </p>
                )}
              </div>

              {/* Roll button row */}
              <div className="flex gap-3 items-center flex-wrap">
                {!allRollsUsed ? (
                  <button
                    onClick={handleRoll}
                    disabled={rolling}
                    className={cn(
                      'px-6 py-3 rounded-2xl font-black text-lg transition-all shadow-lg',
                      rolling
                        ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                        : 'bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-400 hover:to-red-500 hover:scale-105 shadow-red-900/50'
                    )}
                  >
                    {getRollButtonLabel()}
                  </button>
                ) : (
                  <div className="px-4 py-3 rounded-2xl bg-gray-700/50 text-gray-400 font-semibold text-sm">
                    Все броски использованы — выберите действие
                  </div>
                )}
              </div>

              {/* Action panel */}
              {hasThrown && !rolling && (
                <div className="bg-white rounded-2xl p-4 shadow-lg border border-amber-200">
                  <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">
                    Доступные действия
                  </h3>
                  <ActionPanel
                    player={currentPlayer}
                    dice={dice}
                    isFirstThrow={isFirstThrow}
                    rollsLeft={rollsLeft}
                    throwCount={throwCount}
                    onSchool={applySchool}
                    onSchoolWithBonus={applySchoolWithBonus}
                    onCombo={applyCombo}
                    onCrossOut={applyCrossOut}
                    onHighlightDice={setHighlightDice}
                  />
                </div>
              )}

              {/* Action log */}
              {actionLog.length > 0 && (
                <div className="bg-black/30 rounded-2xl p-4 border border-amber-800/30">
                  <h3 className="text-xs font-bold text-amber-500 uppercase tracking-wide mb-2">📜 История ходов</h3>
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {actionLog.map((log, i) => (
                      <div key={i} className={cn(
                        'text-xs py-1 border-b border-amber-900/30',
                        i === 0 ? 'text-amber-200' : 'text-amber-500/60'
                      )}>
                        {log}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Score Table */}
            <div className="xl:col-span-1">
              <div className="bg-white rounded-2xl overflow-hidden shadow-xl">
                <div className="bg-gradient-to-r from-amber-800 to-amber-700 px-4 py-3">
                  <h2 className="text-lg font-black text-amber-200">📊 Турнирная таблица</h2>
                </div>
                <ScoreTable
                  players={players}
                  currentPlayerIndex={currentPlayerIndex}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
