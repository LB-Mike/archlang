/**
 * `src/analyze/gross-area.ts` — which enclosures of the exterior walls count.
 *
 * Each floor the exterior walls enclose counts to its walls' inner faces when an indoor room stands
 * on it, and not otherwise. An exterior wall that divides a shell (the wall between two flats) is a
 * boundary of the floor on each side, never floor itself. A storey with no indoor room is read from
 * its walls alone.
 */

import { describe, expect, it } from "vitest";
import { describe as describePlan } from "../src/index.js";

const summary = (body: string) => describePlan(`plan "g" {\n  units mm\n  grid 1\n${body}\n}`);
const totals = (body: string) => summary(body).totals;
const gia = (body: string) => totals(body).gross_internal_area_m2;
const omitted = (body: string) => totals(body).gross_internal_area_omitted;

const wall = (id: string, pts: string, thickness = 200, category = "exterior") =>
  `  wall id=${id} ${category} thickness ${thickness} { ${pts} }\n`;
const room = (id: string, x: number, y: number, w: number, d: number, label = `Room ${id}`) =>
  `  room id=${id} at (${x},${y}) size ${w}x${d} label "${label}"\n`;
const m2 = (mm2: number) => Math.round(mm2 / 1e4) / 100;

/** 10 x 8 m on centrelines, 200 mm walls. */
const SHELL = wall("s", "(0,0) (10000,0) (10000,8000) (0,8000) close");
const WHOLE = 76.44; // 9800 x 7800
const A = room("a", 0, 0, 5000, 8000);
const B = room("b", 5000, 0, 5000, 8000);
const HALVES = A + B;
const QUARTERS =
  room("a", 0, 0, 5000, 4000) +
  room("b", 5000, 0, 5000, 4000) +
  room("c", 0, 4000, 5000, 4000) +
  room("d", 5000, 4000, 5000, 4000);
const CROSSING = wall("x", "(5000,0) (5000,8000)");
const HALF = 37.44; // 4800 x 7800
const BOTH = 74.88;
const NONE = "no-closed-exterior-ring";

describe("one enclosure", () => {
  it("with rooms is its whole floor, partitions and floor no room covers included", () => {
    expect(gia(SHELL + HALVES)).toBe(WHOLE);
    expect(gia(SHELL + HALVES + wall("p", "(5000,0) (5000,8000)", 100, "partition"))).toBe(WHOLE);
    expect(gia(SHELL + room("a", 0, 0, 2000, 2000))).toBe(WHOLE);
  });

  it("stands beside another with no room, which adds nothing", () => {
    const ring = wall("t", "(20000,0) (24000,0) (24000,4000) (20000,4000) close");
    expect(gia(SHELL + HALVES + ring)).toBe(WHOLE);
    expect(gia(SHELL + HALVES + ring + room("t1", 20000, 0, 4000, 4000))).toBe(90.88); // and 3800 x 3800
  });

  it("a small circle of curved exterior wall beside the flat adds nothing until a room stands in it", () => {
    const circle = wall("t", "(20000,0) arc (22000,0) radius 1000 cw arc (20000,0) radius 1000 cw");
    expect(gia(SHELL + HALVES + circle)).toBe(WHOLE);
    const round = `  room id=r circle at (21000,0) radius 1000 label "Store"\n`;
    expect(gia(SHELL + HALVES + circle + round)).toBe(m2(9800 * 7800 + Math.PI * 900 ** 2));
  });

  it("a curved shell is exact, with a round room or a square one inside it", () => {
    const shell = wall("s", "(0,0) arc (10000,0) radius 5000 cw arc (0,0) radius 5000 cw");
    const floor = m2(Math.PI * 4900 ** 2);
    expect(gia(shell + `  room id=r circle at (5000,0) radius 5000 label "Hall"\n`)).toBe(floor);
    expect(gia(shell + room("a", 2000, -2000, 4000, 4000))).toBe(floor);
  });
});

