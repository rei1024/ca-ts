import { assertEquals, assertThrows } from "@std/assert";
import {
  type ParsedRule,
  parseRule,
  ParseRuleError,
  stringifyRule,
} from "./mod.ts";
import { TEST_MAP_CGOL } from "./lib/map/parse-map.test.ts";

Deno.test("parseRule B3/S23", () => {
  assertEquals(parseRule("B3/S23"), {
    type: "outer-totalistic",
    transition: {
      birth: [3],
      survive: [2, 3],
    },
  });
});

Deno.test("parseRule Life", () => {
  assertEquals(parseRule("Life"), {
    type: "outer-totalistic",
    transition: {
      birth: [3],
      survive: [2, 3],
    },
  });

  assertEquals(parseRule("Life:T30,20"), {
    type: "outer-totalistic",
    transition: {
      birth: [3],
      survive: [2, 3],
    },
    gridParameter: {
      size: { width: 30, height: 20 },
      topology: { type: "T", shift: null },
    },
  });

  assertThrows(() => {
    parseRule("NoLife");
  });
});

Deno.test("parseRule B3k/S4i", () => {
  assertEquals(parseRule("B3k/S4i"), {
    type: "int",
    transition: {
      birth: ["3k"],
      survive: ["4i"],
    },
  });
});

Deno.test("stringifyRule B3/S23", () => {
  assertEquals(
    stringifyRule({
      type: "outer-totalistic",
      transition: {
        birth: [3],
        survive: [2, 3],
      },
    }),
    "B3/S23",
  );
});

Deno.test("stringifyRule INT", () => {
  assertEquals(
    stringifyRule({
      type: "int",
      transition: {
        birth: ["2a", "4a"],
        survive: [],
      },
    }),
    "B2a4a/S",
  );
});

Deno.test("stringifyRule unknown type error", () => {
  assertThrows(() => {
    stringifyRule({
      // @ts-ignore ignore type error
      type: "unknown-type",
    });
  });
});

Deno.test("stringifyRule parseRule", () => {
  function assertBack(rule: string) {
    const parsedRule = parseRule(rule);
    assertEquals(stringifyRule(parsedRule), rule);
  }
  assertBack("B3/S23");
  assertBack("B3/S23H");
  assertBack("B3/S23oH");
  assertBack(TEST_MAP_CGOL);
});

function getResult(str: string): ParsedRule | Error {
  try {
    return parseRule(str);
  } catch (error) {
    if (error instanceof Error) {
      return error;
    } else {
      throw new Error("is not a Error");
    }
  }
}

Deno.test("parseRule empty string", () => {
  assertThrows(
    () => {
      parseRule("");
    },
    AggregateError,
    "Parse error",
  );

  assertThrows(() => {
    parseRule(" ");
  });
});

Deno.test("parseRule error kind", () => {
  const result = getResult(`B3/S23:T`);
  if (!(result instanceof AggregateError)) {
    throw new Error("not AggregateError");
  }

  assertEquals(
    result.errors.map((e) => e instanceof ParseRuleError ? e.kind : "unknown"),
    [
      "format",
      "topology",
      "topology",
      "topology",
    ],
  );
});
