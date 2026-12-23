import type { Apgcode } from "./Apgcode.ts";
import { numToChar, numToCharForY } from "./internal/numToChar.ts";

/**
 * Convert Apgcode object back to apgcode string.
 *
 * NOTE: this function does not compute minimal representation.
 */
export function stringifyApgcode(apgcode: Apgcode): string {
  switch (apgcode.type) {
    case "still-life": {
      return `xs${apgcode.population}_${
        stringifyExtendedWechslerFormat(apgcode.cells)
      }`;
    }
    case "oscillator": {
      return `xp${apgcode.period}_${
        stringifyExtendedWechslerFormat(apgcode.cells)
      }`;
    }
    case "spaceship": {
      return `xq${apgcode.period}_${
        stringifyExtendedWechslerFormat(apgcode.cells)
      }`;
    }
    case "linear": {
      return `yl${apgcode.populationGrowthPeriod}_${apgcode.debrisPeriod}_${apgcode.populationGrowthAmount}_${apgcode.hash}`;
    }
  }
}

export function cellsOffsetZero(
  cells: readonly { x: number; y: number }[],
): readonly { x: number; y: number }[] {
  if (cells.length === 0) {
    return cells;
  }
  const minX = cells.reduce((acc, cell) => Math.min(acc, cell.x), Infinity);
  const minY = cells.reduce((acc, cell) => Math.min(acc, cell.y), Infinity);
  return cells.map((cell) => ({ x: cell.x - minX, y: cell.y - minY }));
}

// opposite of parseExtendedWechslerFormat
/**
 * NOTE: this function does not compute minimal representation.
 */
export function stringifyExtendedWechslerFormat(
  cells: readonly { x: number; y: number }[],
): string {
  validate(cells);

  if (cells.length === 0) {
    return "0";
  }

  const normalizedCells = cellsOffsetZero(cells);

  const stripMap = new Map<number, Map<number, number>>();
  for (const cell of normalizedCells) {
    const stripIdx = Math.floor(cell.y / 5);
    const bit = 1 << (cell.y % 5);
    let cols = stripMap.get(stripIdx);
    if (cols === undefined) {
      cols = new Map();
      stripMap.set(stripIdx, cols);
    }
    cols.set(cell.x, (cols.get(cell.x) ?? 0) | bit);
  }

  const stripIndices = Array.from(stripMap.keys()).sort((a, b) => a - b);
  let out = "";
  let prevStrip: number | undefined = undefined;

  for (const stripIdx of stripIndices) {
    if (prevStrip !== undefined) {
      out += "z".repeat(stripIdx - prevStrip);
    }
    prevStrip = stripIdx;

    const cols = stripMap.get(stripIdx)!;
    const xs = Array.from(cols.keys()).sort((a, b) => a - b);
    let nextX = 0;
    for (const x of xs) {
      const value = cols.get(x)!;
      out += numToCharForY(x - nextX);
      out += numToChar(value);
      nextX = x + 1;
    }
  }

  return out;
}

function validate(cells: readonly { x: number; y: number }[]) {
  let prevCell = undefined;
  for (const cell of cells) {
    if (!Number.isInteger(cell.x) || !Number.isInteger(cell.y)) {
      throw new Error("Not an integer");
    }
    if (
      prevCell &&
      (prevCell.y > cell.y || (prevCell.y === cell.y && prevCell.x > cell.x))
    ) {
      throw new Error("Not sorted and unique");
    }
    prevCell = cell;
  }
}