describe("two flats either side of a party wall", () => {
  it("sum to their inner faces, the party wall counted in neither", () => {
    expect(gia(SHELL + CROSSING + HALVES)).toBe(BOTH);
    expect(omitted(SHELL + CROSSING + HALVES)).toBeUndefined();
  });

  it("a flat beside an empty enclosure is the flat's floor only", () => {
    expect(gia(SHELL + CROSSING + A)).toBe(HALF);
    expect(gia(SHELL + CROSSING + B)).toBe(HALF);
  });

  it("a side open to the sky holds no indoor room", () => {
    expect(gia(SHELL + CROSSING + A + room("b", 5000, 0, 5000, 8000, "Terrace"))).toBe(HALF);
  });

  // The band of a wall curved to radius 6000 between the shell's inner faces, 3900 either side of its middle.
  const segment = (r: number) => 3900 * Math.sqrt(r ** 2 - 3900 ** 2) + r ** 2 * Math.asin(3900 / r);
  it.each([
    ["a door in the party wall", `${CROSSING}  door on x at 3000 width 900\n`, HALVES, BOTH],
    ["a thicker party wall", wall("x", "(5000,0) (5000,8000)", 350), HALVES, 73.71],
    ["a thinner party wall", wall("x", "(5000,0) (5000,8000)", 100), HALVES, 75.66],
    [
      "an angled party wall",
      wall("x", "(4000,0) (6000,8000)"),
      HALVES,
      m2(9800 * 7800 - 200 * Math.hypot(1, 0.25) * 7800),
    ],
    [
      "a curved party wall",
      wall("x", "(5000,0) arc (5000,8000) radius 6000"),
      HALVES,
      m2(9800 * 7800 - (segment(6100) - segment(5900))),
    ],
    ["a party wall whose ends stop at the shell's faces", wall("x", "(5000,100) (5000,7900)"), HALVES, BOTH],
    [
      "two party walls",
      CROSSING + wall("y", "(7500,0) (7500,8000)"),
      A + room("b", 5000, 0, 2500, 8000) + room("c", 7500, 0, 2500, 8000),
      73.32,
    ],
    ["two walls built side by side", CROSSING + wall("y", "(5200,0) (5200,8000)"), HALVES, 73.32],
    [
      "a T inside the shell",
      CROSSING + wall("y", "(5000,4000) (10000,4000)"),
      A + room("b", 5000, 0, 5000, 4000) + room("c", 5000, 4000, 5000, 4000),
      73.92,
    ],
    ["a cross of two walls", CROSSING + wall("y", "(0,4000) (10000,4000)"), QUARTERS, 72.96],
    [
      "a cross with a room in one quarter",
      CROSSING + wall("y", "(0,4000) (10000,4000)"),
      room("a", 0, 0, 5000, 4000),
      18.24,
    ],
    ["a bent wall between two sides", wall("x", "(5000,0) (5000,4000) (10000,4000)"), QUARTERS, 74.68],
    ["a wall that carries on outside the shell", wall("x", "(5000,-2000) (5000,8000)"), HALVES, BOTH],
  ])("%s", (_, walls, rooms, figure) => {
    expect(gia(SHELL + walls + rooms)).toBe(figure);
  });

  it("the shell as separate walls, or one wall that runs round and then across", () => {
    const four =
      wall("n", "(0,0) (10000,0)") +
      wall("e", "(10000,0) (10000,8000)") +
      wall("f", "(10000,8000) (0,8000)") +
      wall("w", "(0,8000) (0,0)");
    expect(gia(four + CROSSING + HALVES)).toBe(BOTH);
    const one = wall("s", "(5000,0) (0,0) (0,8000) (10000,8000) (10000,0) (5000,0) (5000,8000)");
    expect(gia(one + HALVES)).toBe(BOTH);
  });

  it("an L-shaped shell, its two wings parted by a wall of their own or by an outer wall running on", () => {
    const rooms = room("a", 0, 0, 10000, 4000) + room("b", 6000, 4000, 4000, 4000);
    const ring = wall("s", "(0,0) (10000,0) (10000,8000) (6000,8000) (6000,4000) (0,4000) close");
    expect(gia(ring + rooms)).toBe(52.44); // 9800 x 3800 + 3800 x 4000
    const parted = 51.68; // 9800 x 3800 + 3800 x 3800
    expect(gia(ring + wall("x", "(6000,4000) (10000,4000)") + rooms)).toBe(parted);
    const runningOn =
      wall("s", "(0,4000) (0,0) (10000,0) (10000,8000) (6000,8000) (6000,4000)") + wall("x", "(0,4000) (10000,4000)");
    expect(gia(runningOn + rooms)).toBe(parted);
  });

  it("a terrace of closed rings that share their sides", () => {
    const house = (k: number) => {
      const [x, to] = [4000 * k, 4000 * k + 4000];
      return wall(`h${k}`, `(${x},0) (${to},0) (${to},8000) (${x},8000) close`) + room(`r${k}`, x, 0, 4000, 8000);
    };
    expect(gia(house(0) + house(1) + house(2))).toBe(88.92); // three of 3800 x 7800
  });

  it("two rings that touch at a corner", () => {
    const rings =
      wall("s", "(0,0) (4000,0) (4000,4000) (0,4000) close") +
      wall("t", "(4000,4000) (8000,4000) (8000,8000) (4000,8000) close");
    const a = room("a", 0, 0, 4000, 4000);
    expect(gia(rings + a + room("b", 4000, 4000, 4000, 4000))).toBe(28.88); // twice 3800 x 3800
    expect(gia(rings + a)).toBe(14.44);
  });

  it("a round shell parted down the middle", () => {
    const shell = wall("s", "(0,0) arc (10000,0) radius 5000 cw arc (0,0) radius 5000 cw");
    const across = wall("x", "(5000,-5000) (5000,5000)");
    // Half the circle inside the shell's face, less the half of the wall that stands in it.
    const half =
      Math.PI * 4900 ** 2 * 0.5 - (100 * Math.sqrt(4900 ** 2 - 100 ** 2) + 4900 ** 2 * Math.asin(100 / 4900));
    const west = room("a", 1500, -3000, 3500, 6000);
    expect(gia(shell + across + west)).toBe(m2(half));
    expect(gia(shell + across + west + room("b", 5000, -3000, 3500, 6000))).toBe(m2(2 * half));
  });

  it("does not depend on the walls' or the rooms' order, or the walls' direction", () => {
    const back = wall("x", "(5000,8000) (5000,0)");
    const shellBack = wall("s", "(0,8000) (10000,8000) (10000,0) (0,0) close");
    for (const walls of [CROSSING + SHELL, SHELL + back, back + shellBack]) {
      expect(gia(walls + HALVES)).toBe(BOTH);
      expect(gia(B + walls + A)).toBe(BOTH);
      expect(gia(walls + A)).toBe(HALF);
    }
  });
});

