"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { WhiteKnightIcon } from "./ChessPieceIcons";

type Cell = { col: number; row: number };

type TourStyle = CSSProperties & {
  "--chess-tour-delay": string;
  "--chess-tour-duration"?: string;
};

type Hop = {
  from: Cell;
  to: Cell;
  startMs: number;
  durationMs: number;
};

const TITLE = "/chess";
const GLYPH_WIDTH = 5;
const GLYPH_HEIGHT = 7;
const GLYPH_GAP = 1;
const MARGIN = 1;
const COLS =
  MARGIN * 2 + TITLE.length * GLYPH_WIDTH + (TITLE.length - 1) * GLYPH_GAP;
const ROWS = GLYPH_HEIGHT + MARGIN * 2;
const CELL = 10;
const SQUARE_INSET = 0.6;
const KNIGHT_SIZE = CELL * 2.2;
// Room for the resting knight, which is larger than its corner square.
const VIEW_PADDING = (KNIGHT_SIZE - CELL) / 2;
const TOUR_MOVE_MS = 3600;
// A short pause on every landing so each jump reads as a move.
const HOP_HOLD_MS = 50;
const HOP_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

const GLYPHS: Record<string, string[]> = {
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  c: [".....", ".....", ".####", "#....", "#....", "#....", ".####"],
  h: ["#....", "#....", "#.##.", "##..#", "#...#", "#...#", "#...#"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".####"],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
};

const KNIGHT_OFFSETS = [
  [1, -2],
  [2, -1],
  [2, 1],
  [1, 2],
  [-1, 2],
  [-2, 1],
  [-2, -1],
  [-1, -2],
];

const START_CELL: Cell = { col: 0, row: ROWS - 1 };
const REST_CELL: Cell = { col: COLS - 1, row: ROWS - 1 };

const toKey = ({ col, row }: Cell) => row * COLS + col;
const fromKey = (key: number): Cell => ({
  col: key % COLS,
  row: Math.floor(key / COLS),
});

const getLetterCellKeys = () =>
  TITLE.split("").map((character, letterIndex) => {
    const left = MARGIN + letterIndex * (GLYPH_WIDTH + GLYPH_GAP);
    const keys: number[] = [];

    GLYPHS[character].forEach((line, rowOffset) => {
      line.split("").forEach((pixel, colOffset) => {
        if (pixel === "#") {
          keys.push(toKey({ col: left + colOffset, row: MARGIN + rowOffset }));
        }
      });
    });

    return keys;
  });

const getKnightNeighbors = ({ col, row }: Cell) =>
  KNIGHT_OFFSETS.map(([dc, dr]) => ({ col: col + dc, row: row + dr })).filter(
    (cell) =>
      cell.col >= 0 && cell.col < COLS && cell.row >= 0 && cell.row < ROWS,
  );

// Level-by-level BFS so ties at equal distance resolve in reading order,
// which keeps the knight sweeping each letter left to right.
const findKnightPath = (start: Cell, targets: Set<number>) => {
  const parents = new Map<number, number>([[toKey(start), -1]]);
  let frontier = [toKey(start)];

  while (frontier.length > 0) {
    const nextFrontier: number[] = [];

    for (const key of frontier) {
      for (const neighbor of getKnightNeighbors(fromKey(key))) {
        const neighborKey = toKey(neighbor);
        if (!parents.has(neighborKey)) {
          parents.set(neighborKey, key);
          nextFrontier.push(neighborKey);
        }
      }
    }

    const reached = nextFrontier
      .filter((key) => targets.has(key))
      .sort((left, right) => {
        const leftCell = fromKey(left);
        const rightCell = fromKey(right);
        return leftCell.col - rightCell.col || leftCell.row - rightCell.row;
      });

    if (reached.length > 0) {
      const path: Cell[] = [];
      let cursor = reached[0];
      while (cursor !== toKey(start)) {
        path.unshift(fromKey(cursor));
        cursor = parents.get(cursor) ?? toKey(start);
      }
      return path;
    }

    frontier = nextFrontier;
  }

  return [];
};

const buildTour = () => {
  const letters = getLetterCellKeys();
  const letterKeys = new Set(letters.flat());
  const litAtHop = new Map<number, number>();
  const cells: Cell[] = [];
  let position = START_CELL;

  const walk = (path: Cell[]) => {
    for (const cell of path) {
      cells.push(cell);
      const key = toKey(cell);
      if (letterKeys.has(key) && !litAtHop.has(key)) {
        litAtHop.set(key, cells.length - 1);
      }
      position = cell;
    }
  };

  for (const letter of letters) {
    let remaining = new Set(letter.filter((key) => !litAtHop.has(key)));
    while (remaining.size > 0) {
      walk(findKnightPath(position, remaining));
      remaining = new Set([...remaining].filter((key) => !litAtHop.has(key)));
    }
  }
  walk(findKnightPath(position, new Set([toKey(REST_CELL)])));

  // Hops start slow enough to read as jumps, then accelerate.
  const weights = cells.map((_, index) =>
    Math.exp((-2.4 * index) / cells.length),
  );
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let elapsed = 0;
  // Whole milliseconds: Math.exp can differ in the last bits between the
  // server and browser engines, which would break hydration of the styles.
  const hops: Hop[] = cells.map((to, index) => {
    const startMs = Math.round(elapsed);
    elapsed += (TOUR_MOVE_MS * weights[index]) / totalWeight;
    const durationMs = Math.round(elapsed) - startMs;
    elapsed += HOP_HOLD_MS;
    return {
      from: index === 0 ? START_CELL : cells[index - 1],
      to,
      startMs,
      durationMs,
    };
  });

  const litCells = [...litAtHop.entries()].map(([key, hopIndex]) => ({
    cell: fromKey(key),
    landMs: hops[hopIndex].startMs + hops[hopIndex].durationMs,
  }));

  return { hops, litCells, totalMs: Math.round(elapsed) };
};

