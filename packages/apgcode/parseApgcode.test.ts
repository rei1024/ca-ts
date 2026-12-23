import { assertEquals, assertThrows } from "@std/assert";
import {
  ApgcodeParseError,
  parseApgcode,
  parseExtendedWechslerFormat,
} from "./parseApgcode.ts";
import { type CACell, CACellList } from "../pattern/mod.ts";

function cellsToArray(cells: CACell[]) {
  return CACellList.fromCells(cells).to2dArray();
}

Deno.test("parseApgcode block", () => {
  const parsedCode = parseApgcode("xs4_33");
  assertEquals(parsedCode.type, "still-life");
  if (parsedCode.type === "still-life") {
    assertEquals(parsedCode.population, 4);
    assertEquals(parsedCode.cells.length, 4);
    assertEquals(parsedCode.cells, [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]);
  }
  // convertible to JSON
  JSON.stringify(parseApgcode);
});

Deno.test("parseApgcode hwss", () => {
  const parsedCode = parseApgcode("xq4_27deee6");
  assertEquals(parsedCode.type, "spaceship");
  if (parsedCode.type === "spaceship") {
    assertEquals(parsedCode.period, 4);
    assertEquals(parsedCode.cells.length, 18);
  }
});

Deno.test("parseApgcode yl", () => {
  const parsedCode = parseApgcode(
    "yl144_1_16_afb5f3db909e60548f086e22ee3353ac",
  );
  assertEquals(parsedCode.type, "linear");
  if (parsedCode.type === "linear") {
    assertEquals(parsedCode.populationGrowthPeriod, 144);
    assertEquals(parsedCode.debrisPeriod, 1);
    assertEquals(parsedCode.populationGrowthAmount, 16);
    assertEquals(parsedCode.hash, "afb5f3db909e60548f086e22ee3353ac");
  }
});

Deno.test("parseExtendedWechslerFormat hwss", () => {
  const cells = parseExtendedWechslerFormat("27deee6");
  const array = cellsToArray(cells.map((p) => ({ position: p, state: 1 })));
  assertEquals(
    array?.array.map((a) => a.map((a) => a === 1 ? "." : " ").join("")),
    [
      " ..    ",
      ".. ....",
      " ......",
      "  .... ",
    ],
  );
});

Deno.test("parseExtendedWechslerFormat 31 bit", () => {
  const cells = parseExtendedWechslerFormat("0ca178b96z69d1d96");
  const array = cellsToArray(cells.map((p) => ({ position: p, state: 1 })));
  assertEquals(
    array?.array.map((a) => a.map((a) => a === 1 ? "." : " ").join("")),
    [
      "   .. .. ",
      "  . . . .",
      " .  .   .",
      " ..  ... ",
      "         ",
      " .....   ",
      ".     .  ",
      ". . . .  ",
      " .. ..   ",
    ],
  );
});

Deno.test("parseExtendedWechslerFormat Queen bee shuttle", () => {
  const _cells = parseExtendedWechslerFormat("w33z8kqrqk8zzzx33");
});

Deno.test("parseExtendedWechslerFormat y0 yz", () => {
  const cells = parseExtendedWechslerFormat("1y01yz1");
  assertEquals(cells, [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 45, y: 0 }]);
});

Deno.test("parseExtendedWechslerFormat yz twice", () => {
  const cells = parseExtendedWechslerFormat("1yzyz1");
  assertEquals(cells, [{ x: 0, y: 0 }, { x: 79, y: 0 }]);
});

Deno.test("parseApgcode spaces", () => {
  assertThrows(() => {
    parseApgcode(" xs4_33");
  }, ApgcodeParseError);

  assertThrows(() => {
    parseApgcode("xs4_33 ");
  }, ApgcodeParseError);
});

Deno.test("parseApgcode Error", () => {
  assertThrows(() => {
    parseApgcode("!");
  }, ApgcodeParseError);
});

Deno.test("parseApgcode population error", () => {
  assertThrows(() => {
    parseApgcode("xsa_33");
  }, ApgcodeParseError);
});

Deno.test("parseApgcode period error", () => {
  assertThrows(() => {
    parseApgcode("xpa_33");
  }, ApgcodeParseError);

  assertThrows(() => {
    parseApgcode("xqa_33");
  }, ApgcodeParseError);
});

Deno.test("parseExtendedWechslerFormat Error", () => {
  assertThrows(() => {
    parseExtendedWechslerFormat("!");
  }, ApgcodeParseError);
});

Deno.test("parseExtendedWechslerFormat Error space", () => {
  assertThrows(() => {
    parseExtendedWechslerFormat("3 3");
  }, ApgcodeParseError);
});

Deno.test("parseApgcode multi-digit and oscillator vs spaceship", () => {
  const blinker = parseApgcode("xp2_7");
  assertEquals(blinker.type, "oscillator");
  if (blinker.type === "oscillator") {
    assertEquals(blinker.period, 2);
    assertEquals(blinker.cells.length, 3);
  }

  const pentadecathlon = parseApgcode("xp15_4r4z4r4");
  assertEquals(pentadecathlon.type, "oscillator");
  if (pentadecathlon.type === "oscillator") {
    assertEquals(pentadecathlon.period, 15);
  }

  const eater = parseApgcode("xs12_g8o653z11");
  assertEquals(eater.type, "still-life");
  if (eater.type === "still-life") {
    assertEquals(eater.population, 12);
    assertEquals(eater.cells.length, 12);
  }

  const empty = parseApgcode("xs0_0");
  assertEquals(empty, { type: "still-life", population: 0, cells: [] });
});

Deno.test("parseApgcode validation errors", () => {
  for (
    const invalid of [
      "xs4_",
      "xs4",
      "xs5_33",
      "xs+_33",
      "xp0_7",
      "xq0_153",
      "over",
    ]
  ) {
    assertThrows(() => {
      parseApgcode(invalid);
    }, ApgcodeParseError);
  }
});