describe("a room stands on a floor when half of the smaller of the two overlaps", () => {
  it("a room that pokes a little over the next enclosure's floor does not stand there", () => {
    expect(gia(SHELL + CROSSING + room("a", 0, 0, 5400, 8000))).toBe(HALF);
  });

  it("a small room in a large enclosure stands there", () => {
    expect(gia(SHELL + CROSSING + A + room("b", 5000, 0, 1500, 1500))).toBe(BOTH);
  });

  it("a room partly in the shell stands there when most of it does", () => {
    expect(gia(SHELL + room("a", 7000, 0, 4000, 4000))).toBe(WHOLE); // 2900 x 3900 of 4000 x 4000
    expect(omitted(SHELL + room("a", 8500, 0, 4000, 4000))).toBe(NONE); // 1400 x 3900
  });

  it("a room much larger than the enclosure stands there when it covers it", () => {
    const core = wall("s", "(0,0) (2000,0) (2000,2000) (0,2000) close");
    expect(gia(core + room("a", -5000, -5000, 12000, 12000))).toBe(3.24);
  });

  it("one room over two enclosures stands on both when it covers both", () => {
    expect(gia(SHELL + CROSSING + room("a", 0, 0, 10000, 8000))).toBe(BOTH);
  });

  it("a room that is not a rectangle is read by its shape, not its box", () => {
    // An L round the east half: its box covers that half, its floor only the strip above it.
    const el = `  room id=a polygon (0,0) (5000,0) (5000,7000) (10000,7000) (10000,8000) (0,8000) label "Hall"\n`;
    expect(gia(SHELL + CROSSING + el)).toBe(HALF);
  });

  it("the room that stands there may be any of them", () => {
    const strays = [0, 1, 2, 3].map((k) => room(`a${k}`, 0, 2000 * k, 5300, 2000)).join("");
    expect(gia(SHELL + CROSSING + strays)).toBe(HALF);
    expect(gia(SHELL + CROSSING + strays + room("b", 8000, 6000, 1000, 1000))).toBe(BOTH);
  });

  it("no enclosure holds a room", () => {
    expect(omitted(SHELL + room("a", 20000, 0, 4000, 4000))).toBe(NONE);
    expect(omitted(SHELL + CROSSING + room("a", 20000, 0, 4000, 4000))).toBe(NONE);
  });
});

