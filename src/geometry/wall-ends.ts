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
 * ## What is left alone
 *
 * A junction with a curved segment at it (an arc end, or an arc passing through `V`) keeps the
 * square caps: the faces there are circles, and a line-only rule must not approximate them.
 * So does a junction where two rays leave in the same direction (walls drawn on top of each
 * other): there is no sector between them to cut.
 *
 * Pure and deterministic: no Map-order dependence (walls are visited in index order, rays by
 * angle then wall index), no clock, no randomness.
 */

import type { Point } from "../ast.js";
import type { Arc } from "./arc.js";
import type { GridBox } from "./grid-index.js";
import { overlapIndex } from "./grid-index.js";
import { MITER_LIMIT } from "../scene.js";
import type { Vec2 } from "./intersect.js";
import { cross2, dot2, meetLines, perp, sub2, unit2 } from "./intersect.js";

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
  arc: boolean;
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
    if (arc ? arc.sweep !== 0 && arc.r > 0 : a.x !== b.x || a.y !== b.y) out.push({ a, b, arc: !!arc });
  }
  return out;
}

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
 *
 * `capFreeEnds` leaves an end that meets nothing with its square cap, `h` past its end point, so two
 * ends that nearly meet are joined across the gap: the gross area's reading of a shell with a small
 * gap in it (`src/analyze/gross-area.ts`), never the drawing's.
 */
export function wallEndCuts(walls: readonly JunctionWall[], capFreeEnds = false): Array<WallEndCuts | undefined> {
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
    // A curve at the junction: leave it square.
    if (here.some((x) => x.seg.arc)) continue;
    if (
      arcs.length &&
      arcsNear(
        arcs.map((a) => a.seg),
        V,
      )
    )
      continue;

    const rays: Ray[] = [];
    for (const x of here) {
      const d = unit2(sub2(x.other, x.v));
      rays.push({
        d,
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
        rays.push({ d: out, h, base: atA ? seg.a : seg.b, len: L, wall, angle: Math.atan2(out.y, out.x) });
        continue;
      }
      const t = dot2(sub2(V, seg.a), d);
      if (t <= JUNCTION_TOL_MM || t >= L - JUNCTION_TOL_MM) continue;
      if (Math.abs(cross2(d, sub2(V, seg.a))) > JUNCTION_TOL_MM) continue;
      const back = { x: -d.x, y: -d.y };
      rays.push({ d, h, base: seg.a, len: L - t, wall, angle: Math.atan2(d.y, d.x) });
      rays.push({ d: back, h, base: seg.a, len: t, wall, angle: Math.atan2(back.y, back.x) });
    }
    // A FREE end (nothing else here): stop flush at the end point, not a square cap h past it.
    // The cap only ever stood in for a join, and every join is now cut here; a free end left
    // capped pokes h past its own end point (and, drawn to stop at another wall's face, h into it).
    if (rays.length === 1 && rays[0]!.cut) {
      if (capFreeEnds) continue;
      const r = rays[0]!;
      out[r.cut!.wall] = { ...out[r.cut!.wall], [r.cut!.which]: [squareAt(r, V, 1), squareAt(r, V, -1)] };
      continue;
    }
    if (rays.length < 2 || !rays.some((r) => r.cut)) continue;
    rays.sort((a, b) => a.angle - b.angle || a.wall - b.wall);
    // Two walls leaving in the same direction overlap: no sector to cut.
    let overlap = false;
    for (let k = 0; k < rays.length; k++) {
      const a = rays[k]!,
        b = rays[(k + 1) % rays.length]!;
      if (Math.abs(cross2(a.d, b.d)) < 1e-9 && dot2(a.d, b.d) > 0) overlap = true;
    }
    if (overlap) continue;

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
      const M = meetLines(fa, a.d, fb, b.d);
      // Usable if it stays within each cut wall's own segment, and no further from V than the
      // mitre limit a polyline wall's own corner is held to (`MITER_LIMIT`, which the stroke
      // join shares), measured on the thicker wall.
      const inSeg = (r: Ray): boolean => !r.cut || (M ? dot2(sub2(M, V), r.d) <= r.len : false);
      const near = M ? Math.hypot(M.x - V.x, M.y - V.y) <= MITER_LIMIT * Math.max(a.h, b.h) : false;
      if (M && inSeg(a) && inSeg(b) && near) {
        plusSide[k]!.push(M);
        minusSide[(k + 1) % n]!.push(M);
        continue;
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

/** Ray `r`'s face on `side`, at the point level with the junction `V` (a square stop at V). */
function squareAt(r: Ray, V: Point, side: 1 | -1): Point {
  const n = perp(r.d);
  // The face line, projected to the foot of V on the centreline.
  const t = dot2(sub2(V, r.base), r.d);
  return { x: r.base.x + t * r.d.x + side * r.h * n.x, y: r.base.y + t * r.d.y + side * r.h * n.y };
}

/** Does any curved segment pass within the tolerance of `V` (its chord box grown by its bulge)? */
function arcsNear(arcSegs: readonly Seg[], V: Point): boolean {
  // Conservative: a curve whose chord's box, grown by the chord length, holds V is treated as
  // near. Junctions on curved walls keep their square caps either way.
  return arcSegs.some((s) => {
    const l = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) + JUNCTION_TOL_MM;
    return (
      V.x >= Math.min(s.a.x, s.b.x) - l &&
      V.x <= Math.max(s.a.x, s.b.x) + l &&
      V.y >= Math.min(s.a.y, s.b.y) - l &&
      V.y <= Math.max(s.a.y, s.b.y) + l
    );
  });
}
