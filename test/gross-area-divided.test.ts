/**
 * `src/analyze/gross-area.ts` — exterior walls that divide a shell.
 *
 * Where indoor rooms stand on every side of the dividing walls, the plan says each side is floor: the
 * outer ring is the shell, and what is joined inside it counts as a partition does. Where a side holds
 * no indoor room (a court, a terrace, nothing drawn), the figure is still refused.
 */

import { describe, expect, it } from "vitest";
import { describe as describePlan } from "../src/index.js";

const totals = (body: string) => describePlan(`plan "g" {\n  units mm\n  grid 1\n${body}\n}`).totals;
const gia = (body: string) => totals(body).gross_internal_area_m2;
const omitted = (body: string) => totals(body).gross_internal_area_omitted;

const wall = (id: string, pts: string, thickness = 200) =>
  `  wall id=${id} exterior thickness ${thickness} { ${pts} }\n`;
const room = (id: string, x: number, y: number, w: number, d: number, label = `Room ${id}`) =>
  `  room id=${id} at (${x},${y}) size ${w}x${d} label "${label}"\n`;

/** 10 x 8 m on centrelines, 200 mm walls. */
const SHELL = wall("s", "(0,0) (10000,0) (10000,8000) (0,8000) close");
const WHOLE = 76.44; // 9800 x 7800
const HALVES = room("a", 0, 0, 5000, 8000) + room("b", 5000, 0, 5000, 8000);
const QUARTERS =
  room("a", 0, 0, 5000, 4000) +
  room("b", 5000, 0, 5000, 4000) +
  room("c", 0, 4000, 5000, 4000) +
  room("d", 5000, 4000, 5000, 4000);
const CROSSING = wall("x", "(5000,0) (5000,8000)");

describe("a shell its exterior walls divide, with a room on every side", () => {
  it("is the whole floor inside the outer ring: the same as with a partition there", () => {
    expect(gia(SHELL + HALVES)).toBe(WHOLE);
    expect(gia(SHELL + CROSSING + HALVES)).toBe(WHOLE);
    expect(omitted(SHELL + CROSSING + HALVES)).toBeUndefined();
  });

  it.each([
    ["a door in the crossing wall", `${CROSSING}  door on x at 3000 width 900\n`, HALVES],
    ["a thicker crossing wall", wall("x", "(5000,0) (5000,8000)", 350), HALVES],
    ["an angled crossing wall", wall("x", "(4000,0) (6000,8000)"), HALVES],
    ["a curved crossing wall", wall("x", "(5000,0) arc (5000,8000) radius 6000"), HALVES],
    ["a crossing wall whose ends stop at the shell's faces", wall("x", "(5000,100) (5000,7900)"), HALVES],
    [
      "two crossing walls",
      CROSSING + wall("y", "(7500,0) (7500,8000)"),
      room("a", 0, 0, 5000, 8000) + room("b", 5000, 0, 2500, 8000) + room("c", 7500, 0, 2500, 8000),
    ],
    ["two walls built side by side", CROSSING + wall("y", "(5200,0) (5200,8000)"), HALVES],
    [
      "a T inside the shell",
      CROSSING + wall("y", "(5000,4000) (10000,4000)"),
      room("a", 0, 0, 5000, 8000) + room("b", 5000, 0, 5000, 4000) + room("c", 5000, 4000, 5000, 4000),
    ],
    ["a cross of two walls", CROSSING + wall("y", "(0,4000) (10000,4000)"), QUARTERS],
    [
      "a cross whose arms miss each other by 50 mm",
      CROSSING + wall("y", "(0,4000) (5000,4000)") + wall("z", "(5000,4050) (10000,4050)"),
      QUARTERS,
    ],
    ["a bent wall between two sides", wall("x", "(5000,0) (5000,4000) (10000,4000)"), QUARTERS],
    ["a wall that carries on outside the shell", wall("x", "(5000,-2000) (5000,8000)"), HALVES],
  ])("%s", (_, walls, rooms) => {
    expect(gia(SHELL + walls + rooms)).toBe(WHOLE);
  });

  it("the shell as separate walls, or one wall that runs round and then across", () => {
    const four =
      wall("n", "(0,0) (10000,0)") +
      wall("e", "(10000,0) (10000,8000)") +
      wall("f", "(10000,8000) (0,8000)") +
      wall("w", "(0,8000) (0,0)");
    expect(gia(four + CROSSING + HALVES)).toBe(WHOLE);
    const one = wall("s", "(5000,0) (0,0) (0,8000) (10000,8000) (10000,0) (5000,0) (5000,8000)");
    expect(gia(one + HALVES)).toBe(WHOLE);
  });

  it("an L-shaped shell, its two wings parted by a wall of their own or by an outer wall running on", () => {
    const rooms = room("a", 0, 0, 10000, 4000) + room("b", 6000, 4000, 4000, 4000);
    const L = 52.44; // 9800 x 3800 + 3800 x 4000
    const ring = wall("s", "(0,0) (10000,0) (10000,8000) (6000,8000) (6000,4000) (0,4000) close");
    expect(gia(ring + rooms)).toBe(L);
    expect(gia(ring + wall("x", "(6000,4000) (10000,4000)") + rooms)).toBe(L);
    const runningOn =
      wall("s", "(0,4000) (0,0) (10000,0) (10000,8000) (6000,8000) (6000,4000)") + wall("x", "(0,4000) (10000,4000)");
    expect(gia(runningOn + rooms)).toBe(L);
  });

  it("a terrace of closed rings that share their sides", () => {
    const house = (k: number) => {
      const [x, to] = [4000 * k, 4000 * k + 4000];
      return wall(`h${k}`, `(${x},0) (${to},0) (${to},8000) (${x},8000) close`) + room(`r${k}`, x, 0, 4000, 8000);
    };
    expect(gia(house(0) + house(1) + house(2))).toBe(92.04); // 11800 x 7800
  });

  it("two rings that touch at a corner are two buildings", () => {
    const body =
      wall("s", "(0,0) (4000,0) (4000,4000) (0,4000) close") +
      wall("t", "(4000,4000) (8000,4000) (8000,8000) (4000,8000) close") +
      room("a", 0, 0, 4000, 4000) +
      room("b", 4000, 4000, 4000, 4000);
    expect(gia(body)).toBe(28.88); // twice 3800 x 3800
  });

  it("a separate building beside it adds its own floor", () => {
    const other = wall("t", "(20000,0) (24000,0) (24000,4000) (20000,4000) close");
    expect(gia(SHELL + CROSSING + HALVES + other)).toBe(90.88); // and 3800 x 3800
  });

  it("a courtyard ring standing free on one side is still not floor", () => {
    const court = wall("c", "(6500,2000) (8500,2000) (8500,5000) (6500,5000) close");
    expect(gia(SHELL + court + HALVES)).toBe(69.4); // less 2200 x 3200
    expect(gia(SHELL + CROSSING + court + HALVES)).toBe(69.4);
  });

  it("does not depend on the walls' order or direction", () => {
    const back = wall("x", "(5000,8000) (5000,0)");
    const shellBack = wall("s", "(0,8000) (10000,8000) (10000,0) (0,0) close");
    for (const walls of [CROSSING + SHELL, SHELL + back, back + shellBack]) expect(gia(walls + HALVES)).toBe(WHOLE);
  });
});

