/**
 * **Wall ends at a junction** — where two or more walls meet, each wall END is cut along the
 * lines where its faces meet its neighbours' faces, instead of being square-capped.
 *
 * ## Why
 *
 * `wallBand` caps every open end square, `h` (half the thickness) past the centreline end. That
 * is exact for one wall and for a right-angled L of two equal walls, and wrong for everything
 * else that meets:
 *
 *  - an **angled corner** of two separate walls shows a notch on its outside (obtuse) or a
 *    square spur (acute), because neither cap follows the other wall's face;
 *  - an **angled T** pokes the square end through the far face of the wall it meets;
 *  - an **L of two thicknesses** leaves the thicker wall's cap standing proud of the thinner
 *    wall's outer face.
 *
 * A wall written as one polyline never had this problem: `wallBand` mitres its own vertices.
 * This module gives SEPARATE walls the same treatment wherever their ends meet.
 *
 * ## The rule
 *
 * At a junction point `V`, every wall that touches `V` contributes RAYS leaving it: a wall that
 * ENDS at `V` one ray (along its end segment, into the wall), a wall that passes THROUGH `V`
 * (`V` inside a segment, or at an interior polyline vertex) one ray each way. Rays are sorted
 * by angle. Between each ray and the next, the face of the first on that side meets the face
 * of the second on its side: that meeting point bounds the sector between them. Each wall that
 * ENDS at `V` is then cut along the path `[its + side meeting point, V, its − side meeting
 * point]`; walls passing through are never cut, so a T's end stops inside the through wall and
 * the through wall keeps both its faces.
 *
 * Two equal walls at a corner get a true mitre; two thicknesses get their outer faces meeting
 * and their inner faces meeting (Revit's "miter" join); a T's end meets the near face of the
 * wall it runs into, whatever the angle.
 *
 * An end can stand a little to one side of a corner, on one of its two walls, with the corner still inside
 * the joint. The wall it stands on runs out before the end's face reaches it, so that face goes on past the
 * corner to the other wall's (`pastCorner`).
 *
 * ## The mitre limit, and the bevel
 *
 * A meeting point is used when it lies within each cut wall's own segment and no further from
 * `V` than `MITER_LIMIT` times the thicker wall's half-thickness: the limit `wallBand` holds a
 * polyline wall's own corners to (and the stroke join shares), so two separate walls meet in the
 * same point one bent wall would. Past it, which happens only on the outside of a very sharp
 * corner, each wall stops square at `V` on that side and the first cut wall of the pair takes
 * the triangle between the two face points and `V`: a bevel, as `wallBand` draws there too.
 *
 * Such a point can reach past the old square caps, which a wall's own `bounds()` (computed
 * without its neighbours) does not cover: by at most `MITER_LIMIT · h` from `V`.
 *
 * ## Curved ends
 *
 * Where ends meet at `V`, some of them curved, the same rule holds with each curved wall's own faces,
 * which are circles as far as `V` and run straight on along the tangent there past it (`meetPastEnds`). So does a wall that lands part-way along another, whichever of them is curved. A
 * straight wall running on into a curve meets it as one wall written with an arc segment would. A curve
 * and a wall of another thickness running on in line do not meet but step at `V`, as two straight walls
 * do, though the circle would reach the other face further round.
 *
 * ## What is left alone, curves included
 *
 * An end on another curve's wall but off its centreline, or at its face, keeps its square cap: a flat
 * end does not close against a round face.
 * So does a junction where a curve and another wall leave in the same direction: they part further on.
 * Unless every ray does, as a curve that leaves a wall's end along it: they stop flush at `V`, as a free end.
 *
 * ## Walls drawn on top of each other
 *
 * Straight walls that leave `V` in the same direction are one ray there, the widest: the sectors either side
 * are its own. The others that end at `V` stop flush on it, inside the widest.
 *
 * Pure and deterministic: no Map-order dependence (walls are visited in index order, rays by
 * angle then wall index), no clock, no randomness.
 */

