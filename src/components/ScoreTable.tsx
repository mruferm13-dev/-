import { Player, COMBO_LIST, SchoolKey, ComboKey, calcSchoolTotal, calcComboTotal, calcPenalty, calcFinalTotal } from '../gameLogic';
import { cn } from '../utils/cn';

interface ScoreTableProps {
  players: Player[];
  currentPlayerIndex: number;
}

export function ScoreTable({ players, currentPlayerIndex }: ScoreTableProps) {
  if (players.length === 0) return null;

  return (
    <div className="overflow-x-auto rounded-2xl border border-amber-200 shadow-lg">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gradient-to-r from-amber-800 to-amber-700 text-white">
            <th className="px-3 py-2 text-left font-semibold min-w-[130px]">Комбинация</th>
            {players.map((p, i) => (
              <th
                key={p.id}
                className={cn(
                  'px-3 py-2 text-center font-semibold min-w-[80px]',
                  i === currentPlayerIndex && 'bg-amber-600 underline'
                )}
              >
                {p.name}
                {i === currentPlayerIndex && ' 🎲'}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* School header */}
          <tr className="bg-amber-100">
            <td colSpan={players.length + 1} className="px-3 py-1 font-bold text-amber-800 text-xs uppercase tracking-wide">
              🏫 Школа
            </td>
          </tr>
          {/* School total row */}
          <tr className="bg-amber-50 border-b border-amber-200">
            <td className="px-3 py-2 font-semibold text-amber-900">Итого школа</td>
            {players.map((p) => (
              <td key={p.id} className="px-3 py-2 text-center font-bold text-amber-800">
                {calcSchoolTotal(p.scores)}
              </td>
            ))}
          </tr>
          {/* Classes 1-6 */}
          {([1, 2, 3, 4, 5, 6] as SchoolKey[]).map((k) => (
            <tr key={k} className="border-b border-amber-100 hover:bg-amber-50/50 transition-colors">
              <td className="px-3 py-2 text-amber-800 pl-6">
                {k} ({['Единицы', 'Двойки', 'Тройки', 'Четвёрки', 'Пятёрки', 'Шестёрки'][k - 1]})
              </td>
              {players.map((p) => {
                const v = p.scores.school[k];
                return (
                  <td
                    key={p.id}
                    className={cn(
                      'px-3 py-2 text-center',
                      v === null ? 'text-gray-300' : v === 0 ? 'text-green-600 font-medium' : 'text-green-700 font-bold'
                    )}
                  >
                    {v === null ? '—' : v === 0 ? '✓' : `+${v}`}
                  </td>
                );
              })}
            </tr>
          ))}

          {/* Penalty row */}
          <tr className="border-b border-amber-200 bg-red-50">
            <td className="px-3 py-2 text-red-700 font-medium pl-6">Штраф (пустые)</td>
            {players.map((p) => {
              const pen = calcPenalty(p.scores);
              return (
                <td key={p.id} className={cn('px-3 py-2 text-center', pen > 0 ? 'text-red-600 font-bold' : 'text-gray-400')}>
                  {pen > 0 ? `-${pen}` : '0'}
                </td>
              );
            })}
          </tr>

          {/* Combos header */}
          <tr className="bg-indigo-100">
            <td colSpan={players.length + 1} className="px-3 py-1 font-bold text-indigo-800 text-xs uppercase tracking-wide">
              🎯 Комбинации
            </td>
          </tr>

          {/* Each combo */}
          {COMBO_LIST.map((combo) => (
            <tr key={combo.key} className="border-b border-indigo-100 hover:bg-indigo-50/30 transition-colors">
              <td className="px-3 py-2 text-indigo-900 pl-6">{combo.label}</td>
              {players.map((p) => {
                const v = p.scores.combos[combo.key as ComboKey];
                return (
                  <td
                    key={p.id}
                    className={cn(
                      'px-3 py-2 text-center',
                      v === null ? 'text-gray-300' : v === 0 ? 'text-red-400 line-through' : 'text-indigo-700 font-bold'
                    )}
                  >
                    {v === null ? '—' : v === 0 ? '✗' : String(v)}
                  </td>
                );
              })}
            </tr>
          ))}

          {/* Combos total */}
          <tr className="border-b border-indigo-200 bg-indigo-50">
            <td className="px-3 py-2 font-semibold text-indigo-900">Итого комбинации</td>
            {players.map((p) => (
              <td key={p.id} className="px-3 py-2 text-center font-bold text-indigo-800">
                {calcComboTotal(p.scores)}
              </td>
            ))}
          </tr>

          {/* Subtotal without penalties */}
          <tr className="border-b border-amber-200 bg-amber-50">
            <td className="px-3 py-3 font-bold text-amber-900 text-base">Сумма без штрафов</td>
            {players.map((p) => (
              <td key={p.id} className="px-3 py-3 text-center font-black text-amber-900 text-xl">
                {calcSchoolTotal(p.scores) + calcComboTotal(p.scores)}
              </td>
            ))}
          </tr>

          {/* Grand total */}
          <tr className="bg-gradient-to-r from-amber-700 to-amber-600 text-white">
            <td className="px-3 py-3 font-bold text-lg uppercase tracking-tighter">🏆 Итого со штрафом</td>
            {players.map((p) => (
              <td key={p.id} className="px-3 py-3 text-center font-black text-2xl">
                {calcFinalTotal(p.scores)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
