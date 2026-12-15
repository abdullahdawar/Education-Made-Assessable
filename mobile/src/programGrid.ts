// Grade 4 activity interpreter from 3fa48fb, with local Direction type.
type Direction = "up" | "down" | "left" | "right";

export interface ProgramGrid {
  columns: number;
  rows: number;
  start: number;
  goal: number;
  blocked?: number[] | null;
  commands: { direction: Direction; repeat: number }[];
  maxBlocks: number;
}

const offsets: Record<Direction, readonly [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export function runProgram(grid: ProgramGrid, blocks: readonly number[]) {
  let position = grid.start;
  const visited = [position];
  if (blocks.length > grid.maxBlocks)
    return { position, visited, collision: true };
  for (const block of blocks) {
    const command = grid.commands[block];
    if (!command) return { position, visited, collision: true };
    const [dx, dy] = offsets[command.direction];
    for (let step = 0; step < command.repeat; step++) {
      const x = (position % grid.columns) + dx;
      const y = Math.floor(position / grid.columns) + dy;
      const next = y * grid.columns + x;
      if (
        x < 0 ||
        x >= grid.columns ||
        y < 0 ||
        y >= grid.rows ||
        grid.blocked?.includes(next)
      ) {
        return { position, visited, collision: true };
      }
      position = next;
      visited.push(position);
    }
  }
  return { position, visited, collision: false };
}
