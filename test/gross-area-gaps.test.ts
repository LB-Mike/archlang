/**
 * `src/analyze/gross-area.ts` — a small gap in the shell does not lose the gross internal area.
 *
 * A free wall end keeps its square cap (half a thickness past its end point) where the cap touches a
 * wall, and stops flush otherwise (`src/geometry/free-ends.ts`). So a gap the caps close is closed in the
 * drawing, and the figure reads the ring as the drawing has it.
 */

import { describe, expect, it } from "vitest";
import { compile, describe as describePlan } from "../src/index.js";

const plan = (body: string) => `plan "g" {\n  units mm\n  grid 1\n${body}\n}`;
const gia = (body: string) => describePlan(plan(body)).totals?.gross_internal_area_m2;
const omitted = (body: string) => describePlan(plan(body)).totals?.gross_internal_area_omitted;

const T = 200;
const W = 8000;
const D = 6000;
/** An 8 x 6 m shell of 200 mm walls whose left side is broken by `gap` mm at y = 3000. */
const inLine = (
  gap: number,
  extra = "",
) => `  wall id=a exterior thickness ${T} { (0,0) (${W},0) (${W},${D}) (0,${D}) (0,${3000 + gap}) }
  wall id=b exterior thickness ${T} { (0,3000) (0,0) }${extra}`;
/** The same shell, its corner at the origin open: both ends stop `gap` mm short of it. */
const corner = (gap: number) =>
  `  wall id=a exterior thickness ${T} { (${gap},0) (${W},0) (${W},${D}) (0,${D}) (0,${gap}) }`;
const CLOSED = ((W - T) * (D - T)) / 1e6;

describe("gross internal area across a gap in the shell", () => {
  it.each([0, 1, 50, 100, 199])("an in-line gap of %i mm reads as closed", (gap) => {
    expect(gia(inLine(gap))).toBeCloseTo(CLOSED, 6);
  });

  it.each([1, 50, 100])("a corner both walls stop %i mm short of reads as closed", (gap) => {
    expect(gia(corner(gap))).toBeCloseTo(CLOSED, 6);
  });

  it("an end stopping short of another wall's face reads as closed", () => {
    // b runs up the left side and stops 50 mm short of the top wall's face.
    const body = `  wall id=a exterior thickness ${T} { (-1000,0) (${W},0) (${W},${D}) (0,${D}) (0,3000) }
  wall id=b exterior thickness ${T} { (0,3000) (0,150) }`;
    expect(gia(body)).toBeCloseTo(CLOSED, 6);
  });

  it("a gap wider than the caps leaves the shell open, and says why there is no figure", () => {
    expect(gia(inLine(1000))).toBeUndefined();
    expect(omitted(inLine(1000))).toBe("no-closed-exterior-ring");
  });

  it("the drawing closes a gap the caps reach across, and keeps a wider one", () => {
    const outline = (gap: number) => compile(plan(inLine(gap))).svg;
    expect(outline(50)).not.toContain("3050");
    expect(outline(1000)).toContain("4000");
  });

  it("a wing wall stopping short of the far side does not split a closed shell", () => {
    const shell = `  wall id=s exterior thickness ${T} { (0,0) (${W},0) (${W},${D}) (0,${D}) close }`;
    const wing = `\n  wall id=w exterior thickness ${T} { (4000,0) (4000,${D - T / 2 - 150}) }`;
    const wingArea = (T * (D - T - 150)) / 1e6;
    expect(gia(shell + wing)).toBeCloseTo(CLOSED - wingArea, 2);
  });

  it("a second building's gap is bridged beside a closed one", () => {
    const other = `\n  wall id=c exterior thickness ${T} { (20000,0) (28000,0) (28000,${D}) (20000,${D}) close }`;
    expect(gia(inLine(50, other))).toBeCloseTo(2 * CLOSED, 6);
  });

  it("reads the same with rooms in the shell, and a party wall up to its far side divides the floor", () => {
    const room = (id: string, x: number) => `\n  room id=${id} at (${x},0) size 4000x${D} label "Room ${id}"`;
    const rooms = room("r1", 0) + room("r2", 4000);
    const party = (to: number) => `\n  wall id=x exterior thickness ${T} { (4000,0) (4000,${to}) }`;
    expect(gia(inLine(50, rooms))).toBeCloseTo(CLOSED, 6);
    expect(gia(inLine(0, party(D) + rooms))).toBeCloseTo(CLOSED - (T * (D - T)) / 1e6, 6);
    // 50 mm short of the far wall's face its cap reaches it, so it still divides; 150 mm short it does not.
    expect(gia(inLine(0, party(D - T / 2 - 50) + rooms))).toBeCloseTo(CLOSED - (T * (D - T)) / 1e6, 2);
    const short = D - T / 2 - 150;
    expect(gia(inLine(0, party(short) + rooms))).toBeCloseTo(CLOSED - (T * (short - T / 2)) / 1e6, 2);
  });
});
