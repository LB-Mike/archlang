/**
 * **Gross internal area** (GIA) — the floor enclosed by the exterior walls' inner faces
 * (`describe().totals.gross_internal_area_m2`, plan-soundness PS4.4).
 *
 * A room is drawn on wall CENTRELINES, so `totals.floor_area_m2` runs to the middle of the
 * exterior wall, half a wall thickness past the floor a client walks on. A brief's "about
 * 70 m²" means that finished floor, so the brief binds to this figure instead of the
 * centreline sum. The figure counts the partitions inside the shell (they stand on floor the
 * shell encloses) and excludes the exterior walls themselves. The rooms say which enclosures
 * count, never how much of one: the area is the walls' alone, whether or not the rooms tile it.
 *
 * ## The rule
 *
 * The storey's walls of category `exterior` (authored, or the ring `walls from rooms` derives)
 * are joined exactly as the drawing joins them, before any opening is cut (`joinWallSet`, the
 * one wall joinery), so a door in the shell leaves it closed. The joined outline's loops never
 * cross, so they nest: an outer loop is a face of wall material seen from outside, a hole is a
 * region the walls enclose. A hole of an outermost loop is a floor. Its area is the hole's, less
 * every loop standing inside it: a courtyard ring (its outer face bounds the floor; the courtyard
 * is not floor) or a free-standing run of exterior wall (its body stands on no floor). An
 * outermost loop with no hole encloses nothing (a garden wall, an open run) and adds nothing.
 *
 *   - **A floor counts when an indoor room stands on it,** and the figure is the sum of those that
 *     count. An exterior wall that divides a shell (a wall between two flats) therefore bounds the
 *     floor on each side and is never floor itself, and a flat beside an empty enclosure gives the
 *     flat's floor alone.
 *   - **A room stands on a floor** when the two overlap by at least half of the smaller of them (the
 *     room's own area to its outline, the floor's area). An outline runs on wall centrelines, so it
 *     lies over the walls' bodies and may poke over the next floor: that sliver does not count. A
 *     room open to the sky (`isOpenAir`) makes no floor count.
 *   - Anything enclosed inside a courtyard ring (a pavilion in the court) on a floor that counts,
 *     or on any floor when none counts, is refused (`nested-exterior-rings`).
 *
 * A storey with no indoor room is read from its walls alone: every undivided floor counts, and a
 * shell that an exterior wall divides is refused (`exterior-ring-subdivided`), since nothing says
 * which side is the building.
 *
 * **A small gap in the shell.** The drawing stops a free wall end flush at its end point, so two ends
 * that nearly meet leave the ring open. When joining the walls with their free ends square-capped
 * (half a thickness past the end point, `joinWallSetAcrossGaps`) closes a building that the flush
 * join leaves open, the storey is read from that join: the gap is measured as if it were closed.
 * Otherwise the flush join is the reading, so a free-standing run keeps its drawn length and a wing
 * wall that stops just short of the far side does not divide the floor. A gap wider than the caps
 * is an open shell.
 *
 * A storey with no floor that counts is `no-closed-exterior-ring` (walls-first plans whose shell
 * is an unjoined run, room-only sketches, open sites, rings with every room outside them). The
 * figure is never guessed (ADR 0005).
 *
 * ## Exact, bounded
 *
 * Every area is a loop's closed-form signed area (`loopArea`: a shoelace plus each arc's
 * circular segment), never a tessellation and never a bounding box. The work is counted and
 * capped BEFORE it runs, with the same counts the walled-face rules charge
 * (`src/analyze/wall-faces.ts`): the segments and segment contacts before the joinery, then the
 * containment tests (loops × outline edges), then the floors against the rooms (floors × rooms) and
 * each overlap measured, with the net area's own counts (`src/analyze/net-area.ts`). An overlap is
 * measured only where the two boxes leave it open, the likeliest room first, and the first room
 * that stands on a floor settles it. Past a cap the figure is refused
 * (`too-much-work`), never approximated; a sum that comes out negative or not finite (a sign that a
 * configuration defeated the joinery) is `inconsistent`.
 *
 * **Where it runs.** `describe()` (its storey summary; `validateIntent` reads it there), and
 * `lint()` through {@link exteriorRuns}, the same tree read for what the figure does not add
 * (`src/analyze/open-shell.ts`). It is never computed inside `compile()`: the accessible-SVG caption (`compile(…, { accessible:
 * true })` → `captionForPlan`, `src/describe/caption.ts`) reads only the plan name, the rooms, the
 * centreline total and the entrances, and that module does not import this one. So `compile()`'s step and drawing budgets need no charge
 * for it (`test/brief-bound-caption.test.ts` counts zero calls there). Measured on the 300-ring
 * stress plan (300 free-standing closed exterior rings): this rule ~36 ms of a ~48 ms
 * `describe()`; `compile(…, { accessible: true })` ~39 ms against ~35 ms without the caption.
 *
 * `inconsistent` is a guard, not a reachable outcome from source: the joinery's loops never
 * cross, so every loop standing in a hole is smaller than it and the sum is non-negative, and
 * every coordinate is finite within `MODEL_RANGE_MM`. It stays so that no future joinery
 * change can print a negative or non-finite figure.
 *
 * Pure, synchronous, deterministic: the joinery's own order, then loops by size.
 */

