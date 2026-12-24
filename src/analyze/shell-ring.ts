/**
 * **The outer ring of a divided shell:** the exterior walls less every stretch with the building's own
 * floor on both sides (`src/analyze/gross-area.ts`, the only reader).
 *
 * A wall can be the shell along one stretch and divide the floor along the next (the outer wall of an
 * L-shaped house running on between its two wings), so the question is asked of each stretch: every
 * wall is cut where another meets it, and a stretch goes when somewhere along it the outline nearest
 * on each side is one of the `floors`. A wall built against the shell, with nothing but wall between
 * it and the outside, stays: the shell is that much thicker there. What is left of a wall keeps its own points and true arcs, so
 * joining the result gives the shell's inner face exactly, with nothing where the stretch met it.
 *
 * Pure, synchronous, deterministic: walls and stretches in source order.
 */

import type { Point } from "../ast.js";
import { distPointToSegment } from "../geometry/polygon.js";
import { arcContainsRay, arcParamAt } from "../geometry/arc.js";
import type { Edge, EdgeLoop } from "../geometry/band.js";
import { lineCircleParams, lineLineParams, subArc } from "../geometry/intersect.js";
import {
  distPointToWallSegment,
  segmentDirAt,
  segmentLength,
  segmentPointAlong,
  segmentsOfWall,
  sub,
  unit,
  type WallSegment,
} from "../geometry.js";
import type { RWall } from "../ir.js";
import { arcCurve, boxesMeet, type Curve, curveCrossings, lineBox, type Split } from "./net-area.js";

/** Cuts this close together, or to a corner of the wall, are one: walls whose ends are drawn that near meet (mm). */
const MEET_MM = 1;

/** A stretch of one wall segment, by its parameters along it. */
interface Stretch {
  seg: WallSegment;
  t0: number;
  t1: number;
}

const curveOf = (s: WallSegment): Curve =>
  s.arc ? arcCurve(s.arc) : { t: "line", a: s.a, b: s.b, box: lineBox(s.a, s.b) };

/** Where along `s` the other segments meet it, `0` and `1` included, in order. */
function cutsOf(s: WallSegment, curve: Curve, others: ReadonlyArray<{ seg: WallSegment; curve: Curve }>): number[] {
  const len = segmentLength(s);
  if (!(len > MEET_MM)) return [0, 1];
  const at: number[] = [];
  for (const { seg: o, curve: other } of others) {
    // A wall may stop at the other's face, short of its centreline.
    const reach = (s.thickness + o.thickness) / 2;
    if (o === s || !boxesMeet(curve.box, other.box, reach)) continue;
    const splits: Split[] = [];
    curveCrossings(curve, other, splits, []);
    at.push(...splits.map((x) => x.t));
    for (const p of [o.a, o.b]) {
      if (distPointToWallSegment(p, s) > reach) continue;
      if (s.arc) {
        at.push(arcParamAt(s.arc, p));
        continue;
      }
      // Straight walls meet where their lines do; walls side by side, level with the end.
      const d = segmentDirAt(s, s.a);
      const met = o.arc ? null : lineLineParams(s.a, d, o.a, segmentDirAt(o, o.a));
      at.push((met ? met.s : (p.x - s.a.x) * d.x + (p.y - s.a.y) * d.y) / len);
    }
  }
  const cuts = [0];
  for (const t of at.sort((a, b) => a - b))
    if ((t - cuts[cuts.length - 1]!) * len > MEET_MM && (1 - t) * len > MEET_MM) cuts.push(t);
  cuts.push(1);
  return cuts;
}

/** How far edge `e` is from `m`, looking square off the wall along `n` and up to 45° to each side of
 *  it, so the floor past the end of a short stretch is not taken for its own. `Infinity`: not seen. */
function distAcross(e: Edge, m: Point, n: Point): number {
  // The two edges of that view, as unit directions, and how far inside each a point stands.
  const rays = [1, -1].map((k) => ({ x: (n.x - k * n.y) * Math.SQRT1_2, y: (n.y + k * n.x) * Math.SQRT1_2 }));
  const within = (p: Point, r: Point): number => (p.x - m.x) * r.x + (p.y - m.y) * r.y;
  if (e.t === "line") {
    let [a, b] = [e.a, e.b];
    for (const r of rays) {
      const [da, db] = [within(a, r), within(b, r)];
      if (da < 0 && db < 0) return Number.POSITIVE_INFINITY;
      if (da >= 0 && db >= 0) continue;
      const t = da / (da - db);
      const cut = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (da < 0) a = cut;
      else b = cut;
    }
    return distPointToSegment(m, a, b);
  }
  const { arc } = e;
  const near = [arc.a, arc.b].filter((p) => rays.every((r) => within(p, r) >= 0));
  // The point of the arc nearest to `m`, and where the edges of the view cross it.
  const out = unit(sub(m, arc.center));
  const foot = { x: arc.center.x + out.x * arc.r, y: arc.center.y + out.y * arc.r };
  if (arcContainsRay(arc, foot) && rays.every((r) => within(foot, r) >= 0)) near.push(foot);
  for (const r of rays)
    for (const s of lineCircleParams(m, r, arc.center, arc.r)) {
      const p = { x: m.x + r.x * s, y: m.y + r.y * s };
      if (s > 0 && arcContainsRay(arc, p)) near.push(p);
    }
  return Math.min(Number.POSITIVE_INFINITY, ...near.map((p) => Math.hypot(p.x - m.x, p.y - m.y)));
}

