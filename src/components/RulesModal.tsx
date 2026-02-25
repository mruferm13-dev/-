import { cn } from '../utils/cn';
import { useState } from 'react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesModal({ isOpen, onClose }: RulesModalProps) {
  const [tab, setTab] = useState<'combos' | 'rules'>('combos');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-2xl font-black text-amber-900">Справочник</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex bg-gray-50 p-1 m-4 rounded-xl border border-gray-200">
          <button
            onClick={() => setTab('combos')}
            className={cn(
              "flex-1 py-2 px-4 rounded-lg font-bold text-sm transition-all",
              tab === 'combos' ? "bg-white text-amber-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
            )}
          >
            Комбинации
          </button>
          <button
            onClick={() => setTab('rules')}
            className={cn(
              "flex-1 py-2 px-4 rounded-lg font-bold text-sm transition-all",
              tab === 'rules' ? "bg-white text-amber-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
            )}
          >
            Правила
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 pt-0">
          {tab === 'combos' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ComboItem label="Пара" desc="Две кости одного достоинства." dice={[5, 5]} points="Сумма двух костей" />
                <ComboItem label="Две пары" desc="Две пары разного достоинства." dice={[3, 3, 5, 5]} points="Сумма четырёх костей" />
                <ComboItem label="Треугольник" desc="Три кости одного достоинства." dice={[4, 4, 4]} points="Сумма трёх костей" />
                <ComboItem label="Квадрат" desc="Четыре кости одного достоинства." dice={[6, 6, 6, 6]} points="Сумма четырёх костей" />
                <ComboItem label="Стрит М" desc="Последовательность 1-2-3-4-5." dice={[1, 2, 3, 4, 5]} points="15 очков" />
                <ComboItem label="Стрит Б" desc="Последовательность 2-3-4-5-6." dice={[2, 3, 4, 5, 6]} points="20 очков" />
                <ComboItem label="Фулл" desc="Три кости одного и две другого достоинства." dice={[5, 5, 5, 2, 2]} points="Сумма пяти костей" />
                <ComboItem label="Покер" desc="Все пять костей одного достоинства." dice={[3, 3, 3, 3, 3]} points="50-75 очков" />
                <ComboItem label="Шанс" desc="Любая комбинация костей." dice={[1, 3, 4, 6, 2]} points="Сумма пяти костей" />
              </div>
              <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
                <h4 className="font-bold text-amber-900 mb-1">⚡ Удвоение</h4>
                <p className="text-sm text-amber-800/80">Если комбинация выпала с <b>самого первого броска</b> (без перебросов), количество очков за неё удваивается!</p>
              </div>
              <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100">
                <h4 className="font-bold text-indigo-900 mb-1">🎰 Покер — очки по номиналу</h4>
                <p className="text-sm text-indigo-800/80">
                  1-1-1-1-1 = <b>50 очков</b> | 2-2-2-2-2 = <b>55</b> | 3-3-3-3-3 = <b>60</b><br/>
                  4-4-4-4-4 = <b>65</b> | 5-5-5-5-5 = <b>70</b> | 6-6-6-6-6 = <b>75 очков</b>
                </p>
              </div>
            </div>
          ) : (
            <div className="prose prose-amber max-w-none text-gray-700 space-y-4">
              <section>
                <h3 className="text-lg font-bold text-gray-900">🎲 Ход игры</h3>
                <p className="text-sm">Каждый игрок имеет право на <b>3 броска</b> в свой ход: 1 основной + 2 переброса. После первого броска можно выбрать кубики для переброса (кликнуть по ним) и перебросить их.</p>
              </section>
              <section>
                <h3 className="text-lg font-bold text-gray-900">🏫 Школа (Классы 1-6)</h3>
                <p className="text-sm">Чтобы закрыть класс (например, Четвёрки), нужно собрать минимум <b>3 кубика</b> этого значения.</p>
                <ul className="text-sm mt-2 space-y-1 list-disc list-inside">
                  <li>Если ровно 3 кубика: класс закрыт, 0 бонусных очков.</li>
                  <li>За каждый кубик сверх трёх: <b>+номинал</b> (например, 4 четвёрки = +4).</li>
                  <li>Если в конце игры класс не закрыт — <b>штраф 100 очков</b>!</li>
                </ul>
              </section>
              <section>
                <h3 className="text-lg font-bold text-gray-900">💰 Использование бонуса школы</h3>
                <p className="text-sm">Накопленные бонусные очки школы можно <b>потратить</b>, чтобы закрыть другой класс!</p>
                <ul className="text-sm mt-2 space-y-1 list-disc list-inside">
                  <li>Пример: у вас +6 бонуса и выпало одна тройка.</li>
                  <li>Вы можете потратить 6 очков (= 3+3), чтобы добавить 2 «виртуальных» тройки.</li>
                  <li>Итого: 1 + 2 = 3 тройки — класс закрыт!</li>
                </ul>
              </section>
              <section>
                <h3 className="text-lg font-bold text-gray-900">🎰 Покер — особый подсчёт</h3>
                <p className="text-sm">Покер (5 одинаковых) приносит очки в зависимости от номинала:</p>
                <ul className="text-sm mt-2 space-y-1 list-disc list-inside">
                  <li>1-1-1-1-1 = <b>50 очков</b></li>
                  <li>2-2-2-2-2 = <b>55</b>, 3-3-3-3-3 = <b>60</b>, ...</li>
                  <li>6-6-6-6-6 = <b>75 очков</b></li>
                  <li>С первого броска — <b>удвоение</b>! (100-150 очков)</li>
                </ul>
              </section>
              <section>
                <h3 className="text-lg font-bold text-gray-900">⚡ Удвоение с первого броска</h3>
                <p className="text-sm">Если комбинация выпала <b>с самого первого броска</b> (без перебросов), её очки <b>удваиваются</b>!</p>
              </section>
              <section>
                <h3 className="text-lg font-bold text-gray-900">✗ Вычёркивание</h3>
                <p className="text-sm">Если после всех 3 бросков нечего записать, игрок <b>обязан</b> вычеркнуть одну из незаполненных комбинаций (но не класс школы!). Вычеркнутая комбинация = 0 очков.</p>
              </section>
              <section>
                <h3 className="text-lg font-bold text-gray-900">🏆 Подсчёт итогов</h3>
                <div className="bg-amber-100 p-3 rounded-xl mt-2">
                  <p className="text-sm font-bold text-amber-900">
                    Итого = Бонус школы + Очки комбинаций − (Незакрытые классы × 100)
                  </p>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Dice face patterns for dots
const DICE_PATTERNS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 25], [75, 25], [25, 50], [75, 50], [25, 75], [75, 75]],
};

function MiniDie({ value }: { value: number }) {
  const dots = DICE_PATTERNS[value] || [];
  return (
    <div className="w-8 h-8 bg-white border-2 border-gray-200 rounded-lg flex items-center justify-center shadow-sm relative">
      {dots.map(([x, y], i) => (
        <div
          key={i}
          className="absolute w-1.5 h-1.5 bg-gray-700 rounded-full"
          style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
        />
      ))}
    </div>
  );
}

function ComboItem({ label, desc, dice, points }: { label: string, desc: string, dice: number[], points: string }) {
  return (
    <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl flex flex-col gap-2">
      <div className="flex justify-between items-start">
        <span className="font-black text-gray-900">{label}</span>
        <span className="text-[10px] font-bold bg-amber-200 text-amber-800 px-2 py-0.5 rounded-full uppercase">{points}</span>
      </div>
      <p className="text-xs text-gray-500 leading-tight">{desc}</p>
      <div className="flex gap-1 mt-1">
        {dice.map((v, i) => (
          <MiniDie key={i} value={v} />
        ))}
      </div>
    </div>
  );
}
