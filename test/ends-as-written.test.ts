/**
 * `endsAsWritten` (`src/geometry/free-ends.ts`): the drawing stops every wall end on the point it is written to,
 * unless another wall's end or line is there to join. Figures are the written coordinates and half thicknesses.
 */
import { describe, expect, it } from "vitest";
import { compile, describe as describePlan } from "../src/index.js";

const plan = (...walls: string[]): string =>
  `plan "W" {\n  units mm\n  grid 1\n${walls.map((w) => `  wall ${w}\n`).join("")}}\n`;
/** The corners of every wall loop drawn, as "x,y". */
const corners = (...walls: string[]): string[][] =>
  compile(plan(...walls)).scene!.nodes.flatMap((n) => {
    const p = n.prim as { region?: { x: number; y: number }[][] };
    return (p.region ?? []).map((l) => l.map((q) => `${Math.round(q.x)},${Math.round(q.y)}`));
  });

describe("a wall is drawn to the points it is written to", () => {
  const top = "id=a partition thickness 200 { (0,0) (6000,0) }";

  it.each([100, 300, 500])("a gap shows beside a %i mm wall, and between two ends in line", (t) => {
    for (const gap of [2, t / 4, t / 2]) {
      const stem = corners(top, `id=b partition thickness ${t} { (3000,${100 + gap}) (3000,3000) }`);
      expect(stem).toHaveLength(2);
      expect(stem.flat()).toContain(`${3000 - t / 2},${100 + gap}`);
      const line = corners(
        `id=a partition thickness ${t} { (0,0) (3000,0) }`,
        `id=b partition thickness ${t} { (${3000 + gap},0) (6000,0) }`,
      );
      expect(line).toHaveLength(2);
      expect(line.flat()).toEqual(expect.arrayContaining([`3000,${t / 2}`, `${3000 + gap},${t / 2}`]));
    }
  });

  it("a thick wall on a thin one's face does not come out of its far side", () => {
    for (const y of [40, 50]) {
      const drawn = corners(
        "id=a partition thickness 100 { (0,0) (6000,0) }",
        `id=b partition thickness 500 { (3000,${y}) (3000,3000) }`,
      );
      expect(drawn).toHaveLength(1);
      expect(Math.min(...drawn.flat().map((c) => Number(c.split(",")[1])))).toBe(-50);
    }
  });

  it("walls that meet still join: on a face, on a centreline, end to end, and on a curve", () => {
    for (const b of ["(3000,100) (3000,3000)", "(3000,0) (3000,3000)", "(6000,0) (6000,3000)", "(6000,0) (9000,0)"])
      expect(corners(top, `id=b partition thickness 200 { ${b} }`), b).toHaveLength(1);
    const bow = "id=c partition thickness 200 { (0,0) arc (4000,0) radius 2000 }";
    // The half circle stands on one side only: there a wall joins it, on the other it stands alone.
    for (const y of [1900, 2000]) {
      const pieces = [1, -1].map(
        (s) => corners(bow, `id=b partition thickness 200 { (2000,${s * y}) (2000,${s * 5000}) }`).length,
      );
      expect(pieces.sort(), `${y}`).toEqual([1, 2]);
    }
  });

  it("a new wall meets an existing one on its face, and in line on the point they share", () => {
    const old = "id=a partition thickness 100 { (0,0) (3000,0) }";
    expect(corners(old, "id=b partition thickness 100 status new { (1500,0) (1500,2000) }").flat()).toContain(
      "1450,50",
    );
    const line = corners(old, "id=b partition thickness 100 status new { (3000,0) (6000,0) }").flat();
    expect(line.filter((c) => c === "3000,50")).toHaveLength(2);
  });

  it("the gross area still reads a small gap in the shell as closed", () => {
    const shell = (y: number): string =>
      plan(
        "id=a exterior thickness 200 { (0,3000) (0,0) (8000,0) (8000,6000) (0,6000) }",
        `id=b exterior thickness 200 { (0,3000) (0,${y}) }`,
      );
    const gia = (y: number) => describePlan(shell(y)).totals.gross_internal_area_m2;
    expect(gia(5850)).toBeCloseTo(7.8 * 5.8, 6);
    expect(gia(5850)).toBe(gia(6000));
  });
});
