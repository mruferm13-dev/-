// ========== TYPES ==========

export type DieValue = 1 | 2 | 3 | 4 | 5 | 6;

export interface Die {
  id: number;
  value: DieValue;
  held: boolean; // held = NOT rerolled
  selected: boolean; // selected for reroll
}

export type ComboKey =
  | 'pair'
  | 'twoPairs'
  | 'three'
  | 'four'
  | 'smallStraight'
  | 'largeStraight'
  | 'full'
  | 'poker'
  | 'chance';

export type SchoolKey = 1 | 2 | 3 | 4 | 5 | 6;

export interface PlayerScores {
  school: Record<SchoolKey, number | null>; // null = not filled, number = points (can be 0)
  combos: Record<ComboKey, number | null>; // null = not filled, number = points (can be 0 if crossed out)
}

export interface Player {
  id: string;
  name: string;
  scores: PlayerScores;
}

export type GamePhase =
  | 'setup'
  | 'rolling'
  | 'choosing'
  | 'animating'
  | 'gameover';

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  dice: Die[];
  rollsLeft: number; // 0, 1, 2
  throwCount: number; // how many throws done this turn (0 = none yet)
  phase: GamePhase;
  actionLog: string[];
}

// ========== COMBO DEFINITIONS ==========

export interface ComboInfo {
  key: ComboKey;
  label: string;
  minScore: number;
}

export const COMBO_LIST: ComboInfo[] = [
  { key: 'pair', label: 'Пара', minScore: 0 },
  { key: 'twoPairs', label: 'Две пары', minScore: 0 },
  { key: 'three', label: 'Треугольник', minScore: 0 },
  { key: 'four', label: 'Квадрат', minScore: 0 },
  { key: 'smallStraight', label: 'Стрит М', minScore: 0 },
  { key: 'largeStraight', label: 'Стрит Б', minScore: 0 },
  { key: 'full', label: 'Фулл', minScore: 0 },
  { key: 'poker', label: 'Покер', minScore: 0 },
  { key: 'chance', label: 'Шанс', minScore: 0 },
];

// ========== HELPERS ==========

export function rollDie(): DieValue {
  return (Math.floor(Math.random() * 6) + 1) as DieValue;
}

export function createInitialDice(): Die[] {
  return Array.from({ length: 5 }, (_, i) => ({
    id: i,
    value: rollDie(),
    held: false,
    selected: false,
  }));
}

export function rollDice(dice: Die[]): Die[] {
  return dice.map((d) =>
    d.selected ? { ...d, value: rollDie(), selected: false } : d
  );
}

function counts(values: DieValue[]): Record<number, number> {
  const c: Record<number, number> = {};
  for (const v of values) {
    c[v] = (c[v] || 0) + 1;
  }
  return c;
}

// ========== COMBO CHECKERS ==========

export interface ComboResult {
  valid: boolean;
  score: number;
  diceUsed?: number[]; // die ids used in combo
}

export function checkCombo(key: ComboKey, dice: Die[]): ComboResult {
  const vals = dice.map((d) => d.value);
  const c = counts(vals);
  const entries = Object.entries(c).map(([k, v]) => ({ val: Number(k), cnt: v }));

  const getDieIds = (val: number, count: number) => {
    const ids: number[] = [];
    let found = 0;
    for (const d of dice) {
      if (d.value === val && found < count) {
        ids.push(d.id);
        found++;
      }
    }
    return ids;
  };

  switch (key) {
    case 'pair': {
      const pair = entries.filter((e) => e.cnt >= 2).sort((a, b) => b.val - a.val)[0];
      if (!pair) return { valid: false, score: 0 };
      return { valid: true, score: pair.val * 2, diceUsed: getDieIds(pair.val, 2) };
    }
    case 'twoPairs': {
      const pairs = entries.filter((e) => e.cnt >= 2).sort((a, b) => b.val - a.val);
      if (pairs.length < 2) return { valid: false, score: 0 };
      return { 
        valid: true, 
        score: pairs[0].val * 2 + pairs[1].val * 2, 
        diceUsed: [...getDieIds(pairs[0].val, 2), ...getDieIds(pairs[1].val, 2)] 
      };
    }
    case 'three': {
      const three = entries.filter((e) => e.cnt >= 3).sort((a, b) => b.val - a.val)[0];
      if (!three) return { valid: false, score: 0 };
      return { valid: true, score: three.val * 3, diceUsed: getDieIds(three.val, 3) };
    }
    case 'four': {
      const four = entries.filter((e) => e.cnt >= 4).sort((a, b) => b.val - a.val)[0];
      if (!four) return { valid: false, score: 0 };
      return { valid: true, score: four.val * 4, diceUsed: getDieIds(four.val, 4) };
    }
    case 'smallStraight': {
      const unique = [1, 2, 3, 4, 5];
      const hasAll = unique.every((v) => vals.includes(v as DieValue));
      if (!hasAll) return { valid: false, score: 0 };
      return { 
        valid: true, 
        score: 15, 
        diceUsed: unique.map(v => dice.find(d => d.value === v)!.id) 
      };
    }
    case 'largeStraight': {
      const unique = [2, 3, 4, 5, 6];
      const hasAll = unique.every((v) => vals.includes(v as DieValue));
      if (!hasAll) return { valid: false, score: 0 };
      return { 
        valid: true, 
        score: 20, 
        diceUsed: unique.map(v => dice.find(d => d.value === v)!.id) 
      };
    }
    case 'full': {
      const hasThree = entries.find((e) => e.cnt === 3);
      const hasTwo = entries.find((e) => e.cnt === 2);
      if (!hasThree || !hasTwo) return { valid: false, score: 0 };
      return { 
        valid: true, 
        score: hasThree.val * 3 + hasTwo.val * 2, 
        diceUsed: [...getDieIds(hasThree.val, 3), ...getDieIds(hasTwo.val, 2)] 
      };
    }
    case 'poker': {
      const five = entries.find((e) => e.cnt === 5);
      if (!five) return { valid: false, score: 0 };
      // Покер: 50 очков за единицы, +5 за каждый номинал выше (6,6,6,6,6 = 75)
      const pokerScore = 50 + (five.val - 1) * 5;
      return { valid: true, score: pokerScore, diceUsed: getDieIds(five.val, 5) };
    }
    case 'chance': {
      return { valid: true, score: vals.reduce((a, b) => a + b, 0), diceUsed: dice.map(d => d.id) };
    }
    default:
      return { valid: false, score: 0 };
  }
}

