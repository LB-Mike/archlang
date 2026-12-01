/**
 * `src/geometry/wall-ends.ts` — separate walls whose ends meet are cut along each other's faces
 * instead of square-capped.
 *
 * Each case joins a small wall set through `joinWallSet` (the one path the drawing, gross area
 * and wall faces share) and checks the OUTLINE: where its corners are, and that nothing pokes
 * past a face it should stop at. Exact positions are derived from the geometry, never retyped.
 */

import { describe, expect, it } from "vitest";
import type { Point } from "../src/ast.js";
import { tessellateLoop } from "../src/geometry/band.js";
import { JUNCTION_TOL_MM, wallEndCuts } from "../src/geometry/wall-ends.js";
import { joinWallSet, type JoinableWall } from "../src/wall-lowering.js";

const wall = (thickness: number, ...points: Point[]): JoinableWall => ({
  thickness,
  points,
  closed: false,
  material: "poche",
  hatchScale: 1,
  hatchAngle: 0,
  openings: [],
});

/** Every outline vertex of the joined set. */
function outline(walls: JoinableWall[]): Point[] {
  const j = joinWallSet(walls, []);
  expect(j).not.toBeNull();
  return j!.result.outline.flatMap(tessellateLoop);
}

const has = (pts: Point[], p: Point, tol = 1e-6) => pts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) <= tol);

