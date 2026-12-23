import { assertEquals, assertThrows } from "@std/assert";
import { resolveTable, resolveVariableTransition } from "./resolve-table.ts";
import { parseRuleFormat } from "../parse-rule-format.ts";
import { WireWorldRule } from "../test-data/rule-data.ts";

Deno.test("resolveTable", () => {
  const table = parseRuleFormat(WireWorldRule);
  const resolved = resolveTable(table.table?.lines ?? []);
  assertEquals(resolved.size, 168980);
});

Deno.test("resolveVariable", () => {
  assertEquals(
    resolveVariableTransition([], []),
    [],
  );

  assertEquals(
    resolveVariableTransition([{ name: "a", values: ["0", "1"] }], [{
      condition: ["a"],
      to: "2",
    }]),
    [
      { condition: ["0"], to: "2" },
      { condition: ["1"], to: "2" },
    ],
  );

  assertEquals(
    resolveVariableTransition([{ name: "a", values: ["0", "1"] }, {
      name: "b",
      values: ["a"],
    }], [{
      condition: ["b"],
      to: "2",
    }]),
    [
      { condition: ["0"], to: "2" },
      { condition: ["1"], to: "2" },
    ],
  );

  assertEquals(
    resolveVariableTransition([{ name: "a", values: ["0", "1"] }, {
      name: "b",
      values: ["2", "3"],
    }], [{
      condition: ["a", "b"],
      to: "2",
    }]),
    [
      { condition: ["0", "2"], to: "2" },
      { condition: ["0", "3"], to: "2" },
      { condition: ["1", "2"], to: "2" },
      { condition: ["1", "3"], to: "2" },
    ],
  );
});

Deno.test("resolveVariable error", () => {
  assertThrows(() => {
    resolveVariableTransition([{ name: "a", values: ["0", "1"] }], [{
      condition: ["b"],
      to: "2",
    }]);
  });

  assertThrows(() => {
    resolveVariableTransition([{ name: "a", values: ["0", "1"] }, {
      name: "a",
      values: ["2", "3"],
    }], [{
      condition: ["a"],
      to: "2",
    }]);
  });

  assertThrows(() => {
    resolveVariableTransition([{ name: "a", values: ["a"] }], [{
      condition: ["0", "1"],
      to: "2",
    }]);
  });

  // Output-only unbound variable must be rejected
  assertThrows(() => {
    resolveVariableTransition([{ name: "a", values: ["1", "2"] }], [{
      condition: ["0", "0", "0", "0", "0"],
      to: "a",
    }]);
  });
});

Deno.test("resolveTable permute, n_states bounds, var order, and whitespace", () => {
  const permuteSrc = `@RULE PermuteVN
@TABLE
n_states:2
neighborhood:vonNeumann
symmetries:permute
var\ta={1}
0,a,a,0,0,1
@NAMES
0\tdead
1   alive
`;
  const rf = parseRuleFormat(permuteSrc);
  assertEquals(rf.names?.stateNames, ["dead", "alive"]);
  const map = resolveTable(rf.table?.lines ?? []);
  assertEquals(map.size, 6);

  // n_states: 256 allowed; 0, 1, 257 rejected
  const max256 = parseRuleFormat(
    "@RULE Max256\n@TABLE\nn_states:256\nneighborhood:vonNeumann\nsymmetries:none\n255,0,0,0,0,1\n",
  );
  assertEquals(resolveTable(max256.table?.lines ?? []).size, 1);

  for (const bad of ["0", "1", "257", "abc"]) {
    assertThrows(() => {
      parseRuleFormat(
        `@RULE Bad\n@TABLE\nn_states:${bad}\nneighborhood:vonNeumann\nsymmetries:none\n`,
      );
    });
  }

  // Variable declared after transition must be rejected
  const lateVar = parseRuleFormat(
    "@RULE LateVar\n@TABLE\nn_states:3\nneighborhood:vonNeumann\nsymmetries:none\n0,a,0,0,0,1\nvar a={1,2}\n",
  );
  assertThrows(() => {
    resolveTable(lateVar.table?.lines ?? []);
  });
});