import type { Point } from "../ast.js";
import type { Arc } from "./arc.js";
import type { GridBox } from "./grid-index.js";
import { overlapIndex } from "./grid-index.js";
import { arcTangentAt, distPointToArc } from "./arc.js";
import {
  type Face,
  type FaceEnd,
  type FaceMeeting,
  faceMeetCandidates,
  IN_LINE,
  meetPastEnds,
  offsetFace,
} from "./band.js";
import { MITER_LIMIT } from "../scene.js";
import type { Vec2 } from "./intersect.js";
import { arcParamSigned, cross2, dot2, meetLines, perp, reverseArc, sub2, subArc, unit2 } from "./intersect.js";

/**
 * How close (mm) a wall end must be to another wall's centreline to count as meeting it (a T).
 * Authored and editor-built plans put joined ends ON the centreline, but an end on an angled
 * wall is rounded to the grid, which moves it up to ~0.7 mm off the exact line.
 */
export const JUNCTION_TOL_MM = 1;

/** Ends that meet within this distance (mm) are one junction: the band layer's own tolerance. */
const SAME_POINT_MM = 0.015;

/** What the junction rule reads of a wall (a subset of `BandWall`). */
export interface JunctionWall {
  thickness: number;
  points: readonly Point[];
  arcs?: ReadonlyArray<Arc | undefined>;
  closed: boolean;
}

/**
 * How one wall's ends are cut. Each path runs from one face's end, through the junction point
 * (and any bevel point), to the other face's end; `wallBand` works out which face is which.
 * An absent end keeps its square cap.
 */
export interface WallEndCuts {
  start?: readonly Point[];
  end?: readonly Point[];
}

interface Seg {
  a: Point;
  b: Point;
  arc?: Arc;
}

/** The straight-or-curved segments of a wall that have length, in order (as `wallBand` keeps them). */
function segsOf(w: JunctionWall): Seg[] {
  const n = w.points.length;
  const out: Seg[] = [];
  const count = w.closed && n > 2 ? n : n - 1;
  for (let k = 0; k < count; k++) {
    const a = w.points[k]!;
    const b = w.points[(k + 1) % n]!;
    const arc = w.arcs?.[k];
    if (arc ? arc.sweep !== 0 && arc.r > 0 : a.x !== b.x || a.y !== b.y) out.push(arc ? { a, b, arc } : { a, b });
  }
  return out;
}

/** Do two rays leave in the same direction? */
const isAlong = (d: Vec2, e: Vec2): boolean => Math.abs(cross2(d, e)) < 1e-9 && dot2(d, e) > 0;

const near = (p: Point, q: Point, d: number): boolean => Math.hypot(p.x - q.x, p.y - q.y) <= d;

/** One ray leaving a junction. */
interface Ray {
  /** Unit direction, away from the junction. */
  d: Vec2;
  /** Half the wall's thickness. */
  h: number;
  /** A point on the ray's centreline (the junction for a cut end, the segment start otherwise). */
  base: Point;
  /** Length of the segment from the junction (how far a cut may move into the wall). */
  len: number;
  /** For a wall that ENDS here: which wall and which end. */
  cut?: { wall: number; which: "start" | "end" };
  /** The end segment's curve, run away from the junction. */
  arc?: Arc;
  /** One way along a curve that goes on past the junction the other way. */
  through?: boolean;
  /** For a straight wall that is not cut here: the segment it runs along. */
  on?: Seg;
  /** Sort tie-break: the wall's index. */
  wall: number;
  angle: number;
}

/** A face of a ray: the centreline offset by `side · h` along `perp(d)`. */
const facePoint = (r: Ray, side: 1 | -1): Point => {
  const n = perp(r.d);
  return { x: r.base.x + side * r.h * n.x, y: r.base.y + side * r.h * n.y };
};

/**
 * The end cuts for every wall in `walls`, by index. A wall with no cut end has no entry.
 */
