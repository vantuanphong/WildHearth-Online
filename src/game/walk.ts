type Point = [x: number, y: number];
/** Asked by cell, not by pixel. */
export type Blocked = (cx: number, cy: number) => boolean;

const CELL = 10;
/** How far aside of the straight line somebody looks for a way round. */
const DETOUR = 260;
const AROUND: Array<[number, number, number]> = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];

/** What stands in the way, looked up once per spot. Make a new one when something was moved. */
export function rememberBlocked(look: (x: number, y: number) => boolean): Blocked {
  const known = new Map<number, boolean>();
  return (cx, cy) => {
    const key = (cx + 5000) * 20000 + cy + 10000;
    let is = known.get(key);
    if (is === undefined) known.set(key, (is = look(cx * CELL, cy * CELL)));
    return is;
  };
}

const cell = (v: number) => Math.round(v / CELL);

export function isClear(blocked: Blocked, [ax, ay]: Point, [bx, by]: Point): boolean {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / (CELL / 4)) || 1;
  for (let i = 0; i <= n; i += 1) if (blocked(cell(ax + ((bx - ax) * i) / n), cell(ay + ((by - ay) * i) / n))) return false;
  return true;
}

/** The nearest spot with room to stand. */
export function findRoom(blocked: Blocked, x: number, y: number): Point {
  const [cx, cy] = [cell(x), cell(y)];
  if (!blocked(cx, cy)) return [x, y];
  let best: Point = [x, y];
  let far = Infinity;
  for (let dx = -8; dx <= 8; dx += 1) {
    for (let dy = -8; dy <= 8; dy += 1) {
      const d = Math.hypot((cx + dx) * CELL - x, (cy + dy) * CELL - y);
      if (d < far && !blocked(cx + dx, cy + dy)) [best, far] = [[(cx + dx) * CELL, (cy + dy) * CELL], d];
    }
  }
  return best;
}

/** The corners to walk by, the last being the goal itself. Null when there is no way there. */
export function findWay(blocked: Blocked, from: Point, to: Point): Point[] | null {
  if (isClear(blocked, from, to)) return [to];
  const start = findRoom(blocked, ...from).map(cell) as Point;
  const goal = findRoom(blocked, ...to).map(cell) as Point;
  const room = DETOUR / CELL;
  const [x0, y0] = [Math.min(start[0], goal[0]) - room, Math.min(start[1], goal[1]) - room];
  const w = Math.max(start[0], goal[0]) + room - x0 + 1;
  const h = Math.max(start[1], goal[1]) + room - y0 + 1;
  const at = (x: number, y: number) => (y - y0) * w + x - x0;
  const cost = new Float32Array(w * h).fill(Infinity);
  const back = new Int32Array(w * h).fill(-1);
  const done = new Uint8Array(w * h);
  // A binary heap of [guess, index]
  const heap: Point[] = [];
  const push = (item: Point) => {
    let i = heap.push(item) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up][0] <= item[0]) break;
      heap[i] = heap[up];
      i = up;
    }
    heap[i] = item;
  };
  const pop = (): Point => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let kid = i * 2 + 1;
        if (kid >= heap.length) break;
        if (kid + 1 < heap.length && heap[kid + 1][0] < heap[kid][0]) kid += 1;
        if (heap[kid][0] >= last[0]) break;
        heap[i] = heap[kid];
        i = kid;
      }
      heap[i] = last;
    }
    return top;
  };
  const end = at(...goal);
  cost[at(...start)] = 0;
  push([0, at(...start)]);
  while (heap.length) {
    const [, now] = pop();
    if (now === end) break;
    if (done[now]) continue;
    done[now] = 1;
    const x = (now % w) + x0;
    const y = Math.floor(now / w) + y0;
    for (const [dx, dy, step] of AROUND) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx < x0 || ny < y0 || nx >= x0 + w || ny >= y0 + h || blocked(nx, ny)) continue;
      // No squeezing between two corners
      if (dx && dy && (blocked(x + dx, y) || blocked(x, y + dy))) continue;
      const next = at(nx, ny);
      const sum = cost[now] + step;
      if (sum >= cost[next]) continue;
      cost[next] = sum;
      back[next] = now;
      push([sum + Math.hypot(goal[0] - nx, goal[1] - ny), next]);
    }
  }
  if (cost[end] === Infinity) return null;
  const cells: Point[] = [];
  for (let i = end; i >= 0; i = back[i]) cells.unshift([((i % w) + x0) * CELL, (Math.floor(i / w) + y0) * CELL]);
  // Straight on for as long as nothing is in the way
  const stops: Point[] = [from, ...cells.slice(1), to];
  const way: Point[] = [];
  let here = 0;
  while (here < stops.length - 1) {
    let next = here + 1;
    while (next < stops.length - 1 && isClear(blocked, stops[here], stops[next + 1])) next += 1;
    way.push(stops[next]);
    here = next;
  }
  return way;
}