const TOUR = buildTour();

const getTourStyle = (delayMs: number, durationMs?: number): TourStyle => ({
  "--chess-tour-delay": `${delayMs}ms`,
  ...(durationMs === undefined
    ? {}
    : { "--chess-tour-duration": `${durationMs}ms` }),
});

const center = (value: number) => value * CELL + CELL / 2;

const getTrailPath = ({ from, to }: Hop) => {
  const longLegIsHorizontal = Math.abs(to.col - from.col) === 2;
  const corner = longLegIsHorizontal
    ? { col: to.col, row: from.row }
    : { col: from.col, row: to.row };
  return `M${center(from.col)} ${center(from.row)}L${center(corner.col)} ${center(corner.row)}L${center(to.col)} ${center(to.row)}`;
};

const toTransform = (cell: Cell, scale = 1) =>
  `translate(${center(cell.col)}px, ${center(cell.row)}px) scale(${scale})`;

const getKnightKeyframes = (): Keyframe[] => {
  const keyframes: Keyframe[] = [
    { offset: 0, transform: toTransform(START_CELL), easing: HOP_EASING },
  ];

  for (const hop of TOUR.hops) {
    const midCell = {
      col: (hop.from.col + hop.to.col) / 2,
      row: (hop.from.row + hop.to.row) / 2,
    };
    keyframes.push(
      {
        offset: (hop.startMs + hop.durationMs / 2) / TOUR.totalMs,
        transform: toTransform(midCell, 1.3),
        easing: HOP_EASING,
      },
      {
        offset: (hop.startMs + hop.durationMs) / TOUR.totalMs,
        transform: toTransform(hop.to),
      },
      {
        offset: Math.min(
          (hop.startMs + hop.durationMs + HOP_HOLD_MS) / TOUR.totalMs,
          1,
        ),
        transform: toTransform(hop.to),
        easing: HOP_EASING,
      },
    );
  }

  return keyframes;
};

const ChessKnightTourTitle = () => {
  const [runId, setRunId] = useState(0);
  const knightRef = useRef<SVGGElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const knight = knightRef.current;
    if (!knight) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      knight.style.transform = toTransform(REST_CELL);
      return;
    }

    const animation = knight.animate(getKnightKeyframes(), {
      duration: TOUR.totalMs,
      fill: "both",
    });
    // The CSS square and trail animations wait, paused, until the knight's
    // clock starts here; otherwise they run ahead while the page hydrates.
    knight.ownerSVGElement?.setAttribute("data-running", "true");
    // Restart the caption's CSS fade-in on the knight's clock (load and Replay);
    // cancel then play leaves it pending, so both start on the same frame.
    for (const captionAnimation of captionRef.current?.getAnimations() ?? []) {
      captionAnimation.cancel();
      captionAnimation.play();
    }

    return () => animation.cancel();
  }, [runId]);

  return (
    <header className="chess-tour">
      <h1 className="sr-only">/chess</h1>
      <svg
        key={runId}
        aria-hidden="true"
        className="chess-tour-board"
        viewBox={`${-VIEW_PADDING} ${-VIEW_PADDING} ${COLS * CELL + VIEW_PADDING * 2} ${ROWS * CELL + VIEW_PADDING * 2}`}
      >
        {Array.from({ length: COLS * ROWS }, (_, key) => {
          const { col, row } = fromKey(key);
          return (
            <rect
              key={key}
              className={
                (col + row) % 2 === 0
                  ? "chess-tour-square"
                  : "chess-tour-square chess-tour-square-alt"
              }
              x={col * CELL + SQUARE_INSET / 2}
              y={row * CELL + SQUARE_INSET / 2}
              width={CELL - SQUARE_INSET}
              height={CELL - SQUARE_INSET}
            />
          );
        })}
        {TOUR.hops.map((hop, index) => (
          <path
            key={index}
            className="chess-tour-trail"
            d={getTrailPath(hop)}
            pathLength={1}
            style={getTourStyle(hop.startMs, hop.durationMs)}
          />
        ))}
        {TOUR.litCells.map(({ cell, landMs }) => (
          <rect
            key={toKey(cell)}
            className="chess-tour-lit"
            x={cell.col * CELL + SQUARE_INSET / 2}
            y={cell.row * CELL + SQUARE_INSET / 2}
            width={CELL - SQUARE_INSET}
            height={CELL - SQUARE_INSET}
            style={getTourStyle(landMs)}
          />
        ))}
        <g
          ref={knightRef}
          className="chess-tour-knight"
          style={{ transform: toTransform(START_CELL) }}
        >
          <WhiteKnightIcon
            x={-KNIGHT_SIZE / 2}
            y={-KNIGHT_SIZE / 2}
            width={KNIGHT_SIZE}
            height={KNIGHT_SIZE}
          />
        </g>
      </svg>
      <p
        ref={captionRef}
        className="chess-tour-caption"
        style={getTourStyle(TOUR.totalMs)}
      >
        Spelled in {TOUR.hops.length} knight moves
        <span aria-hidden="true"> · </span>
        <button
          type="button"
          className="chess-tour-replay"
          onClick={() => setRunId((current) => current + 1)}
        >
          Replay
        </button>
      </p>
    </header>
  );
};

export default ChessKnightTourTitle;