export function wallEndCuts(walls: readonly JunctionWall[]): Array<WallEndCuts | undefined> {
  const out: Array<WallEndCuts | undefined> = walls.map(() => undefined);
  const segs = walls.map((w) => (w.thickness > 0 ? segsOf(w) : []));

  // Open ends, in wall order.
  interface End {
    wall: number;
    which: "start" | "end";
    v: Point;
    seg: Seg;
    other: Point;
  }
  const ends: End[] = [];
  segs.forEach((ss, i) => {
    if (ss.length === 0) return;
    const first = ss[0]!;
    const last = ss[ss.length - 1]!;
    if (near(last.b, first.a, SAME_POINT_MM) && ss.length >= 2) return; // a ring: no ends
    ends.push({ wall: i, which: "start", v: first.a, seg: first, other: first.b });
    ends.push({ wall: i, which: "end", v: last.b, seg: last, other: last.a });
  });
  if (ends.length === 0) return out;

  // Every segment's box, grown by the tolerance, for the T search.
  const flat: { wall: number; k: number; seg: Seg }[] = [];
  segs.forEach((ss, i) => {
    ss.forEach((seg, k) => {
      flat.push({ wall: i, k, seg });
    });
  });
  const boxes: GridBox[] = flat.map(({ seg }) => ({
    minX: Math.min(seg.a.x, seg.b.x) - JUNCTION_TOL_MM,
    minY: Math.min(seg.a.y, seg.b.y) - JUNCTION_TOL_MM,
    maxX: Math.max(seg.a.x, seg.b.x) + JUNCTION_TOL_MM,
    maxY: Math.max(seg.a.y, seg.b.y) + JUNCTION_TOL_MM,
  }));
  // An arc's chord box does not hold its bulge: arcs are found by a full scan instead.
  const query = overlapIndex(boxes.map((b, j) => (flat[j]!.seg.arc ? null : b)));
  const arcs = flat.filter((f) => f.seg.arc);

  /** The straight walls leaving `p`, but for the segment `not`: one ray from an end, one each way from a wall `p` is on. */
  const leaving = (p: Point, not: Seg): Pick<Ray, "d" | "h" | "base" | "len">[] =>
    query({ minX: p.x, minY: p.y, maxX: p.x, maxY: p.y }).flatMap((j) => {
      const { wall, seg } = flat[j]!;
      if (seg === not) return [];
      const d = unit2(sub2(seg.b, seg.a));
      const L = Math.hypot(seg.b.x - seg.a.x, seg.b.y - seg.a.y);
      const t = dot2(sub2(p, seg.a), d);
      if (t < -JUNCTION_TOL_MM || t > L + JUNCTION_TOL_MM) return [];
      if (Math.abs(cross2(d, sub2(p, seg.a))) > JUNCTION_TOL_MM) return [];
      const ray = { h: walls[wall]!.thickness / 2, base: seg.a };
      return [
        ...(t < L - JUNCTION_TOL_MM ? [{ ...ray, d, len: L - t }] : []),
        ...(t > JUNCTION_TOL_MM ? [{ ...ray, d: { x: -d.x, y: -d.y }, len: t }] : []),
      ];
    });
  /**
   * Where cut ray `a`'s face on `side` lands when the wall it stands on, ray `b`, runs out at a corner before
   * that face reaches it at `M`: on the face of the next wall round that corner. `null`: `b` goes on far enough.
   */
  const pastCorner = (a: Ray, b: Ray, side: 1 | -1, M: Point): Point | null => {
    if (!a.cut || a.arc || !b.on) return null;
    const E = dot2(sub2(b.on.b, b.on.a), b.d) > 0 ? b.on.b : b.on.a;
    if (arcs.some((o) => onCurve(o.seg.arc!, walls[o.wall]!.thickness / 2, E))) return null;
    // The next wall round: the first one met, turning from `b`'s way back through the side `a` is on.
    const back = { x: -b.d.x, y: -b.d.y };
    const turn = (d: Vec2): number => {
      const t = Math.atan2(side * cross2(back, d), dot2(back, d));
      return t < 0 ? t + 2 * Math.PI : t;
    };
    const next = leaving(E, b.on).sort((p, q) => turn(p.d) - turn(q.d))[0];
    if (!next || Math.abs(cross2(next.d, b.d)) < 1e-9) return null;
    const face = (r: Pick<Ray, "d" | "h" | "base">, s: 1 | -1): Point => {
      const n = perp(r.d);
      return { x: r.base.x + s * r.h * n.x, y: r.base.y + s * r.h * n.y };
    };
    const other = side === 1 ? -1 : 1;
    // `a` comes to the face on its own side of that wall, or crosses it and leaves by the far one.
    const facing = face(next, turn(a.d) > turn(next.d) ? side : other);
    const corner = meetLines(face(b, other), b.d, facing, next.d);
    if (!corner || Math.hypot(corner.x - E.x, corner.y - E.y) > MITER_LIMIT * Math.max(b.h, next.h)) return null;
    if (dot2(sub2(M, corner), b.d) <= SAME_POINT_MM) return null;
    const P = meetLines(face(a, side), a.d, facing, next.d);
    return P && dot2(sub2(P, E), next.d) <= next.len ? P : null;
  };

  const done = new Set<number>();
  for (let e = 0; e < ends.length; e++) {
    if (done.has(e)) continue;
    const V = ends[e]!.v;
    // The ends that meet here.
    const here: End[] = [];
    for (let f = e; f < ends.length; f++) {
      if (!done.has(f) && near(ends[f]!.v, V, SAME_POINT_MM)) {
        here.push(ends[f]!);
        done.add(f);
      }
    }
    // The curves it is on the wall of, but not an end of. Off their centreline, a square cap stays: it may be the join.
    const under = arcs.filter(
      (o) => !here.some((x) => x.seg === o.seg) && onCurve(o.seg.arc!, walls[o.wall]!.thickness / 2, V),
    );
    if (under.some((o) => distPointToArc(V, o.seg.arc!) > JUNCTION_TOL_MM)) continue;

    const all: Ray[] = [];
    for (const x of here) {
      const arc = x.seg.arc && (x.which === "start" ? x.seg.arc : reverseArc(x.seg.arc));
      const d = arc ? arcTangentAt(arc, x.v) : unit2(sub2(x.other, x.v));
      all.push({
        d,
        ...(arc ? { arc } : {}),
        h: walls[x.wall]!.thickness / 2,
        base: x.v,
        len: Math.hypot(x.other.x - x.v.x, x.other.y - x.v.y),
        cut: { wall: x.wall, which: x.which },
        wall: x.wall,
        angle: Math.atan2(d.y, d.x),
      });
    }
    // Walls passing through V.
    const q: GridBox = { minX: V.x, minY: V.y, maxX: V.x, maxY: V.y };
    for (const j of query(q)) {
      const { wall, seg } = flat[j]!;
      const h = walls[wall]!.thickness / 2;
      const atA = near(seg.a, V, SAME_POINT_MM),
        atB = near(seg.b, V, SAME_POINT_MM);
      // An open end of a wall is already a ray above.
      if ((atA || atB) && here.some((x) => x.wall === wall && x.seg === seg)) continue;
      const u = sub2(seg.b, seg.a);
      const L = Math.hypot(u.x, u.y);
      const d = unit2(u);
      if (atA || atB) {
        // An interior polyline vertex (or a ring's vertex): one ray along this segment.
        const out = atA ? d : { x: -d.x, y: -d.y };
        all.push({ d: out, h, base: atA ? seg.a : seg.b, len: L, wall, on: seg, angle: Math.atan2(out.y, out.x) });
        continue;
      }
      const t = dot2(sub2(V, seg.a), d);
      if (t <= JUNCTION_TOL_MM || t >= L - JUNCTION_TOL_MM) continue;
      if (Math.abs(cross2(d, sub2(V, seg.a))) > JUNCTION_TOL_MM) continue;
      const back = { x: -d.x, y: -d.y };
      all.push({ d, h, base: seg.a, len: L - t, wall, on: seg, angle: Math.atan2(d.y, d.x) });
      all.push({ d: back, h, base: seg.a, len: t, wall, on: seg, angle: Math.atan2(back.y, back.x) });
    }
    for (const { wall, seg } of under) {
      const arc = seg.arc!;
      const t = arcParamSigned(arc, V);
      const atEnd = (s: number): boolean => Math.abs(t - s) * Math.abs(arc.sweep) * arc.r <= JUNCTION_TOL_MM;
      // One ray each way along the curve, but for the way it doesn't go on.
      const through = !atEnd(0) && !atEnd(1);
      for (const part of [atEnd(1) ? null : subArc(arc, t, 1), atEnd(0) ? null : reverseArc(subArc(arc, 0, t))]) {
        if (!part) continue;
        const d = arcTangentAt(part, part.a);
        const len = Math.hypot(part.b.x - part.a.x, part.b.y - part.a.y);
        const h = walls[wall]!.thickness / 2;
        all.push({ d, arc: part, through, h, base: part.a, len, wall, angle: Math.atan2(d.y, d.x) });
      }
    }
    // An end nothing meets here is `./free-ends.ts`'s to settle.
    if (all.length < 2 || !all.some((r) => r.cut)) continue;
    all.sort((a, b) => a.angle - b.angle || a.wall - b.wall);
    // All of them the one way: nothing on the other side of V to reach, so each stops flush, as a free end does.
    const stopFlush = (r: Ray): void => {
      if (r.cut) out[r.cut.wall] = { ...out[r.cut.wall], [r.cut.which]: [squareAt(r, V, 1), squareAt(r, V, -1)] };
    };
    if (all.every((r) => isAlong(r.d, all[0]!.d))) {
      if (all.every((r) => r.cut)) all.forEach(stopFlush);
      continue;
    }
    // Walls on top of each other leave as one, the widest (then one that goes on, then the longest).
    const rays: Ray[] = [];
    let parts = false;
    for (const r of all) {
      const k = rays.findIndex((o) => isAlong(o.d, r.d));
      if (k < 0) {
        rays.push(r);
        continue;
      }
      const o = rays[k]!;
      if (o.arc || r.arc) parts = true;
      if ((r.h - o.h || Number(!r.cut) - Number(!o.cut) || r.len - o.len) > 0) rays[k] = r;
    }
    if (parts) continue; // a curve parts from the other wall further on
    for (const r of all) if (!rays.includes(r)) stopFlush(r);

    // Each sector: the + face of ray k meets the − face of ray k+1.
    const n = rays.length;
    const plusSide: Point[][] = rays.map(() => []); // from the face end toward V
    const minusSide: Point[][] = rays.map(() => []); // from V toward the face end
    for (let k = 0; k < n; k++) {
      const a = rays[k]!,
        b = rays[(k + 1) % n]!;
      if (!a.cut && !b.cut) continue;
      const fa = facePoint(a, 1),
        fb = facePoint(b, -1);
      const met = a.arc || b.arc ? meetCurved(a, b, V) : null;
      let M = met ? met.p : a.arc || b.arc ? null : meetLines(fa, a.d, fb, b.d);
      if (M && !met) M = pastCorner(a, b, 1, M) ?? pastCorner(b, a, -1, M) ?? M;
      const [tailA, tailB] = met?.tails ?? [false, false];
      // Usable if it stays within each cut wall's own segment, and no further from V than the
      // mitre limit a polyline wall's own corner is held to (`MITER_LIMIT`, which the stroke
      // join shares), measured on the thicker wall.
      const inSeg = (r: Ray, tail: boolean): boolean =>
        !r.cut || tail || (M ? (r.arc ? arcParamSigned(r.arc, M) <= 1 : dot2(sub2(M, V), r.d) <= r.len) : false);
      const near = M ? Math.hypot(M.x - V.x, M.y - V.y) <= MITER_LIMIT * Math.max(a.h, b.h) : false;
      if (M && inSeg(a, tailA) && inSeg(b, tailB) && near) {
        // A curve that runs straight on to `M` leaves its own face at its end.
        if (tailA) plusSide[k]!.push(squareAt(a, V, 1));
        plusSide[k]!.push(M);
        minusSide[(k + 1) % n]!.push(M);
        if (tailB) minusSide[(k + 1) % n]!.push(squareAt(b, V, -1));
        continue;
      }
      // Two walls running on nearly in line, faces apart: the thinner stops on the thicker one's square
      // end, so the step is one line. Each stopped square to itself would leave a sliver between them.
      if (a.cut && b.cut && dot2(a.d, b.d) < IN_LINE) {
        const thinA = a.h <= b.h;
        const step = thinA ? stopOn(a, 1, squareAt(b, V, -1), V) : stopOn(b, -1, squareAt(a, V, 1), V);
        if (step) {
          plusSide[k]!.push(thinA ? step : squareAt(a, V, 1));
          minusSide[(k + 1) % n]!.push(thinA ? squareAt(b, V, -1) : step);
          continue;
        }
      }
      // Bevel: each cut wall stops square at V on this side; the first cut wall takes the
      // triangle between the two face points and V.
      const sa = squareAt(a, V, 1),
        sb = squareAt(b, V, -1);
      const area = Math.abs(cross2(sub2(sa, V), sub2(sb, V)));
      const wedge = area > 1e-6;
      if (a.cut) {
        plusSide[k]!.push(sa); // a's face end, then the bevel point, then V
        if (wedge) plusSide[k]!.push(sb);
        if (b.cut) minusSide[(k + 1) % n]!.push(sb);
      } else {
        // Only b is cut: V, then the bevel point, then b's face end.
        if (wedge) minusSide[(k + 1) % n]!.push(sa);
        minusSide[(k + 1) % n]!.push(sb);
      }
    }
    for (let k = 0; k < n; k++) {
      const r = rays[k]!;
      if (!r.cut) continue;
      const path = [...plusSide[k]!, V, ...minusSide[k]!];
      out[r.cut.wall] = { ...out[r.cut.wall], [r.cut.which]: path };
    }
  }
  return out;
}

