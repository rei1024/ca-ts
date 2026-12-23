import type { Apgcode } from "./Apgcode.ts";
import { charToNum, charToNumForY } from "./internal/charToNum.ts";

/**
 * Thrown by {@link parseApgcode}
 */
export class ApgcodeParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApgcodeParseError";
  }
}

/**
 * Parse {@link Apgcode}.
 *
 * ```ts
 * import { parseApgcode } from "@ca-ts/apgcode";
 *
 * const parsedCode = parseApgcode("xq4_27deee6");
 * ```
 *
 * @param identifier Example: `xq4_27deee6`
 * @throws
 */
export function parseApgcode(identifier: string): Apgcode {
  if (!/^[0-9a-zA-Z_]*$/.test(identifier)) {
    throw new ApgcodeParseError("invalid character");
  }

  if (identifier.startsWith("xs")) {
    const bodyWithPop = identifier.slice("xs".length);
    const underscoreIdx = bodyWithPop.indexOf("_");
    if (underscoreIdx === -1) {
      throw new ApgcodeParseError("Parse error");
    }
    const pop = bodyWithPop.slice(0, underscoreIdx);
    const rest = bodyWithPop.slice(underscoreIdx + 1);

    if (pop.length === 0 || !/^[0-9]+$/.test(pop) || rest.length === 0) {
      throw new ApgcodeParseError("Parse error");
    }

    const population = Number(pop);
    const pattern = parseExtendedWechslerFormat(rest);
    if (pattern.length !== population) {
      throw new ApgcodeParseError("Population mismatch");
    }

    return {
      type: "still-life",
      population,
      cells: pattern,
    };
  } else if (identifier.startsWith("xp") || identifier.startsWith("xq")) {
    const isOscillator = identifier.startsWith("xp");
    const bodyWithPeriod = identifier.slice(2);
    const underscoreIdx = bodyWithPeriod.indexOf("_");
    if (underscoreIdx === -1) {
      throw new ApgcodeParseError("Parse error");
    }
    const periodStr = bodyWithPeriod.slice(0, underscoreIdx);
    const rest = bodyWithPeriod.slice(underscoreIdx + 1);

    if (
      periodStr.length === 0 || !/^[0-9]+$/.test(periodStr) ||
      rest.length === 0
    ) {
      throw new ApgcodeParseError("Parse error");
    }

    const period = Number(periodStr);
    if (period === 0) {
      throw new ApgcodeParseError("Period must be positive");
    }

    const pattern = parseExtendedWechslerFormat(rest);

    return {
      type: isOscillator ? "oscillator" : "spaceship",
      period,
      cells: pattern,
    };
  } else if (identifier.startsWith("yl")) {
    identifier = identifier.slice("yl".length);
    const array = identifier.split("_");
    if (array.length !== 4) {
      throw new ApgcodeParseError("Parse Error");
    }
    return {
      type: "linear",

      populationGrowthPeriod: Number(array[0]),
      debrisPeriod: Number(array[1]),
      populationGrowthAmount: Number(array[2]),
      hash: array[3] ?? (() => {
        throw new ApgcodeParseError("Parse Error");
      })(),
    };
  } else {
    for (
      const unsupported of ["methuselah", "messless", "megasized", "ov", "zz"]
    ) {
      if (
        identifier === unsupported || identifier.startsWith(unsupported + "_")
      ) {
        throw new ApgcodeParseError("unsupported");
      }
    }
    if (identifier === "PATHOLOGICAL") {
      throw new ApgcodeParseError("unsupported");
    }
  }

  throw new ApgcodeParseError("Parse error");
}

/**
 * Parse [Extended Wechsler format](https://conwaylife.com/wiki/Apgcode#Extended_Wechsler_format)
 *
 * ```ts
 * import { parseExtendedWechslerFormat } from "@ca-ts/apgcode";
 *
 * const cells = parseExtendedWechslerFormat("27deee6");
 * ```
 *
 * @param source Example: `27deee6`
 * @returns List of living cells
 * @throws
 */
export function parseExtendedWechslerFormat(
  source: string,
): { x: number; y: number }[] {
  if (!/^[0-9a-z]*$/.test(source)) {
    throw new ApgcodeParseError(
      "invalid character for Extended Wechsler format",
    );
  }

  let x = 0;
  let y = 0;
  const chars = [...source];
  let row: { x: number; y: number }[][] = [[], [], [], [], []];
  let cells: { x: number; y: number }[] = [];

  function push() {
    cells = cells.concat(row.flat());
    row = [[], [], [], [], []];
  }

  for (let charIndex = 0; charIndex < chars.length; charIndex++) {
    const char = chars[charIndex];
    if (char === undefined) {
      throw new Error("Internal error");
    }
    const num = charToNum(char);
    if (num == null) {
      if (char === "w") {
        x += 2;
      } else if (char === "x") {
        x += 3;
      } else if (char === "y") {
        charIndex++;
        const nextChar = chars[charIndex];
        if (nextChar === undefined) {
          throw new ApgcodeParseError("Parse error");
        }
        const zeroNum = charToNumForY(nextChar);
        if (zeroNum === null) {
          throw new ApgcodeParseError("Parse error");
        }
        x += zeroNum;
      } else if (char === "z") {
        push();
        x = 0;
        y += 5;
      }
    } else {
      for (let i = 0; i < 5; i++) {
        if ((num & (1 << i)) !== 0) {
          row[i]!.push({
            x,
            y: y + i,
          });
        }
      }
      x++;
    }
  }

  push();
  return cells;
}