import type { Point } from "../ast.js";
import { segmentsOfWall } from "../geometry.js";
import { arcPointAt } from "../geometry/arc.js";
import { type EdgeLoop, edgeMid, loopArea, loopBBox, loopWinding } from "../geometry/band.js";
import type { GridBox } from "../geometry/grid-index.js";
import { roomAreaMm2, roomExtent } from "../geometry/room-ring.js";
import type { RRoom, RWall } from "../ir.js";
import { type JoinedWallSet, joinWallSet, joinWallSetAcrossGaps } from "../wall-lowering.js";
import {
  boxesMeet,
  curvesOfLoop,
  MAX_NET_CURVES,
  MAX_NET_PROBE_WORK,
  netAreaPairWork,
  netAreaProbeWork,
  pieceCount,
  type RoomRegion,
  regionBoundary,
  roomRegion,
  splitCurves,
} from "./net-area.js";
import { isOpenAir } from "./rooms.js";
import { MAX_FACE_WALL_SEGMENTS, MAX_WALL_CONTACTS, wallContacts } from "./wall-faces.js";

/** Why a storey has no gross internal area (see the module header). */
export type GrossAreaReason =
  | "no-closed-exterior-ring"
  | "exterior-ring-subdivided"
  | "nested-exterior-rings"
  | "too-much-work"
  | "inconsistent";

/** Every {@link GrossAreaReason}, in a fixed order (for docs and tests). */
export const GROSS_AREA_REASONS: readonly GrossAreaReason[] = [
  "no-closed-exterior-ring",
  "exterior-ring-subdivided",
  "nested-exterior-rings",
  "too-much-work",
  "inconsistent",
];

/** A storey's gross internal area in mm² and how many floors it sums, or why there is none. */
export type GrossArea = { ok: true; mm2: number; floors: number } | { ok: false; reason: GrossAreaReason };

/**
 * The most containment tests (outline loops × outline edges) one storey's figure may cost. The
 * exterior walls of a shipped storey join into a handful of loops; this is far above any.
 */
export const MAX_GROSS_AREA_TESTS = 4_000_000;

const segmentCount = (walls: readonly RWall[]): number =>
  walls.reduce((n, w) => n + (w.closed && w.points.length > 2 ? w.points.length : Math.max(0, w.points.length - 1)), 0);

/** The storey's exterior walls joined into nesting loops: one reading, two readers. */
interface ExteriorTree {
  shell: RWall[];
  outline: EdgeLoop[];
  /** Each loop's signed area: positive for an outer loop, negative for a hole. */
  signed: number[];
  boxes: GridBox[];
  /** Each loop's parent in {@link outline}, `-1` for an outermost loop. */
  parent: number[];
  children: number[][];
  /** The edges of {@link outline}, the count the containment tests are charged by. */
  edges: number;
}

/**
 * One storey's tree, kept for the two readers of one `ir.walls`: `describe()` asks for the figure and
 * for what it leaves out, and the joinery need not run twice. That array is never written after resolve.
 */
const TREES = new WeakMap<readonly RWall[], ExteriorTree | "too-much-work" | null>();

/** {@link buildExteriorTree}, once per storey's walls. */
function exteriorTree(walls: readonly RWall[]): ExteriorTree | "too-much-work" | null {
  if (!TREES.has(walls)) TREES.set(walls, buildExteriorTree(walls));
  return TREES.get(walls) ?? null;
}

/** The exterior outline as a tree (see the module header): `null` when the storey has no exterior
 *  band at all, `"too-much-work"` past a cap. */