/**
 * Where ray `a`'s + face meets ray `b`'s − face, one of them at least curved: the meeting point nearest
 * `V`. `null` where they do not meet, or where walls of two thicknesses run on nearly in line, which step.
 */
function meetCurved(a: Ray, b: Ray, V: Point): FaceMeeting | null {
  if (a.h !== b.h) {
    const T = meetLines(facePoint(a, 1), a.d, facePoint(b, -1), b.d);
    if (!T || Math.hypot(T.x - V.x, T.y - V.y) > MITER_LIMIT * Math.max(a.h, b.h)) return null;
  }
  const met = meetPastEnds(endOf(a, 1), endOf(b, -1), V);
  if (met) return met;
  const p = nearest(faceMeetCandidates(faceOf(a, 1), faceOf(b, -1)), V);
  return p && { p, tails: [false, false] };
}

/** Ray `r`'s face on `side`, as it comes to the junction. */
const endOf = (r: Ray, side: 1 | -1): FaceEnd => ({
  face: faceOf(r, side),
  which: "start",
  ...(r.through ? {} : { out: { x: -r.d.x, y: -r.d.y } }),
});

/** Where ray `r`'s face on `side` meets the line from `V` to `end`; `null` if not close to its own square end. */
function stopOn(r: Ray, side: 1 | -1, end: Point, V: Point): Point | null {
  const own = squareAt(r, V, side);
  const line: Face = { t: "line", a: V, b: end, d: unit2(sub2(end, V)) };
  const p = nearest(faceMeetCandidates(faceOf(r, side), line), own);
  return p && Math.hypot(p.x - own.x, p.y - own.y) <= r.h ? p : null;
}