// ========== SCHOOL CHECKER ==========

export interface SchoolResult {
  valid: boolean;
  bonus: number; // extra dice beyond 3 * value
  diceCount: number; // how many dice of this class
}

export function checkSchool(classNum: SchoolKey, dice: Die[]): SchoolResult {
  const vals = dice.map((d) => d.value);
  const cnt = vals.filter((v) => v === classNum).length;
  if (cnt < 3) return { valid: false, bonus: 0, diceCount: cnt };
  return { valid: true, bonus: (cnt - 3) * classNum, diceCount: cnt };
}

// Check if we can close a school class using bonus points
export interface SchoolWithBonusResult {
  valid: boolean;
  bonusCost: number; // how many bonus points needed
  diceCount: number; // dice already on table
  neededDice: number; // how many virtual dice we add
}

export function checkSchoolWithBonus(
  classNum: SchoolKey,
  dice: Die[],
  availableBonus: number
): SchoolWithBonusResult {
  const vals = dice.map((d) => d.value);
  const cnt = vals.filter((v) => v === classNum).length;
  
  // Already have 3 or more - normal closure
  if (cnt >= 3) {
    return { valid: false, bonusCost: 0, diceCount: cnt, neededDice: 0 };
  }
  
  // Need (3 - cnt) more dice, each costs classNum bonus points
  const neededDice = 3 - cnt;
  const bonusCost = neededDice * classNum;
  
  if (availableBonus >= bonusCost && cnt >= 1) {
    // Must have at least 1 die of this class to use bonus
    return { valid: true, bonusCost, diceCount: cnt, neededDice };
  }
  
  return { valid: false, bonusCost, diceCount: cnt, neededDice };
}

// ========== PLAYER SCORE TOTALS ==========

export function calcSchoolTotal(scores: PlayerScores): number {
  let total = 0;
  for (let k = 1; k <= 6; k++) {
    const v = scores.school[k as SchoolKey];
    if (v !== null && v !== undefined) total += v;
  }
  return total;
}

export function calcComboTotal(scores: PlayerScores): number {
  let total = 0;
  for (const combo of COMBO_LIST) {
    const v = scores.combos[combo.key];
    if (v !== null && v !== undefined) total += v;
  }
  return total;
}

export function calcPenalty(scores: PlayerScores): number {
  let empty = 0;
  for (let k = 1; k <= 6; k++) {
    const v = scores.school[k as SchoolKey];
    if (v === null || v === undefined) empty++;
  }
  return empty * 100;
}

export function calcTotal(scores: PlayerScores): number {
  return calcSchoolTotal(scores) + calcComboTotal(scores) - calcPenalty(scores);
}

export function calcFinalTotal(scores: PlayerScores): number {
  return calcSchoolTotal(scores) + calcComboTotal(scores) - calcPenalty(scores);
}

// ========== INITIAL PLAYER SCORES ==========

export function createInitialScores(): PlayerScores {
  return {
    school: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
    combos: {
      pair: null,
      twoPairs: null,
      three: null,
      four: null,
      smallStraight: null,
      largeStraight: null,
      full: null,
      poker: null,
      chance: null,
    },
  };
}

export function isGameOver(players: Player[]): boolean {
  return players.every((p) => {
    const schoolDone = Object.values(p.scores.school).every((v) => v !== null);
    const combosDone = Object.values(p.scores.combos).every((v) => v !== null);
    return schoolDone && combosDone;
  });
}

export function createPlayer(name: string): Player {
  return {
    id: Math.random().toString(36).slice(2),
    name,
    scores: createInitialScores(),
  };
}