function buildExteriorTree(walls: readonly RWall[]): ExteriorTree | "too-much-work" | null {
  const shell = walls.filter((w) => w.category === "exterior" && w.thickness > 0);
  if (shell.length === 0) return null;
  // Charged before the joinery, with the walled-face rules' own counts.
  if (segmentCount(shell) > MAX_FACE_WALL_SEGMENTS) return "too-much-work";
  if (wallContacts(shell, MAX_WALL_CONTACTS) > MAX_WALL_CONTACTS) return "too-much-work";
  // The band before any opening is cut: a door in the shell leaves the enclosure closed.
  const solid = shell.map((w) => ({ ...w, openings: [] }));
  const flush = treeOf(shell, joinWallSet(solid, []));
  // Closed walls alone have no free end to carry across a gap.
  if (flush === null || flush === "too-much-work" || shell.every((w) => w.closed)) return flush;
  const across = treeOf(shell, joinWallSetAcrossGaps(solid));
  if (across === null || across === "too-much-work") return flush;
  return closedBuildings(across) > closedBuildings(flush) ? across : flush;
}

/** How many outermost loops enclose anything. */
const closedBuildings = ({ parent, children }: ExteriorTree): number =>
  parent.filter((p, i) => p === -1 && children[i]!.length > 0).length;

/** One join's outline, nested into a tree. */
function treeOf(shell: RWall[], joined: JoinedWallSet | null): ExteriorTree | "too-much-work" | null {
  if (!joined) return null;
  const outline = joined.result.outline.filter((l) => l.length > 0);
  const edges = outline.reduce((n, l) => n + l.length, 0);
  // Charged before the containment pass: each loop is tested against every larger loop.
  if (outline.length * edges > MAX_GROSS_AREA_TESTS) return "too-much-work";

  const signed = outline.map(loopArea);
  const boxes = outline.map(loopBBox);
  // Smallest first, so the first larger loop that winds round a point is its parent.
  const rank = outline.map((_, i) => i).sort((a, b) => Math.abs(signed[a]!) - Math.abs(signed[b]!) || a - b);
  const rankOf = new Array<number>(outline.length);
  rank.forEach((i, r) => {
    rankOf[i] = r;
  });
  // A loop's parent: the smallest other loop around the middle of its first edge. The loops
  // never cross, so every point of a loop has the same parent.
  const parent = outline.map((l, i) => {
    const p = edgeMid(l[0]!);
    for (let r = rankOf[i]! + 1; r < rank.length; r++) {
      const j = rank[r]!;
      const b = boxes[j]!;
      if (p.x < b.minX || p.x > b.maxX || p.y < b.minY || p.y > b.maxY) continue;
      if (loopWinding(outline[j]!, p) !== 0) return j;
    }
    return -1;
  });
  const children = outline.map(() => [] as number[]);
  parent.forEach((pj, i) => {
    if (pj >= 0) children[pj]!.push(i);
  });
  return { shell, outline, signed, boxes, parent, children, edges };
}

/** Outer faces of closed buildings, including the faces looking into a courtyard.
 * A detached run encloses nothing. A pavilion nested in a court is a building again. */
export function buildingOutlines(walls: readonly RWall[]): EdgeLoop[] | "too-much-work" {
  const tree = exteriorTree(walls);
  if (tree === "too-much-work") return tree;
  if (!tree) return [];
  const { outline, parent, children } = tree;
  const buildings = outline.flatMap((_, i) => (parent[i] === -1 ? [i] : []));
  const loops: EdgeLoop[] = [];
  for (const building of buildings) {
    if (!children[building]!.length) continue;
    loops.push(outline[building]!);
    for (const floor of children[building]!)
      for (const island of children[floor]!)
        for (const court of children[island]!) {
          loops.push(outline[court]!);
          for (const nested of children[court]!) buildings.push(nested);
        }
  }
  return loops;
}

/** The holes of an outermost loop: the floors that building encloses, one unless something divides it. */
const floorsOf = ({ signed, parent, children }: ExteriorTree, building: number): number[] =>
  parent[building] === -1 && signed[building]! > 0 ? children[building]!.filter((c) => signed[c]! < 0) : [];

/** A floor's area: its hole, less every loop standing inside it. */
const floorArea = ({ signed, children }: ExteriorTree, floor: number): number =>
  children[floor]!.reduce((area, c) => area - Math.abs(signed[c]!), Math.abs(signed[floor]!));