/** Ray `r`'s face on `side`: a line, or a circle's arc. */
const faceOf = (r: Ray, side: 1 | -1): Face =>
  offsetFace(
    { a: r.base, b: { x: r.base.x + r.d.x, y: r.base.y + r.d.y }, ...(r.arc ? { arc: r.arc } : {}) },
    side,
    r.h,
  );

/** The point of `ps` nearest `to`, the first of equals. */
function nearest(ps: readonly Point[], to: Point): Point | null {
  let best: Point | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const p of ps) {
    const d = Math.hypot(p.x - to.x, p.y - to.y);
    if (d < least) {
      best = p;
      least = d;
    }
  }
  return best;
}

/** Ray `r`'s face on `side`, at the point level with the junction `V` (a square stop at V). */
function squareAt(r: Ray, V: Point, side: 1 | -1): Point {
  const n = perp(r.d);
  // The face line, projected to the foot of V on the centreline.
  const t = dot2(sub2(V, r.base), r.d);
  // A curve's inner face goes no further in than its centre.
  const h = r.arc && side === Math.sign(r.arc.sweep) ? Math.min(r.h, r.arc.r) : r.h;
  return { x: r.base.x + t * r.d.x + side * h * n.x, y: r.base.y + t * r.d.y + side * h * n.y };
}

/** Is `V` on a curve's wall, `h` either side of `arc`, or within the tolerance of its face? */
const onCurve = (arc: Arc, h: number, V: Point): boolean => distPointToArc(V, arc) <= h + JUNCTION_TOL_MM;
