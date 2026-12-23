import type { RuleTableLine } from "../types.ts";

export function parseRuleTableLine(
  line: string,
  nStates: number | undefined,
): RuleTableLine {
  line = line.trim();

  if (line.length === 0) {
    return { type: "empty" };
  }

  if (line.startsWith("#")) {
    return { type: "comment", comment: line };
  }

  if (line.startsWith("n_states:")) {
    const numStr = line.slice(9).trim();
    if (!/^\d+$/.test(numStr)) {
      throw new Error(`Invalid n_states line: ${line}`);
    }
    const numberOfStates = Number(numStr);
    if (numberOfStates < 2 || numberOfStates > 256) {
      throw new Error(
        `n_states must be between 2 and 256, got ${numberOfStates}`,
      );
    }
    return { type: "n_states", numberOfStates };
  }

  if (line.startsWith("neighborhood:")) {
    const neighborhood = line.slice(13).trim() as
      | "vonNeumann"
      | "Moore"
      | "hexagonal";
    return { type: "neighborhood", neighborhood };
  }

  if (line.startsWith("symmetries:")) {
    const symmetries = line.slice(11).trim();
    return { type: "symmetries", symmetries };
  }

  if (/^var\s/.test(line)) {
    const [lineWithoutComment, lineComment] = splitComment(line);

    const variablePart = lineWithoutComment.slice(3).trim();
    const [name, valuesString] = variablePart.split("=").map((s) => s.trim());
    if (!name || !valuesString) {
      throw new Error(`Invalid variable line: ${line}`);
    }
    const values = parseValues(valuesString);

    return {
      type: "variable",
      variable: {
        name,
        values,
      },
      ...lineComment.trim().length === 0 ? {} : { comment: lineComment },
    };
  }

  const [lineWithoutComment, lineComment] = splitComment(line);

  const transitionParts = lineWithoutComment.split(/,|(\s+)/g).filter((v) =>
    v !== undefined && v.trim().length !== 0
  )
    .map((part) => part.trim());
  if (transitionParts.length < 2) {
    if (nStates === undefined) {
      throw new Error(`Number of states is not defined: ${line}`);
    }
    if (nStates >= 11) {
      throw new Error(`Invalid transition line: ${line}`);
    }

    if (!/^([0-9]+)$/.test(line)) {
      throw new Error(`Invalid transition line: ${line}`);
    }

    const digits = line.split("");
    const to = digits.pop()!;
    return { type: "transition", transition: { condition: digits, to } };
  }

  for (const part of transitionParts) {
    if (part.length === 0) {
      throw new Error(`Invalid transition part: ${part} in ${line}`);
    }
  }

  const condition = transitionParts.slice(0, -1);
  const to = transitionParts[transitionParts.length - 1]!;
  return {
    type: "transition",
    transition: { condition, to },
    ...lineComment.trim().length === 0 ? {} : { comment: lineComment },
  };
}

export function stringifyRuleTableLine(line: RuleTableLine): string {
  switch (line.type) {
    case "empty": {
      return "";
    }
    case "comment": {
      return line.comment;
    }
    case "n_states": {
      return `n_states:${line.numberOfStates}`;
    }
    case "neighborhood": {
      return `neighborhood:${line.neighborhood}`;
    }
    case "symmetries": {
      return `symmetries:${line.symmetries}`;
    }
    case "variable": {
      return `var ${line.variable.name}={${line.variable.values.join(",")}}${
        line.comment ? ` ${line.comment}` : ""
      }`;
    }
    case "transition": {
      return `${line.transition.condition.join(",")},${line.transition.to}${
        line.comment ? ` ${line.comment}` : ""
      }`;
    }
  }
}

function splitComment(line: string): [string, string] {
  const index = line.indexOf("#");
  if (index === -1) {
    return [line, ""];
  }
  return [line.slice(0, index), line.slice(index)];
}

function parseValues(valuesString: string): string[] {
  return valuesString.split(/{|}|,|(\s+)/g).map((x) => x?.trim()).filter((
    v,
  ) => (v?.length ?? 0) > 0);
}