/** These floors of the tree summed. */
function sumOfFloors(tree: ExteriorTree, floors: readonly number[]): GrossArea {
  if (floors.length === 0) return { ok: false, reason: "no-closed-exterior-ring" };
  if (floors.some((f) => holdsNested(tree, f))) return { ok: false, reason: "nested-exterior-rings" };
  const mm2 = floors.reduce((sum, f) => sum + floorArea(tree, f), 0);
  // A sign that a configuration defeated the joinery; never printed as a figure.
  if (!Number.isFinite(mm2) || mm2 < 0) return { ok: false, reason: "inconsistent" };
  return { ok: true, mm2, floors: floors.length };
}

/** Is anything enclosed inside a courtyard ring standing on this floor? A pavilion in the court is a
 *  second building whose floor this rule does not read. */
const holdsNested = ({ children }: ExteriorTree, floor: number): boolean =>
  children[floor]!.some((ring) => children[ring]!.some((court) => children[court]!.length > 0));

/** An indoor room to test floors against; its region is built when a floor first needs it. */
interface Candidate {
  box: GridBox;
  gross: number;
  region: () => RoomRegion;
}

function candidate(r: RRoom): Candidate {
  let region: RoomRegion | undefined;
  return {
    box: roomExtent(r),
    gross: roomAreaMm2(r),
    region: () => {
      region ??= roomRegion(r);
      return region;
    },
  };
}

const boxOverlap = (a: GridBox, b: GridBox): number =>
  Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)) *
  Math.max(0, Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY));

/** The floors an indoor room stands on: it overlaps the floor by at least half of the smaller of the two. */
function floorsWithRooms(
  tree: ExteriorTree,
  floors: readonly number[],
  indoor: readonly RRoom[],
): number[] | "too-much-work" {
  // Charged before the walk: each floor's box is read against every room's.
  if (floors.length * indoor.length > MAX_GROSS_AREA_TESTS) return "too-much-work";
  const rooms = indoor.map(candidate).filter((r) => r.gross > 0);
  const budget = { left: MAX_NET_PROBE_WORK };
  const out: number[] = [];
  for (const f of floors) {
    const stands = roomStandsOn(tree, f, rooms, budget);
    if (stands === "too-much-work") return stands;
    if (stands) out.push(f);
  }
  return out;
}

/**
 * Does any of `rooms` stand on this floor? The boxes bound each overlap from above, which settles
 * most rooms; the others are measured, the likeliest first, until one stands there. A room that
 * would cost more than is left is passed over, and only leaves the question open if no other stands.
 */
function roomStandsOn(
  tree: ExteriorTree,
  floor: number,
  rooms: readonly Candidate[],
  budget: { left: number },
): boolean | "too-much-work" {
  const area = floorArea(tree, floor);
  // Not an area at all: counted, so the sum refuses it.
  if (!(area >= 0)) return true;
  const likely: Array<{ room: Candidate; smaller: number; share: number }> = [];
  for (const room of rooms) {
    const smaller = Math.min(room.gross, area);
    const share = boxOverlap(room.box, tree.boxes[floor]!) / smaller;
    if (share >= 0.5) likely.push({ room, smaller, share });
  }
  likely.sort((a, b) => b.share - a.share);
  let refused = false;
  for (const { room, smaller } of likely) {
    const overlap = overlapWithFloor(tree, floor, room, budget);
    if (overlap === "too-much-work") refused = true;
    else if (2 * overlap >= smaller) return true;
  }
  return refused ? "too-much-work" : false;
}

/** The area of a room's outline over a floor, exact. Each part of the work is taken from `budget` before it runs. */
function overlapWithFloor(
  { outline, children, boxes }: ExteriorTree,
  floor: number,
  room: Candidate,
  budget: { left: number },
): number | "too-much-work" {
  const pay = (units: number): boolean => {
    if (units > budget.left) return false;
    budget.left -= units;
    return true;
  };
  const hole = outline[floor]!;
  const standing = children[floor]!.filter((c) => boxesMeet(boxes[c]!, room.box, 0)).map((c) => outline[c]!);
  const edges = standing.reduce((n, l) => n + l.length, hole.length);
  if (!pay(edges)) return "too-much-work";
  const { curves: own, inside, insideCost } = room.region();
  // An edge clear of the room bounds no part of the overlap.
  const curves = [...own, ...[hole, ...standing].flatMap(curvesOfLoop).filter((c) => boxesMeet(c.box, room.box, 0))];
  if (curves.length > MAX_NET_CURVES || !pay(netAreaPairWork(curves.length))) return "too-much-work";
  const splits = splitCurves(curves);
  if (!pay(netAreaProbeWork(pieceCount(splits), edges, insideCost))) return "too-much-work";
  return regionBoundary(
    curves,
    (p) => inside(p) && loopWinding(hole, p) !== 0 && standing.every((l) => loopWinding(l, p) === 0),
    { x: room.box.minX, y: room.box.minY },
    undefined,
    splits,
  );
}

