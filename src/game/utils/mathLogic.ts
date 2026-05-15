export type Operator = '+' | '-' | '*' | '/';

export interface GridCell {
  value: number | Operator | string;
  type: 'number' | 'operator' | 'pending';
  isEmpty: boolean;
  isResult?: boolean;
}

export interface GameState {
  grid: GridCell[];
  maxCombine: number;
  remainingCombines: number;
  history: GridCell[][];
}

export const createInitialGrid = (): GridCell[] => {
  const grid: GridCell[] = new Array(9).fill(null).map(() => ({
    value: 0,
    type: 'number',
    isEmpty: true,
  }));

  const numbersCount = 5;
  const operatorsCount = 4;

  const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);

  for (let i = 0; i < numbersCount; i++) {
    grid[indices[i]] = {
      value: Math.floor(Math.random() * 20) + 1,
      type: 'number',
      isEmpty: false,
    };
  }

  const operators: Operator[] = ['+', '-', '*', '/'];
  for (let i = 0; i < operatorsCount; i++) {
    grid[indices[i + numbersCount]] = {
      value: operators[Math.floor(Math.random() * operators.length)],
      type: 'operator',
      isEmpty: false,
    };
  }

  return grid;
};

export const calculateOperation = (num1: number, op: Operator, num2: number): number => {
  switch (op) {
    case '+': return num1 + num2;
    case '-': return num1 - num2;
    case '*': return num1 * num2;
    case '/': return num2 !== 0 ? Math.floor(num1 / num2) : 0;
    default: return 0;
  }
};