describe("a divided shell the plan does not call floor on every side", () => {
  const refused = "exterior-ring-subdivided";

  it("a side with no room", () => {
    expect(omitted(SHELL + CROSSING)).toBe(refused);
    expect(omitted(SHELL + CROSSING + room("a", 0, 0, 5000, 8000))).toBe(refused);
  });

  it("a side a room only strays into, or covers less than half of", () => {
    expect(omitted(SHELL + CROSSING + room("a", 0, 0, 5400, 8000))).toBe(refused);
    expect(omitted(SHELL + CROSSING + room("a", 0, 0, 5000, 8000) + room("b", 5000, 0, 5000, 3000))).toBe(refused);
  });

  it("a side open to the sky", () => {
    expect(omitted(SHELL + CROSSING + room("a", 0, 0, 5000, 8000) + room("b", 5000, 0, 5000, 8000, "Terrace"))).toBe(
      refused,
    );
  });

  it("a courtyard ring joined to the shell by a wall", () => {
    const court = wall("c", "(6000,2000) (8500,2000) (8500,5000) (6000,5000) close");
    const tie = wall("x", "(0,3000) (6000,3000)");
    expect(omitted(SHELL + court + tie + room("a", 0, 0, 6000, 8000))).toBe(refused);
  });

  it("a pavilion in the court of a ring inside it", () => {
    const court = wall("c", "(5500,1000) (9500,1000) (9500,7000) (5500,7000) close");
    const pavilion = wall("p", "(6500,3000) (8500,3000) (8500,5000) (6500,5000) close");
    expect(omitted(SHELL + CROSSING + court + pavilion + HALVES)).toBe("nested-exterior-rings");
  });
});

describe("walls that divide nothing are read as they were", () => {
  it("a wall joined to the shell at one end stands on no floor", () => {
    expect(gia(SHELL + wall("x", "(5000,0) (5000,5000)") + HALVES)).toBe(75.46); // less 200 x 4900
    expect(gia(SHELL + wall("x", "(5000,0) (5000,5000)"))).toBe(75.46);
  });

  it("a wall standing free inside the shell", () => {
    expect(gia(SHELL + wall("x", "(5000,2000) (5000,5000)") + HALVES)).toBe(75.84); // less 200 x 3000
  });
});
