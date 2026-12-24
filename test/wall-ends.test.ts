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
import { type Arc, arcFromChord, arcTangentAt } from "../src/geometry/arc.js";
import { edgeEnd, edgeStart, loopArea, loopsContain, tessellateLoop } from "../src/geometry/band.js";
import { reverseArc } from "../src/geometry/intersect.js";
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
    for (const p of [
      { x: 0, y: 50 },
      { x: 0, y: -50 },
      { x: 1000, y: 50 },
      { x: 1000, y: -50 },
    ])
      expect(has(pts, p)).toBe(true);
    expect(Math.min(...pts.map((p) => p.x))).toBeCloseTo(0, 9);
    expect(Math.max(...pts.map((p) => p.x))).toBeCloseTo(1000, 9);
    // A wall drawn to stop at another wall's face stops there, not h inside it.
    const t = outline([
      wall(100, { x: 0, y: 0 }, { x: 2000, y: 0 }),
      wall(100, { x: 1000, y: 50 }, { x: 1000, y: 1000 }),
    ]);
    expect(Math.max(...t.map((p) => p.y))).toBeCloseTo(1000, 9);
  });

  it("leaves rings uncut, and overlapping walls flush at the end they share", () => {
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
    // The two overlapping walls are not cut into each other where they overlap (their far ends are free: flush).
    const flush = [
      { x: 0, y: 50 },
      { x: 0, y: -50 },
    ];
    expect(cuts[0]?.start).toEqual(flush);
    expect(cuts[1]?.start).toEqual(flush);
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

describe("wall ends that meet a curve", () => {
  const V = { x: 0, y: 0 };
  const curve = (thickness: number, a: Point, b: Point, r: number, dir: "cw" | "ccw"): JoinableWall => ({
    ...wall(thickness, a, b),
    arcs: [arcFromChord(a, b, r, dir, false)!],
  });
  /** The same run as one wall. */
  const bent = (thickness: number, points: Point[], arcs: (Arc | undefined)[]): JoinableWall => ({
    ...wall(thickness, ...points),
    arcs,
  });
  const loops = (walls: JoinableWall[]) => joinWallSet(walls, [])!.result.outline;
  const area = (walls: JoinableWall[]) => loops(walls).reduce((n, l) => n + loopArea(l), 0);
  const flipped = (w: JoinableWall): JoinableWall => ({
    ...w,
    points: [...w.points].reverse(),
    ...(w.arcs ? { arcs: [...w.arcs].reverse().map((a) => a && reverseArc(a)) } : {}),
  });
  /** Every order and direction two walls can be written in. */
  const written = ([a, b]: [JoinableWall, JoinableWall]): JoinableWall[][] =>
    [a, flipped(a)].flatMap((p) =>
      [b, flipped(b)].flatMap((q) => [
        [p, q],
        [q, p],
      ]),
    );

  /** Two joined outlines are one: as many edges, the same area, every vertex shared. */
  const same = (two: JoinableWall[], one: JoinableWall[], tol = 0.02): void => {
    expect(loops(two)).toHaveLength(1);
    const verts = (ws: JoinableWall[]) => loops(ws).flatMap((l) => l.map(edgeStart));
    for (const p of verts(two)) expect(has(verts(one), p, tol), `${p.x},${p.y}`).toBe(true);
    expect(Math.abs(area(two) - area(one))).toBeLessThan(100 * tol);
  };

  it("runs a straight wall into a tangent half circle without a nib", () => {
    const far = { x: 0, y: 1160 };
    const end = { x: 616.25, y: 0 };
    const two: [JoinableWall, JoinableWall] = [wall(100, far, V), curve(100, V, end, 308.125, "cw")];
    const one = [bent(100, [far, V, end], [undefined, two[1].arcs![0]!])];
    for (const ws of written(two)) same(ws, one);
    // The nib: the outer face at x = -50 went on past the joint.
    expect(
      outline(two)
        .filter((p) => p.x < -49.99)
        .every((p) => p.y > -0.01),
    ).toBe(true);
  });

  it("meets a curve at an angle, and one curve another, as one wall does", () => {
    for (const thickness of [50, 100, 300]) {
      for (const dir of ["cw", "ccw"] as const) {
        for (let deg = -150; deg <= 150; deg += 15) {
          const th = (deg * Math.PI) / 180;
          const arc = curve(thickness, V, { x: 1500, y: 0 }, 1400, dir);
          const far = { x: -1800 * Math.cos(th), y: -1800 * Math.sin(th) };
          const other = curve(thickness, far, V, 2600, "cw");
          for (const w of [wall(thickness, far, V), other]) {
            const one = bent(thickness, [far, V, { x: 1500, y: 0 }], [w.arcs?.[0], arc.arcs![0]]);
            const turn = Math.abs(area([w, arc]) - area([one]));
            expect(turn, `${thickness} ${dir} ${deg}`).toBeLessThan(2);
          }
        }
      }
    }
  });

  it("joins cleanly where rounding leaves the tangent a little out", () => {
    for (const grid of [1000, 100, 10, 1]) {
      const at = (x: number, y: number): Point => ({ x: Math.round(x * grid) / grid, y: Math.round(y * grid) / grid });
      for (let k = 0; k < 24; k++) {
        const th = 0.1 + (k * Math.PI) / 12;
        const turn = (x: number, y: number) =>
          at(x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th));
        const r = 308.125 + 37 * k;
        const ws = [wall(100, turn(0, 1160), V), curve(100, V, turn(r, -r), r * 1.0001 + 1 / grid, "cw")];
        const out = loops(ws);
        expect(out).toHaveLength(1);
        // No line of the outline but the two far ends and a step no longer than the rounding makes it.
        const steps = out[0]!
          .filter((e) => e.t === "line")
          .map((e) => Math.hypot(edgeEnd(e).x - edgeStart(e).x, edgeEnd(e).y - edgeStart(e).y))
          .filter((n) => n < 99);
        for (const n of steps)
          expect(n === 50 || n < 1.5 / grid || Math.abs(n - 50) < 1e-6, `${grid} ${k} ${n}`).toBe(true);
      }
    }
  });

  it("steps at the joint where a thinner straight wall runs on into a thicker curve", () => {
    const pts = outline([wall(50, { x: 0, y: 1160 }, V), curve(100, V, { x: 616.25, y: 0 }, 308.125, "cw")]);
    for (const x of [-50, -25, 25, 50]) expect(has(pts, { x, y: 0 }, 0.02), `${x}`).toBe(true);
    expect(pts.some((p) => p.y > 1 && Math.abs(p.x) > 25.01 && p.x < 100)).toBe(false);
  });

  it("leaves one clean step where a thinner wall runs on into a curve a hair off its line", () => {
    const at = { x: 1700, y: 1900 };
    const ws: [JoinableWall, JoinableWall] = [
      wall(50, { x: 1700, y: 3600 }, at),
      curve(100, { x: 106.183, y: 1900 }, at, 796.909, "cw"),
    ];
    for (const set of written(ws)) {
      expect(loops(set)).toHaveLength(1);
      expect(loops(set)[0]).toHaveLength(8); // four faces, two ends, two steps
    }
    for (const grid of [1000, 100, 10, 1]) {
      for (let k = 0; k < 40; k++) {
        const th = k * 0.37;
        const p = (x: number, y: number): Point => {
          const q = { x: x * Math.cos(th) - y * Math.sin(th), y: x * Math.sin(th) + y * Math.cos(th) };
          return { x: Math.round(q.x * grid) / grid, y: Math.round(q.y * grid) / grid };
        };
        const r = 400 + 29 * k;
        const [thin, thick] = k % 2 ? [50, 100] : [300, 150];
        const pair = [wall(thin!, p(0, 1700), V), curve(thick!, V, p(2 * r, 0), r + 1 + 1 / grid, "cw")];
        for (const l of loops(pair)) expect(edgeEnd(l[l.length - 1]!), `${grid} ${k}`).toEqual(edgeStart(l[0]!));
        expect(loops(pair), `${grid} ${k}`).toHaveLength(1);
      }
    }
  });

  it("stops a free curved end flush at its end point, square to the curve there", () => {
    const c = curve(100, V, { x: 1000, y: 1000 }, 1000, "cw");
    const [ring] = loops([c]);
    expect(ring).toHaveLength(4); // two faces and two straight ends
    const pts = outline([c]);
    for (const p of [
      { x: 0, y: -50 },
      { x: 0, y: 50 },
      { x: 1050, y: 1000 },
      { x: 950, y: 1000 },
    ])
      expect(has(pts, p, 0.02), `${p.x},${p.y}`).toBe(true);
    expect(Math.min(...pts.map((p) => p.x))).toBeGreaterThan(-0.02);
    expect(Math.max(...pts.map((p) => p.y))).toBeLessThan(1000.02);
  });

  it("stops both free ends of a curve past a half circle flush, the long way round", () => {
    const r = 2000;
    for (const thickness of [100, 600])
      for (const deg of [181, 200, 260, 300, 340]) {
        const sweep = (deg * Math.PI) / 180;
        const b = { x: r * Math.cos(sweep), y: r * Math.sin(sweep) };
        const a = { x: r, y: 0 };
        const c: JoinableWall = {
          ...wall(thickness, a, b),
          arcs: [{ center: { x: 0, y: 0 }, r, a, b, sweep, start: 0 }],
        };
        for (const w of [c, flipped(c)]) {
          expect(loops([w]), `${thickness} ${deg}`).toHaveLength(1);
          // The band between its two faces: radius × thickness × turn.
          expect(area([w]) / (r * thickness * sweep), `${thickness} ${deg}`).toBeCloseTo(1, 2);
        }
      }
  });

  it("stops a free straight end flush though a curve is near, but not on the curve's own wall", () => {
    const c = curve(100, { x: 0, y: 1000 }, { x: 1000, y: 0 }, 1000, "cw");
    const cut = (y: number) => wallEndCuts([c, wall(100, { x: 5, y: -900 }, { x: 5, y })])[1]?.end;
    expect(cut(500)).toHaveLength(2);
    expect(cut(800)).toBeUndefined();
  });

  it("stops a wall and a curve that leaves its end along it flush at that end", () => {
    // The wall runs down from V; the curve sets off the same way and bends aside. Rounding can leave the two a
    // little out of line.
    for (const dir of ["cw", "ccw"] as const) {
      for (const off of [0, 0.001, 0.02, 0.5, 5]) {
        for (const thin of [100, 60]) {
          const side = dir === "cw" ? -1 : 1;
          const pts = outline([
            wall(100, V, { x: off, y: 3000 }),
            curve(thin, V, { x: side * 2000, y: 0 }, 1000, dir === "cw" ? "cw" : "ccw"),
          ]);
          const past = Math.max(...pts.map((p) => -p.y));
          expect(past, `${dir} ${off} ${thin}`).toBeLessThanOrEqual((50 * off) / 3000 + 1e-6);
        }
      }
    }
  });

  it("leaves a curve that lands on another wall square-capped there", () => {
    const c = curve(100, V, { x: 1000, y: 1000 }, 1000, "cw");
    const cuts = wallEndCuts([c, wall(100, { x: 0, y: -900 }, { x: 0, y: 900 })])[0];
    expect(cuts?.start).toBeUndefined();
    expect(cuts?.end).toHaveLength(2);
  });

  it("draws a curve tighter than half its thickness as a sector, its inner face the centre", () => {
    for (const r of [5, 30, 49, 50]) {
      for (const dir of ["cw", "ccw"] as const) {
        for (const end of [
          { x: 2 * r, y: 0 },
          { x: r, y: r },
        ]) {
          const c = curve(100, V, end, r, dir);
          const { sweep } = c.arcs![0]!;
          // The outer face's sector, and nothing past it.
          expect(loops([c])).toHaveLength(1);
          expect(area([c]), `${r} ${dir}`).toBeCloseTo((Math.abs(sweep) * (r + 50) ** 2) / 2, 0);
          // Run on from a straight wall, it is still the one wall.
          const t = arcTangentAt(c.arcs![0]!, V);
          const far = { x: -900 * t.x, y: -900 * t.y };
          same([wall(100, far, V), c], [bent(100, [far, V, end], [undefined, c.arcs![0]!])]);
        }
      }
    }
  });
});

describe("a free end on a curve tighter than half its wall, a sharp corner beside it", () => {
  const h = 150;
  const rad = Math.PI / 180;

  it("stops flush, and takes nothing off the straight wall past the corner", () => {
    for (const r of [20, 60, 100, 140]) {
      for (const sweep of [40, 70, 90, 150]) {
        for (const turn of [60, 100, 150, -60, -100, -150]) {
          // The curve runs clockwise from (r, 0) round (0, 0); the straight leaves its end at `turn` to it.
          const at = (th: number): Point => ({ x: r * Math.cos(th), y: r * Math.sin(th) });
          const arc: Arc = { center: { x: 0, y: 0 }, r, a: at(0), b: at(sweep * rad), sweep: sweep * rad, start: 0 };
          const th = (sweep + 90 + turn) * rad;
          const [u, V] = [{ x: Math.cos(th), y: Math.sin(th) }, arc.b];
          const far = { x: V.x + 1500 * u.x, y: V.y + 1500 * u.y };
          const one = { ...wall(2 * h, arc.a, V, far), arcs: [arc, undefined] };
          const other = { ...wall(2 * h, far, V, arc.a), arcs: [undefined, reverseArc(arc)] };
          for (const w of [one, other]) {
            const loops = joinWallSet([w], [])!.result.outline;
            const what = `${r} ${sweep} ${turn}`;
            for (let s = 5; s < 600; s += 35)
              for (let v = 5 - h; v < h; v += 29) {
                const p = { x: V.x + s * u.x - v * u.y, y: V.y + s * u.y + v * u.x };
                expect(loopsContain(loops, p), `${what} at ${s},${v} of the straight`).toBe(true);
              }
            for (let q = 0.05; q < 1; q += 0.1)
              for (let k = 5; k < r + h; k += 23) {
                const p = { x: k * Math.cos(q * arc.sweep), y: k * Math.sin(q * arc.sweep) };
                expect(loopsContain(loops, p), `${what} at ${q},${k} of the curve`).toBe(true);
              }
          }
        }
      }
    }
  });
});