/** Where along a stretch it is read: near its ends too, since a wall that leaves another at a sharp
 *  angle has only wall beside it for some way. */
const STATIONS: readonly number[] = [0.5, 0.1, 0.3, 0.7, 0.9];

/** Is the outline nearest to the stretch, on each side of one of its {@link STATIONS}, a loop of `floors`? */
function insideFloor(st: Stretch, outline: readonly EdgeLoop[], floors: ReadonlySet<number>): boolean {
  return STATIONS.some((at) => {
    const m = segmentPointAlong(st.seg, (st.t0 + (st.t1 - st.t0) * at) * segmentLength(st.seg));
    const d = segmentDirAt(st.seg, m);
    return [
      { x: -d.y, y: d.x },
      { x: d.y, y: -d.x },
    ].every((n) => {
      let best = Number.POSITIVE_INFINITY;
      let loop = -1;
      outline.forEach((l, i) => {
        for (const e of l) {
          const dist = distAcross(e, m, n);
          if (dist < best) [best, loop] = [dist, i];
        }
      });
      return floors.has(loop);
    });
  });
}

/** An open wall along consecutive stretches of `w`. A cut inside the run leaves no point. */
function wallAlong(w: RWall, run: readonly Stretch[]): RWall {
  const pieces: Stretch[] = [];
  for (const s of run) {
    const last = pieces[pieces.length - 1];
    if (last && last.seg === s.seg && last.t1 === s.t0) last.t1 = s.t1;
    else pieces.push({ ...s });
  }
  const at = ({ seg }: Stretch, t: number): Point =>
    t === 0 ? seg.a : t === 1 ? seg.b : segmentPointAlong(seg, t * segmentLength(seg));
  const { arcs: _, ...rest } = w;
  return {
    ...rest,
    closed: false,
    points: [at(pieces[0]!, pieces[0]!.t0), ...pieces.map((p) => at(p, p.t1))],
    ...(pieces.some((p) => p.seg.arc)
      ? { arcs: pieces.map((p) => (p.seg.arc ? subArc(p.seg.arc, p.t0, p.t1) : undefined)) }
      : {}),
  };
}

/**
 * `walls` without the stretches that have a loop of `floors` (indices into `outline`, the walls'
 * joined outline) on both sides, or `null` when reading them would cost more than `maxTests` tests of
 * a stretch against an outline edge, counted before they run.
 */
export function outerWalls(
  walls: readonly RWall[],
  outline: readonly EdgeLoop[],
  floors: ReadonlySet<number>,
  maxTests: number,
): RWall[] | null {
  const segs = walls.map((w) => segmentsOfWall(w).map((seg) => ({ seg, curve: curveOf(seg) })));
  const all = segs.flat();
  const stretches = segs.map((own) =>
    own.flatMap(({ seg, curve }) => {
      const cuts = cutsOf(seg, curve, all);
      return cuts.slice(1).map((t1, k): Stretch => ({ seg, t0: cuts[k]!, t1 }));
    }),
  );
  const edges = outline.reduce((n, l) => n + l.length, 0);
  if (2 * STATIONS.length * stretches.flat().length * edges > maxTests) return null;

  return walls.flatMap((w, i) => {
    // Points of its own, so the corners are read off the walls that are left.
    const whole = { ...w, points: [...w.points] };
    const runs: Stretch[][] = [[]];
    for (const s of stretches[i]!) {
      if (insideFloor(s, outline, floors)) runs.push([]);
      else runs[runs.length - 1]!.push(s);
    }
    if (runs.length === 1) return [whole];
    // A closed wall opens where a stretch went, not at its first point.
    if (w.closed) runs[0] = [...runs.pop()!, ...runs[0]!];
    return runs.filter((r) => r.length > 0).map((r) => wallAlong(w, r));
  });
}