describe("wall ends at a junction", () => {
  it("leaves a right-angled L of equal walls exactly as square caps drew it", () => {
    const pts = outline([
      wall(100, { x: 0, y: 0 }, { x: 1000, y: 0 }),
      wall(100, { x: 1000, y: 0 }, { x: 1000, y: 1000 }),
    ]);
    expect(has(pts, { x: 1050, y: -50 })).toBe(true);
    expect(has(pts, { x: 950, y: 50 })).toBe(true);
    expect(pts).toHaveLength(6);
  });

  it("mitres an obtuse corner of two separate walls (no notch)", () => {
    const c = Math.cos(Math.PI / 3),
      s = Math.sin(Math.PI / 3);
    const A = { x: 0, y: 0 },
      V = { x: 2000, y: 0 },
      B = { x: 2000 + 2000 * c, y: 2000 * s };
    const pts = outline([wall(100, A, V), wall(100, V, B)]);
    // The 120° corner's mitre points: on the bisector of the two directions out of V,
    // h / sin(60°) either side of it.
    const h = 50,
      dist = h / Math.sin(Math.PI / 3);
    const dA = { x: -1, y: 0 },
      dB = { x: c, y: s };
    const l = Math.hypot(dA.x + dB.x, dA.y + dB.y);
    const bis = { x: (dA.x + dB.x) / l, y: (dA.y + dB.y) / l };
    expect(has(pts, { x: V.x - bis.x * dist, y: V.y - bis.y * dist }, 1e-6)).toBe(true);
    expect(has(pts, { x: V.x + bis.x * dist, y: V.y + bis.y * dist }, 1e-6)).toBe(true);
    // One loop of six corners: two square far ends and the two mitre points.
    expect(pts).toHaveLength(6);
  });

  it("matches the same corner drawn as one polyline", () => {
    const A = { x: 0, y: 0 },
      V = { x: 2000, y: 0 },
      B = { x: 3000, y: 1732 };
    const two = outline([wall(100, A, V), wall(100, V, B)]);
    const one = outline([wall(100, A, V, B)]);
    expect(two).toHaveLength(one.length);
    for (const p of one) expect(has(two, p, 1e-6)).toBe(true);
  });

  it("stops an angled T at the near face of the wall it meets", () => {
    const pts = outline([
      wall(100, { x: 0, y: 0 }, { x: 3000, y: 0 }),
      wall(100, { x: 1500, y: 0 }, { x: 2500, y: 1732 }),
    ]);
    // Nothing on the far side of the through wall but its own face.
    expect(pts.filter((p) => p.y < -50 - 1e-6)).toEqual([]);
    for (const p of pts.filter((q) => q.y < 0)) expect(p.y).toBeCloseTo(-50, 9);
  });

  it("meets two thicknesses face to face at a right angle (no proud cap)", () => {
    const pts = outline([
      wall(600, { x: 0, y: 0 }, { x: 3000, y: 0 }),
      wall(325, { x: 3000, y: 0 }, { x: 3000, y: 1500 }),
    ]);
    expect(has(pts, { x: 3162.5, y: -300 })).toBe(true);
    expect(pts.some((p) => p.x > 3162.5 + 1e-6)).toBe(false);
  });

  it("mitres an acute corner to a point, as one bent wall would", () => {
    const V = { x: 0, y: 0 };
    const A = { x: 2000, y: 0 };
    const B = { x: 2000 * Math.cos(Math.PI / 6), y: 2000 * Math.sin(Math.PI / 6) };
    const two = outline([wall(100, V, A), wall(100, V, B)]);
    const one = outline([wall(100, A, V, B)]);
    // The outer point, h / sin(15°) from V along the bisector, inside the mitre limit (4h).
    const tip = 50 / Math.sin(Math.PI / 12);
    expect(tip).toBeLessThan(4 * 50);
    const bis = { x: -Math.cos(Math.PI / 12), y: -Math.sin(Math.PI / 12) };
    expect(has(two, { x: bis.x * tip, y: bis.y * tip }, 1e-6)).toBe(true);
    expect(two).toHaveLength(one.length);
    for (const p of one) expect(has(two, p, 1e-6)).toBe(true);
  });

  it("bevels the outside of a corner too sharp for the mitre limit", () => {
    const V = { x: 0, y: 0 };
    const a = Math.PI / 9; // 20°: the point would be h / sin(10°) ≈ 5.8h away
    const pts = outline([
      wall(100, V, { x: 2000, y: 0 }),
      wall(100, V, { x: 2000 * Math.cos(a), y: 2000 * Math.sin(a) }),
    ]);
    for (const p of pts) expect(Math.hypot(p.x, p.y) <= Math.max(2000 + 50, 4 * 50) + 1e-6 || p.x > 0).toBe(true);
    expect(pts.every((p) => p.x >= -50 - 1e-6)).toBe(true);
  });

  it("counts an end within the tolerance of a centreline as a T", () => {
    const cuts = wallEndCuts([
      wall(100, { x: 0, y: 0 }, { x: 3000, y: 0 }),
      wall(100, { x: 1500, y: JUNCTION_TOL_MM / 2 }, { x: 1500, y: 1000 }),
    ]);
    expect(cuts[0]?.start).toHaveLength(2); // its free ends are only cut flush (see below)
    expect(cuts[1]?.start).toHaveLength(3); // the T: + face, V, − face
    expect(cuts[1]?.end).toHaveLength(2);
  });

  it("stops a free end flush at its end point, not a square cap past it", () => {
    const pts = outline([wall(100, { x: 0, y: 0 }, { x: 1000, y: 0 })]);
    for (const p of [{ x: 0, y: 50 }, { x: 0, y: -50 }, { x: 1000, y: 50 }, { x: 1000, y: -50 }]) expect(has(pts, p)).toBe(true);
    expect(Math.min(...pts.map((p) => p.x))).toBeCloseTo(0, 9);
    expect(Math.max(...pts.map((p) => p.x))).toBeCloseTo(1000, 9);
    // A wall drawn to stop at another wall's face stops there, not h inside it.
    const t = outline([
      wall(100, { x: 0, y: 0 }, { x: 2000, y: 0 }),
      wall(100, { x: 1000, y: 50 }, { x: 1000, y: 1000 }),
    ]);
    expect(Math.max(...t.map((p) => p.y))).toBeCloseTo(1000, 9);
  });

  it("leaves rings and overlapping walls square-capped", () => {
    const cuts = wallEndCuts([
      wall(100, { x: 0, y: 0 }, { x: 1000, y: 0 }),
      wall(100, { x: 0, y: 0 }, { x: 500, y: 0 }),
      {
        thickness: 100,
        points: [
          { x: 5000, y: 0 },
          { x: 6000, y: 0 },
          { x: 6000, y: 1000 },
        ],
        closed: true,
      },
    ]);
    // The two overlapping walls are not cut where they overlap (their far ends are free: flush).
    expect(cuts[0]?.start).toBeUndefined();
    expect(cuts[1]?.start).toBeUndefined();
    expect(cuts[2]).toBeUndefined();
  });

  it("does not depend on the order the walls are given in", () => {
    const ws = [
      wall(100, { x: 0, y: 0 }, { x: 3000, y: 0 }),
      wall(100, { x: 3000, y: 0 }, { x: 4500, y: 2600 }),
      wall(100, { x: 1500, y: 0 }, { x: 2500, y: 1732 }),
    ];
    const a = outline(ws);
    const b = outline([ws[2]!, ws[0]!, ws[1]!]);
    expect(b).toHaveLength(a.length);
    for (const p of a) expect(has(b, p, 1e-6)).toBe(true);
  });
});