describe("rings inside an enclosure", () => {
  const COURT = wall("c", "(6500,2000) (8500,2000) (8500,5000) (6500,5000) close");

  it("a courtyard ring standing free is not floor", () => {
    expect(gia(SHELL + COURT + HALVES)).toBe(69.4); // less 2200 x 3200
    expect(gia(SHELL + CROSSING + COURT + HALVES)).toBe(67.84);
    expect(gia(SHELL + CROSSING + COURT + A)).toBe(HALF);
  });

  it("a court joined to the shell by a wall is an enclosure with no room", () => {
    const court = wall("c", "(6000,2000) (8500,2000) (8500,5000) (6000,5000) close");
    const tie = wall("x", "(0,3000) (6000,3000)");
    // Less the ring to its outer face, 2700 x 3200, and the wall, 5800 x 200.
    expect(gia(SHELL + court + tie + room("a", 0, 0, 6000, 8000))).toBe(66.64);
  });

  it("a pavilion in the court is refused where the floor round it counts, and ignored where it does not", () => {
    const court = wall("c", "(5500,1000) (9500,1000) (9500,7000) (5500,7000) close");
    const pavilion = wall("p", "(6500,3000) (8500,3000) (8500,5000) (6500,5000) close");
    const nested = "nested-exterior-rings";
    expect(omitted(SHELL + CROSSING + court + pavilion + HALVES)).toBe(nested);
    expect(gia(SHELL + CROSSING + court + pavilion + A)).toBe(HALF);
    expect(omitted(SHELL + court + pavilion)).toBe(nested);
    expect(omitted(SHELL + court + pavilion + room("a", 20000, 0, 4000, 4000))).toBe(nested);
  });

  it("a house inside a closed boundary wall does not make the ground round it floor", () => {
    const house = wall("h", "(3000,2000) (8000,2000) (8000,6000) (3000,6000) close");
    expect(omitted(SHELL + house + room("a", 3000, 2000, 5000, 4000))).toBe(NONE);
  });
});

describe("a storey with no indoor room is read from its walls alone", () => {
  const terrace = room("a", 0, 0, 10000, 8000, "Terrace");

  it.each([
    ["no room", ""],
    ["rooms open to the sky only", terrace],
  ])("%s", (_, rooms) => {
    expect(gia(SHELL + rooms)).toBe(WHOLE);
    expect(omitted(SHELL + CROSSING + rooms)).toBe("exterior-ring-subdivided");
  });
});

describe("walls that divide nothing stand on no floor", () => {
  it("a wall joined to the shell at one end", () => {
    expect(gia(SHELL + wall("x", "(5000,0) (5000,5000)") + HALVES)).toBe(75.46); // less 200 x 4900
    expect(gia(SHELL + wall("x", "(5000,0) (5000,5000)"))).toBe(75.46);
  });

  it("a wall standing free inside the shell", () => {
    expect(gia(SHELL + wall("x", "(5000,2000) (5000,5000)") + HALVES)).toBe(75.84); // less 200 x 3000
  });
});

describe("several storeys", () => {
  it("each storey counts its own enclosures by its own rooms, and the building sums them", () => {
    const s = summary(
      `level 0 {\n${SHELL}${CROSSING}${HALVES}}\n` +
        `level 1 {\n${SHELL.replace("id=s", "id=s1")}${CROSSING.replace("id=x", "id=x1")}${room("a1", 0, 0, 5000, 8000)}}`,
    );
    expect(s.levels?.map((l) => l.totals.gross_internal_area_m2)).toEqual([BOTH, HALF]);
    expect(s.totals.gross_internal_area_all_levels_m2).toBe(112.32);
  });
});