/** The gross internal area of one storey's walls, on the floors its indoor `rooms` stand on (see the module header). */
export function grossInternalArea(walls: readonly RWall[], rooms: readonly RRoom[] = []): GrossArea {
  const tree = exteriorTree(walls);
  if (tree === null) return { ok: false, reason: "no-closed-exterior-ring" };
  if (tree === "too-much-work") return { ok: false, reason: "too-much-work" };
  const buildings = tree.outline.map((_, i) => floorsOf(tree, i));
  const floors = buildings.flat();
  const indoor = rooms.filter((r) => !isOpenAir(r));
  if (indoor.length === 0) {
    if (buildings.some((b) => b.length > 1)) return { ok: false, reason: "exterior-ring-subdivided" };
    return sumOfFloors(tree, floors);
  }
  const counted = floorsWithRooms(tree, floors, indoor);
  if (counted === "too-much-work") return { ok: false, reason: counted };
  // With no room on any floor, a ring in a court is still the reason there is no figure.
  if (counted.length === 0 && floors.some((f) => holdsNested(tree, f)))
    return { ok: false, reason: "nested-exterior-rings" };
  return sumOfFloors(tree, counted);
}

/** A point on a wall's centreline, inside its band and clear of its ends. */
function wallBodyPoint(w: RWall): Point | null {
  const s = segmentsOfWall(w).find((x) => x.a.x !== x.b.x || x.a.y !== x.b.y || x.arc);
  if (!s) return null;
  return s.arc ? arcPointAt(s.arc, 0.5) : { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
}

/** The storey's exterior walls by the building they form, and the closed rings among them. */
export interface ExteriorRuns {
  /** One entry per outermost loop, as the walls that form it, in wall order. A wall standing free
   *  inside a ring reads as that loop's too: the room it stands on is what sets it apart. */
  runs: Array<{ walls: RWall[]; closes: boolean }>;
  /** Does any ring close on the storey? */
  rings: boolean;
}

/**
 * The exterior walls on {@link grossInternalArea}'s own reading: each outermost loop as the walls
 * that form it, and whether it holds a hole, so whether any of it adds to the figure. A storey of
 * closed walls alone has no end to read, and gets nothing. `"too-much-work"` past a cap, charged
 * before the work. `src/analyze/open-shell.ts` judges which walls of these are a shell left open.
 */
export function exteriorRuns(walls: readonly RWall[]): ExteriorRuns | "too-much-work" {
  const tree = exteriorTree(walls);
  const none: ExteriorRuns = { runs: [], rings: false };
  if (tree === null) return none;
  if (tree === "too-much-work") return tree;
  const { shell, outline, signed, boxes, parent, children, edges } = tree;
  const outer = outline.flatMap((_, i) => (parent[i] === -1 && signed[i]! > 0 ? [i] : []));
  if (outer.length === 0 || shell.every((w) => w.closed)) return none;
  // Charged before the walk: a wall is tested against each loop until one holds it.
  if (shell.length * edges > MAX_GROSS_AREA_TESTS) return "too-much-work";
  const runs = new Map<number, RWall[]>(outer.map((i) => [i, []]));
  for (const w of shell) {
    const p = wallBodyPoint(w);
    if (!p) continue;
    for (const i of outer) {
      const b = boxes[i]!;
      if (p.x < b.minX || p.x > b.maxX || p.y < b.minY || p.y > b.maxY) continue;
      if (loopWinding(outline[i]!, p) === 0) continue;
      runs.get(i)!.push(w);
      break;
    }
  }
  return {
    runs: outer
      .filter((i) => runs.get(i)!.length > 0)
      .map((i) => ({ walls: runs.get(i)!, closes: children[i]!.some((c) => signed[c]! < 0) })),
    rings: signed.some((a) => a < 0),
  };
}
