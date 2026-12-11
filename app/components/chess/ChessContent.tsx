import React, { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { ToastContainer, toast, Slide } from "react-toastify";
import ChessVersionInfo, {
  type ChessMetadata,
  type ChessVersionMetadata,
} from "./ChessVersionInfo";
import { FaChevronDown } from "react-icons/fa6";
import { PawnIcon } from "./ChessPieceIcons";
import ChessIntro from "./ChessIntro";
import { CONTROL_LABEL_CLASS } from "./chessStyles";
import InfoTooltip from "@/app/components/shared/feedback/InfoTooltip";
import DropdownField from "@/app/components/shared/ui/DropdownField";
import { useNotifications } from "@/app/components/shared/feedback/NotificationProvider";

type ChessBotOption = {
  label: string;
  apiVersion: string;
  value: string;
};

type PlayerColor = "w" | "b";

type ChessApiDebugDetails = Record<string, unknown>;

type DebugDetailItem = {
  label: string;
  tooltip?: React.ReactNode;
  value: unknown;
};

type BoardHistoryEntry = {
  ply: number;
  actor: "Player" | "Bot";
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  botVersion?: string;
  debug?: ChessApiDebug;
};

type ChessApiDebug = {
  version?: string;
  engine?: string;
  selected_move_uci?: string;
  selected_move_san?: string;
  score?: number;
  completed_depth?: number;
  time_limit_seconds?: number;
  timed_out?: boolean;
  moves_evaluated?: number;
  nodes_searched?: number;
  tt_entries?: number;
  tt_probes?: number;
  tt_hits?: number;
  tt_cutoffs?: number;
  opening_book?: ChessApiDebugDetails;
  tt_context?: ChessApiDebugDetails;
  processing_time?: number;
  status?: number;
  reason?: string;
  [key: string]: unknown;
};

type ChessApiResponse = {
  move?: string;
  processing_time?: number;
  debug?: ChessApiDebug;
  error?: string;
};

type ChessApiRequestPayload = {
  fen: string;
  game_id?: string;
  reset_context?: boolean;
};

type ChessMetadataResponse = ChessMetadata;

const CHESS_API_BASE_URL = "https://chess.sneakyowl.net";
const CHESS_METADATA_URL = `${CHESS_API_BASE_URL}/api/chess/metadata`;
const STARTING_FEN = new Chess().fen();
const BOARD_CONTAINER_CLASS =
  "mx-auto w-full max-w-[500px] items-center justify-center text-center";
const CHESS_V0_BASELINE: ChessVersionMetadata = {
  version: "v0",
  served: true,
  summary:
    "Just a chess bot that checks every legal move, then full-sends one at random.",
  hypotheses: [
    "Surely random is better than doing absolutely nothing... right?",
  ],
  evaluation_opponents: {
    "stockfish-1350": {
      text: "Why would anyone expect random nonsense to survive Stockfish? 0.0",
    },
  },
  limitations: [
    "Zero brain cells. It just moves and prays that you blunder harder than random play.",
  ],
};

const createGameId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const formatDebugValue = (value: unknown) => {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value.toLocaleString() : value.toFixed(3);
  }

  if (typeof value === "boolean") {
    return value ? "yes" : "no";
  }

  if (value === null || value === undefined || value === "") {
    return "n/a";
  }

  return String(value);
};

const getNumberDebugValue = (
  debug: ChessApiDebug | undefined,
  key: keyof ChessApiDebug,
) => {
  const value = debug?.[key];
  return typeof value === "number" ? value : undefined;
};

const getDetailValue = (
  details: ChessApiDebugDetails | undefined,
  key: string,
) => details?.[key];

const getUciFromMove = ({
  from,
  to,
  promotion,
}: {
  from: string;
  to: string;
  promotion?: string;
}) => `${from}${to}${promotion ?? ""}`;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const getVersionSortValue = (version: string) =>
  version
    .replace(/^v/i, "")
    .split(".")
    .map((part) => Number.parseInt(part, 10) || 0);

const compareVersionsDescending = (
  leftVersion: string,
  rightVersion: string,
) => {
  const leftParts = getVersionSortValue(leftVersion);
  const rightParts = getVersionSortValue(rightVersion);
  const maxLength = Math.max(leftParts.length, rightParts.length);

  for (let index = 0; index < maxLength; index += 1) {
    const difference = (rightParts[index] ?? 0) - (leftParts[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
};

const getEvalFillPercentage = (whitePerspectiveScore: number) => {
  const absScore = Math.abs(whitePerspectiveScore);

  if (absScore >= 999000) {
    return whitePerspectiveScore >= 0 ? 100 : 0;
  }

  if (absScore >= 500) {
    const extraFill = ((absScore - 500) / (999000 - 500)) * 5;
    const base = 95 + extraFill;
    return whitePerspectiveScore >= 0 ? base : 100 - base;
  }

  const base = 50 + (absScore / 500) * 45;
  return whitePerspectiveScore >= 0 ? base : 100 - base;
};

const SCORE_TOOLTIP_CONTENT = (
  <div className="space-y-3">
    <p className="m-0">
      The engine reports score in centipawns from the side-to-move perspective.
      Just to put that into perspective, a pawn is worth about{" "}
      <strong>100</strong> points.
    </p>
    <p className="m-0">
      For you as the player: A <strong>negative</strong> score is better for
      you, while a <strong>positive</strong> score is better for the agent.
    </p>
    <div>
      <p className="m-0 font-semibold text-[color:var(--site-text-strong)]">
        Quick reference
      </p>
      <div className="mt-2 overflow-hidden rounded-md border border-[color:var(--site-border)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-[color:var(--site-bg-soft)] text-[color:var(--site-text-strong)]">
            <tr>
              <th className="px-2 py-1.5 font-semibold">Score</th>
              <th className="px-2 py-1.5 font-semibold">Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">0 to 30</td>
              <td className="px-2 py-1.5">Roughly equal</td>
            </tr>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">30 to 100</td>
              <td className="px-2 py-1.5">Small edge</td>
            </tr>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">100 to 300</td>
              <td className="px-2 py-1.5">Clear advantage</td>
            </tr>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">300+</td>
              <td className="px-2 py-1.5">Large advantage</td>
            </tr>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">~999999</td>
              <td className="px-2 py-1.5">Forced mate territory</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div>
      <p className="m-0 font-semibold text-[color:var(--site-text-strong)]">
        Piece values
      </p>
      <div className="mt-2 overflow-hidden rounded-md border border-[color:var(--site-border)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-[color:var(--site-bg-soft)] text-[color:var(--site-text-strong)]">
            <tr>
              <th className="px-2 py-1.5 font-semibold">Piece</th>
              <th className="px-2 py-1.5 font-semibold">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">Pawn</td>
              <td className="px-2 py-1.5">100</td>
            </tr>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">Knight</td>
              <td className="px-2 py-1.5">320</td>
            </tr>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">Bishop</td>
              <td className="px-2 py-1.5">330</td>
            </tr>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">Rook</td>
              <td className="px-2 py-1.5">500</td>
            </tr>
            <tr className="border-t border-[color:var(--site-border)]">
              <td className="px-2 py-1.5">Queen</td>
              <td className="px-2 py-1.5">900</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <p className="m-0">
      This is an internal evaluation scale, not a win probability. Because the
      engine is heuristic-driven, treat score values as a rough directional
      signal rather than a precise measurement.
    </p>
  </div>
);

const EvaluationBar = ({
  score,
  playerColor,
}: {
  score: number | undefined;
  playerColor: PlayerColor;
}) => {
  const botColor = playerColor === "w" ? "b" : "w";

  if (typeof score !== "number") {
    return (
      <div className={`${BOARD_CONTAINER_CLASS} mb-2`}>
        <div className="mb-1 flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[color:var(--site-text-muted)]">
          <span>Evaluation</span>
          <span>n/a</span>
        </div>
        <div
          className="h-6 overflow-hidden border-2 border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-soft)]"
          aria-hidden="true"
        >
          <div className="h-full w-full bg-[color:var(--site-text-faint)]" />
        </div>
      </div>
    );
  }

  const whitePerspectiveScore = botColor === "w" ? score : -score;
  const whiteFill = clamp(getEvalFillPercentage(whitePerspectiveScore), 0, 100);
  const userPerspectiveScore =
    playerColor === "w" ? whitePerspectiveScore : -whitePerspectiveScore;
  const absScore = Math.abs(userPerspectiveScore);
  const evaluationText =
    userPerspectiveScore > 0
      ? `You're winning by ${absScore}`
      : userPerspectiveScore < 0
        ? `You're losing by ${absScore}`
        : "Position is equal";

  return (
    <div className={`${BOARD_CONTAINER_CLASS} mb-2`}>
      <div className="mb-1 flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[color:var(--site-text-muted)]">
        <span>Evaluation</span>
        <span>{evaluationText}</span>
      </div>
      <div
        className="flex h-6 overflow-hidden border border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-soft)]"
        aria-hidden="true"
      >
        <div
          className="h-full bg-white transition-[width] duration-200"
          style={{ width: `${whiteFill}%` }}
        />
        <div
          className="h-full bg-black transition-[width] duration-200"
          style={{ width: `${100 - whiteFill}%` }}
        />
      </div>
    </div>
  );
};

const getBooleanLikeValue = (value: unknown) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (normalized === "yes" || normalized === "true") {
      return true;
    }

    if (normalized === "no" || normalized === "false") {
      return false;
    }
  }

  return undefined;
};

const getNumericLikeValue = (value: unknown) => {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? undefined : parsed;
  }

  return undefined;
};

const getDeltaAsBoolean = (beforeValue: unknown, afterValue: unknown) => {
  const before = getNumericLikeValue(beforeValue);
  const after = getNumericLikeValue(afterValue);

  if (typeof before !== "number" || typeof after !== "number") {
    return undefined;
  }

  return after > before;
};

const DebugLabel = ({
  label,
  tooltip,
}: {
  label: string;
  tooltip?: React.ReactNode;
}) => (
  <span className="inline-flex min-h-5 items-center gap-1 text-[color:var(--site-text-muted)]">
    <span>{label}</span>
    {tooltip ? (
      <InfoTooltip
        ariaLabel={`${label} explanation`}
        panelClassName="border border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-elevated)] text-[color:var(--site-text-muted)] shadow-[0_18px_45px_rgba(0,0,0,0.28)]"
        preferredPlacement="top"
        className="shrink-0"
      >
        {tooltip}
      </InfoTooltip>
    ) : null}
  </span>
);

const DebugMetric = ({
  label,
  tooltip,
  value,
}: {
  label: string;
  tooltip?: React.ReactNode;
  value: unknown;
}) => (
  <div className="min-w-0">
    <dt className="text-xs">
      <DebugLabel label={label} tooltip={tooltip} />
    </dt>
    <dd className="mt-1 break-words text-sm font-semibold tabular-nums text-[color:var(--site-text-strong)]">
      {formatDebugValue(value)}
    </dd>
  </div>
);

const DebugDetails = ({
  title,
  summary,
  items,
}: {
  title: string;
  summary?: string;
  items: DebugDetailItem[];
}) => {
  const reportedItems = items.filter(
    ({ value }) => formatDebugValue(value) !== "n/a",
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="min-w-0 text-left">
      <h3 className="text-sm font-semibold text-[color:var(--site-text-strong)]">
        {title}
      </h3>
      {summary ? (
        <p className="mt-2 text-xs leading-5 text-[color:var(--site-text-muted)]">
          {summary}
        </p>
      ) : null}
      <dl className="mt-3 grid gap-x-4 gap-y-3 text-xs text-[color:var(--site-text-muted)] sm:grid-cols-2">
        {reportedItems.map(({ label, tooltip, value }) => (
          <div key={label} className="min-w-0">
            <dt className="break-words">
              <DebugLabel label={label} tooltip={tooltip} />
            </dt>
            <dd className="mt-1 break-words font-medium text-[color:var(--site-text)]">
              {formatDebugValue(value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

const getOpeningBookSummary = (details: ChessApiDebugDetails | undefined) => {
  if (!details) {
    return undefined;
  }

  const matchedPosition = getBooleanLikeValue(
    getDetailValue(details, "matched_position"),
  );
  const selectedMove = getDetailValue(details, "selected_move_uci");
  const skippedReason = getDetailValue(details, "skipped_reason");

  if (matchedPosition && selectedMove) {
    return `This move came from the opening book. The engine matched the current position and selected ${formatDebugValue(
      selectedMove,
    )} without running the main search.`;
  }

  if (skippedReason && formatDebugValue(skippedReason) !== "n/a") {
    return `The opening book did not provide a move for this request: ${formatDebugValue(skippedReason)}.`;
  }

  return "These fields describe the opening-book lookup path that runs before the engine falls back to search.";
};

const getOpeningBookItems = (
  details: ChessApiDebugDetails | undefined,
): DebugDetailItem[] => {
  if (!details) {
    return [
      {
        label: "Debug payload returned",
        tooltip:
          "Whether the API response included the nested opening_book diagnostics object.",
        value: false,
      },
      {
        label: "Opening path",
        tooltip:
          "The C# V3 engine still checks the opening book before search, but the current API payload may not expose the old detailed diagnostics.",
        value: "not reported",
      },
    ];
  }

  const cacheHitThisRequest = getDeltaAsBoolean(
    getDetailValue(details, "cache_hits_before"),
    getDetailValue(details, "cache_hits_after"),
  );
  const cacheMissThisRequest = getDeltaAsBoolean(
    getDetailValue(details, "cache_misses_before"),
    getDetailValue(details, "cache_misses_after"),
  );

  return [
    {
      label: "Book enabled",
      tooltip:
        "Whether opening-book lookup was allowed to run for this request.",
      value: getDetailValue(details, "enabled"),
    },
    {
      label: "Book match found",
      tooltip:
        "Whether the current normalized position existed in the opening-book file.",
      value: getDetailValue(details, "matched_position"),
    },
    {
      label: "Selected book move",
      tooltip: "The move chosen from the opening book in UCI notation.",
      value: getDetailValue(details, "selected_move_uci"),
    },
    {
      label: "Candidate moves",
      tooltip:
        "How many move options were stored for this exact book position.",
      value: getDetailValue(details, "candidate_move_count"),
    },
    {
      label: "Legal book moves",
      tooltip:
        "How many stored book moves were legal in the current board position.",
      value: getDetailValue(details, "legal_candidate_move_count"),
    },
    {
      label: "Cache hit this request",
      tooltip:
        "True means the opening book was already loaded in process memory and this call reused it.",
      value: cacheHitThisRequest,
    },
    {
      label: "Cache miss this request",
      tooltip:
        "True means the loader had to fetch the opening-book data instead of reusing the in-process cache.",
      value: cacheMissThisRequest,
    },
    {
      label: "Loaded from disk this call",
      tooltip:
        "Whether the opening-book file was freshly loaded during this request.",
      value: getDetailValue(details, "lookup_loaded_during_call"),
    },
    {
      label: "Lookup file",
      tooltip: "The backing file used for opening-book lookups.",
      value: getDetailValue(details, "lookup_file"),
    },
    {
      label: "Book positions",
      tooltip:
        "How many distinct normalized positions exist in the lookup file.",
      value: getDetailValue(details, "lookup_position_count"),
    },
    {
      label: "Lookup time",
      tooltip:
        "Time spent preparing the opening-book data for this request. Cached reads are usually near zero.",
      value: getDetailValue(details, "lookup_load_elapsed_seconds"),
    },
    {
      label: "Position key",
      tooltip:
        "The normalized FEN used for lookup. It keeps board layout, side to move, castling rights, and en passant square, but ignores move counters.",
      value: getDetailValue(details, "fen_key"),
    },
    {
      label: "Current piece count",
      tooltip: "The number of pieces currently on the board.",
      value: getDetailValue(details, "position_piece_count"),
    },
    {
      label: "Required piece count",
      tooltip:
        "The opening book only runs when this many pieces remain on the board.",
      value: getDetailValue(details, "requires_full_starting_piece_count"),
    },
    {
      label: "Skipped reason",
      tooltip:
        "Why the opening book did not return a move. n/a means nothing was skipped.",
      value: getDetailValue(details, "skipped_reason"),
    },
  ];
};

const getTtContextSummary = (details: ChessApiDebugDetails | undefined) => {
  if (!details) {
    return undefined;
  }

  const contextCreated = getBooleanLikeValue(
    getDetailValue(details, "context_created"),
  );
  const contextFound = getBooleanLikeValue(
    getDetailValue(details, "context_found"),
  );
  const resetRequested = getBooleanLikeValue(
    getDetailValue(details, "reset_requested"),
  );
  const skippedReason = getDetailValue(details, "skipped_reason");

  if (contextCreated) {
    return `Per-game transposition-table context was enabled and a new context was created for this request${
      resetRequested ? " because a reset was requested" : ""
    }.`;
  }

  if (contextFound) {
    return "Per-game transposition-table context reused an existing saved context for this request.";
  }

  if (skippedReason && formatDebugValue(skippedReason) !== "n/a") {
    return `Context handling was skipped: ${formatDebugValue(skippedReason)}.`;
  }

  return "These fields describe the request-level transposition-table context that can persist engine state across moves in the same game.";
};

const getTtContextItems = (
  details: ChessApiDebugDetails | undefined,
): DebugDetailItem[] => {
  if (!details) {
    return [
      {
        label: "Debug payload returned",
        tooltip:
          "Whether the API response included the nested tt_context diagnostics object.",
        value: false,
      },
      {
        label: "Context path",
        tooltip:
          "The frontend sends game_id and reset_context for V3 bots so the Render API can reuse per-game search context when available.",
        value: "request context sent for V3 bots",
      },
    ];
  }

  return [
    {
      label: "Context enabled",
      tooltip: "Whether per-game context reuse was enabled for this request.",
      value: getDetailValue(details, "enabled"),
    },
    {
      label: "Context id",
      tooltip: "The identifier used to look up this game or session context.",
      value: getDetailValue(details, "context_id"),
    },
    {
      label: "Existing context found",
      tooltip:
        "True means the server already had saved state for this context id before handling the request.",
      value: getDetailValue(details, "context_found"),
    },
    {
      label: "Created new context",
      tooltip:
        "True means a fresh context object was created during this request.",
      value: getDetailValue(details, "context_created"),
    },
    {
      label: "Reset requested",
      tooltip:
        "Whether the request explicitly asked the server to reset the saved context first.",
      value: getDetailValue(details, "reset_requested"),
    },
    {
      label: "Context reset",
      tooltip:
        "True means an existing context was cleared and restarted during this request.",
      value: getDetailValue(details, "context_reset"),
    },
    {
      label: "Searches before request",
      tooltip:
        "How many searches had already been run inside this context before this request started.",
      value: getDetailValue(details, "search_count_before"),
    },
    {
      label: "Searches after request",
      tooltip:
        "How many searches had been completed in this context after this request finished.",
      value: getDetailValue(details, "search_count_after"),
    },
    {
      label: "TT entries before search",
      tooltip:
        "The sampled number of transposition-table entries before search began. n/a usually means no search ran.",
      value: getDetailValue(details, "tt_entries_before"),
    },
    {
      label: "TT entries after search",
      tooltip:
        "The sampled number of transposition-table entries after search ended. n/a usually means no search ran.",
      value: getDetailValue(details, "tt_entries_after"),
    },
    {
      label: "Active contexts in memory",
      tooltip:
        "How many per-game contexts the process was holding after this request.",
      value: getDetailValue(details, "cache_size_after"),
    },
    {
      label: "Contexts evicted",
      tooltip:
        "How many old contexts were removed during this request because of expiry or cache limits.",
      value: getDetailValue(details, "evicted_context_count"),
    },
    {
      label: "Skipped reason",
      tooltip: "Why context handling was skipped. n/a means it ran normally.",
      value: getDetailValue(details, "skipped_reason"),
    },
  ];
};

const ChessDebugPanel = ({
  response,
}: {
  response: ChessApiResponse | null;
}) => {
  const debug = response?.debug;
  const ttProbes = getNumberDebugValue(debug, "tt_probes");
  const ttHits = getNumberDebugValue(debug, "tt_hits");
  const ttHitRate =
    ttProbes && ttProbes > 0 && typeof ttHits === "number"
      ? `${((ttHits / ttProbes) * 100).toFixed(2)}%`
      : "n/a";
  const isV3DebugPayload =
    typeof debug?.version === "string" && debug.version.startsWith("v3.");
  const openingBookItems =
    debug?.opening_book || isV3DebugPayload
      ? getOpeningBookItems(debug?.opening_book)
      : [];
  const ttContextItems =
    debug?.tt_context || isV3DebugPayload
      ? getTtContextItems(debug?.tt_context)
      : [];

  if (!response) {
    return null;
  }

  return (
    <section className="mt-5 w-full text-[color:var(--site-text)]">
      <details className="site-surface-card group rounded-lg">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--site-accent-focus-ring)] [&::-webkit-details-marker]:hidden">
          <h2 className="text-lg font-semibold text-[color:var(--site-text-strong)]">
            Latest Debug Information
          </h2>
          <span className="flex items-center gap-3 text-sm text-[color:var(--site-text-muted)]">
            {response.error ?? response.move ?? "No move returned"}
            <FaChevronDown
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform duration-200 group-open:rotate-180"
            />
          </span>
        </summary>
        <dl className="mx-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-[color:var(--site-border)] pt-4 lg:grid-cols-4">
          <DebugMetric label="Version" value={debug?.version} />
          <DebugMetric
            label="Selected move"
            tooltip="The SAN move returned by the engine for this request."
            value={debug?.selected_move_san ?? response.move}
          />
          <DebugMetric
            label="Depth"
            tooltip="The deepest completed search depth. n/a means the move came from the opening book instead of search."
            value={debug?.completed_depth}
          />
          <DebugMetric
            label="Score"
            tooltip={SCORE_TOOLTIP_CONTENT}
            value={debug?.score}
          />
          <DebugMetric
            label="Processing time"
            tooltip="Total server-side handling time for this move request."
            value={response.processing_time ?? debug?.processing_time}
          />
          <DebugMetric
            label="Nodes searched"
            tooltip="How many search-tree positions the engine explored while choosing the move."
            value={debug?.nodes_searched}
          />
          <DebugMetric
            label="Moves evaluated"
            tooltip="How many candidate moves the engine actively evaluated during the search loop."
            value={debug?.moves_evaluated}
          />
          <DebugMetric
            label="TT hit rate"
            tooltip="Transposition-table hit rate: how often the search found a previously cached position during TT probes."
            value={ttHitRate}
          />
        </dl>
        <div className="mx-4 mt-5 grid gap-x-8 gap-y-6 border-t border-[color:var(--site-border)] pb-5 pt-4 lg:grid-cols-2">
          <DebugDetails
            title="Opening Book Info"
            summary={getOpeningBookSummary(debug?.opening_book)}
            items={openingBookItems}
          />
          <DebugDetails
            title="TT Context Info"
            summary={getTtContextSummary(debug?.tt_context)}
            items={ttContextItems}
          />
        </div>
      </details>
    </section>
  );
};

const buildBoardHistoryText = (
  historyEntries: BoardHistoryEntry[],
  startingFen: string,
) => {
  const lines = [`Start FEN: ${startingFen}`];

  for (const entry of historyEntries) {
    const metadata = [
      `actor=${entry.actor}`,
      `san=${entry.san}`,
      `uci=${entry.uci}`,
      entry.botVersion ? `bot=${entry.botVersion}` : null,
      typeof entry.debug?.score === "number"
        ? `score=${entry.debug.score}`
        : null,
      typeof entry.debug?.completed_depth === "number"
        ? `depth=${entry.debug.completed_depth}`
        : null,
      typeof entry.debug?.nodes_searched === "number"
        ? `nodes=${entry.debug.nodes_searched}`
        : null,
    ].filter(Boolean);

    lines.push(`${entry.ply}. ${metadata.join(" | ")}`);
  }

  return lines.join("\n");
};

const getMoveMeta = (entry: BoardHistoryEntry) =>
  [
    entry.botVersion,
    typeof entry.debug?.score === "number"
      ? `score ${entry.debug.score}`
      : null,
    typeof entry.debug?.completed_depth === "number"
      ? `depth ${entry.debug.completed_depth}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

const BoardHistoryPanel = ({
  historyEntries,
  onCopy,
  copyState,
  playerColor,
}: {
  historyEntries: BoardHistoryEntry[];
  playerColor: PlayerColor;
  onCopy: () => void;
  copyState: "idle" | "copied";
}) => {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [historyEntries.length]);

  return (
    <section
      aria-labelledby="chess-moves-heading"
      className="flex flex-1 flex-col gap-3 border-t border-[color:var(--site-border)] pt-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="chess-moves-heading" className={CONTROL_LABEL_CLASS}>
          Moves
        </h2>
        <div className="flex items-center gap-2">
          <InfoTooltip
            ariaLabel="Why copy the history?"
            panelClassName="border border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-elevated)] text-[color:var(--site-text-muted)] shadow-[0_18px_45px_rgba(0,0,0,0.28)]"
            preferredPlacement="top"
            className="shrink-0"
          >
            Spot a catastrophic blunder by the latest engine? Copy the history
            and email it to me.
          </InfoTooltip>
          <button
            className="site-button-secondary rounded-md px-3 py-1.5 text-sm"
            onClick={onCopy}
            disabled={historyEntries.length === 0}
            type="button"
          >
            {copyState === "copied" ? "Copied" : "Copy history"}
          </button>
        </div>
      </div>
      {historyEntries.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-md border border-dashed border-[color:var(--site-border)] px-4 py-8 text-center">
          <PawnIcon
            aria-hidden="true"
            side={playerColor}
            data-side={playerColor}
            className="chess-empty-pawn h-10 w-10"
          />
          <p className="text-balance text-sm text-[color:var(--site-text-muted)]">
            No moves yet. Drag a piece to start.
          </p>
        </div>
      ) : (
        <ol
          ref={listRef}
          className="chess-move-list max-h-[168px] overflow-y-auto"
        >
          {historyEntries.map((entry) => (
            <li
              key={`${entry.ply}-${entry.actor}-${entry.uci}-${entry.fenAfter}`}
              className="flex items-baseline gap-3 border-b border-[color:var(--site-border)] py-1.5 text-sm last:border-b-0"
            >
              <span className="w-7 shrink-0 tabular-nums text-[color:var(--site-text-muted)]">
                {entry.ply}.
              </span>
              <span className="w-12 shrink-0 text-[color:var(--site-text-muted)]">
                {entry.actor}
              </span>
              <span className="font-semibold text-[color:var(--site-text-strong)]">
                {entry.san}
              </span>
              <span className="ml-auto truncate text-xs tabular-nums text-[color:var(--site-text-muted)]">
                {getMoveMeta(entry)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

const ChessContent = () => {
  const [game, setGame] = useState(new Chess());
  const [turnMessage, setTurnMessage] = useState("Your turn");
  const [pieceDraggable, setPieceDraggable] = useState(true);
  const [botMoveFailed, setBotMoveFailed] = useState(false);
  const [botVersion, setBotVersion] = useState("");
  const [playerColor, setPlayerColor] = useState<PlayerColor>("w");
  const [latestApiResponse, setLatestApiResponse] =
    useState<ChessApiResponse | null>(null);
  const [chessVersions, setChessVersions] = useState<ChessVersionMetadata[]>(
    [],
  );
  const [chessMetadata, setChessMetadata] = useState<
    ChessMetadata | undefined
  >();
  const [metadataLoading, setMetadataLoading] = useState(true);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  const { notify } = useNotifications();
  const [historyStartFen, setHistoryStartFen] = useState(STARTING_FEN);
  const [boardHistory, setBoardHistory] = useState<BoardHistoryEntry[]>([]);
  const [historyCopyState, setHistoryCopyState] = useState<"idle" | "copied">(
    "idle",
  );
  const fenInputRef = useRef<HTMLInputElement>(null); // Ref for the FEN input field
  const gameIdRef = useRef<string | null>(null);
  const resetContextOnNextMoveRef = useRef(true);
  const playerUndoFenStackRef = useRef<string[]>([]);
  const activeBotRequestIdRef = useRef(0);
  const historyCopyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  if (gameIdRef.current === null) {
    gameIdRef.current = createGameId();
  }

  const servedBotOptions: ChessBotOption[] = chessVersions
    .filter((versionInfo) => versionInfo.served)
    .sort((leftVersion, rightVersion) =>
      compareVersionsDescending(leftVersion.version, rightVersion.version),
    )
    .map((versionInfo) => ({
      label: `Chess Bot ${versionInfo.version}`,
      apiVersion:
        versionInfo.api_version ?? versionInfo.version.replace(".", "_"),
      value: versionInfo.version,
    }));

  const syncTurnState = (currentGame: Chess) => {
    if (currentGame.isCheckmate()) {
      const playerWon = currentGame.turn() !== playerColor;
      setTurnMessage(
        playerWon ? "Checkmate! You win!" : "Checkmate! You lose.",
      );
      setPieceDraggable(false);
      return;
    }

    if (currentGame.isStalemate()) {
      setTurnMessage("Stalemate! Draw.");
      setPieceDraggable(false);
      return;
    }

    const isPlayerTurn = currentGame.turn() === playerColor;
    setTurnMessage(isPlayerTurn ? "Your turn" : "Bot's turn");
    setPieceDraggable(isPlayerTurn);
  };

  const loadGameFromFen = (
    fen: string,
    options?: {
      preserveUndoHistory?: boolean;
      preservedBoardHistory?: BoardHistoryEntry[];
      preservedHistoryStartFen?: string;
    },
  ) => {
    const nextFen = fen.trim() || STARTING_FEN;
    const newGame = new Chess(nextFen);

    activeBotRequestIdRef.current += 1;
    gameIdRef.current = createGameId();
    resetContextOnNextMoveRef.current = true;
    if (!options?.preserveUndoHistory) {
      playerUndoFenStackRef.current = [];
    }
    setHistoryStartFen(options?.preservedHistoryStartFen ?? nextFen);
    setBoardHistory(options?.preservedBoardHistory ?? []);
    setHistoryCopyState("idle");
    setBotMoveFailed(false);
    setLatestApiResponse(null);
    setGame(newGame);
    if (fenInputRef.current) {
      fenInputRef.current.value = nextFen;
    }

    if (newGame.turn() !== playerColor) {
      setTurnMessage("Bot's turn");
      setPieceDraggable(false);
      setTimeout(() => {
        makeBotMove();
      }, 0);
      return;
    }

    syncTurnState(newGame);
  };

  const onDrop = (sourceSquare: any, targetSquare: any) => {
    if (game.turn() !== playerColor) {
      return false;
    }

    // Get all legal moves for the current position
    const legalMoves = game.moves({ square: sourceSquare, verbose: true });
    // Check if the target square is a valid destination
    const isLegalMove = legalMoves.some((move) => move.to === targetSquare);

    if (!isLegalMove) {
      return false; // Reject the move
    }

    const previousFen = game.fen();
    const move = game.move({
      from: sourceSquare,
      to: targetSquare,
      promotion: "q", // Auto-promote to queen for simplicity
    });

    if (move === null) return false; // Invalid move
    playerUndoFenStackRef.current = [
      ...playerUndoFenStackRef.current,
      previousFen,
    ];
    setBoardHistory((currentHistory) => [
      ...currentHistory,
      {
        ply: currentHistory.length + 1,
        actor: "Player",
        san: move.san,
        uci: getUciFromMove(move),
        fenBefore: previousFen,
        fenAfter: game.fen(),
      },
    ]);
    setGame(new Chess(game.fen())); // Update game state
    if (fenInputRef.current) fenInputRef.current.value = game.fen(); // Update FEN input

    makeBotMove(); // After player's move, let the bot play
    return true;
  };

  const makeBotMove = async () => {
    const requestId = activeBotRequestIdRef.current + 1;
    activeBotRequestIdRef.current = requestId;
    setBotMoveFailed(false);
    const currGame = new Chess(fenInputRef.current?.value);
    const selectedBot =
      servedBotOptions.find((option) => option.value === botVersion) ??
      servedBotOptions.at(-1);
    // Only reached on the bot's turn, so the player must stay locked out.
    if (!selectedBot) {
      setTurnMessage("No served chess bot available");
      setPieceDraggable(false);
      return;
    }
    setPieceDraggable(false); // Disable piece dragging while bot is playing OR game over

    // Check for Checkmate or Stalemate
    if (currGame.isCheckmate()) {
      syncTurnState(currGame);
      return; // Stop execution, as the game has ended
    }
    if (currGame.isStalemate()) {
      syncTurnState(currGame);
      return; // Stop execution, as the game has ended
    }

    try {
      setTurnMessage("Bot's turn");
      const endpoint = `${CHESS_API_BASE_URL}/api/chess/${selectedBot.apiVersion}`;
      const requestBody: ChessApiRequestPayload = { fen: currGame.fen() };

      if (selectedBot.value.startsWith("v3.")) {
        requestBody.game_id = gameIdRef.current ?? createGameId();
        requestBody.reset_context = resetContextOnNextMoveRef.current;
      }

      // [API CALL] Fetch the bot's move from the server
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const responseBody = (await response.json()) as ChessApiResponse;
      if (activeBotRequestIdRef.current !== requestId) {
        return;
      }
      setLatestApiResponse(responseBody);
      if (!response.ok) {
        const errorDetails =
          typeof responseBody?.error === "string"
            ? responseBody.error
            : JSON.stringify(responseBody);
        throw new Error(
          `API Error: ${response.status} ${response.statusText}. ${errorDetails}`,
        );
      }
      // Clear only after the server accepted the request, so a retry after
      // a failed first move still asks it to create the game context.
      resetContextOnNextMoveRef.current = false;

      const { move } = responseBody;

      if (move) {
        const previousFen = currGame.fen();
        const appliedMove = currGame.move(move);

        if (appliedMove === null) {
          throw new Error(
            "API returned an invalid move for the current position.",
          );
        }

        if (activeBotRequestIdRef.current !== requestId) {
          return;
        }
        setBoardHistory((currentHistory) => [
          ...currentHistory,
          {
            ply: currentHistory.length + 1,
            actor: "Bot",
            san: appliedMove.san,
            uci: getUciFromMove(appliedMove),
            fenBefore: previousFen,
            fenAfter: currGame.fen(),
            botVersion: selectedBot.value,
            debug: responseBody.debug,
          },
        ]);
        setGame(new Chess(currGame.fen()));
        if (fenInputRef.current) fenInputRef.current.value = currGame.fen(); // Update FEN input

        syncTurnState(currGame);
      } else {
        throw new Error("API response did not include a move.");
      }
    } catch (error) {
      if (activeBotRequestIdRef.current !== requestId) {
        return;
      }
      setTurnMessage("We could not fetch the bot move.");
      setPieceDraggable(false);
      setBotMoveFailed(true);
    }
  };

  const handleRetryBotMove = () => {
    // makeBotMove reads the FEN input, which may hold unsubmitted edits.
    if (fenInputRef.current) fenInputRef.current.value = game.fen();
    makeBotMove();
  };

  const handleFenSubmit = () => {
    try {
      const fen = fenInputRef.current?.value ?? "";
      loadGameFromFen(fen);
    } catch (error) {
      toast.error("Invalid FEN, please try again!", {
        position: "bottom-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: false,
        pauseOnHover: true,
        draggable: false,
        progress: undefined,
        theme: "dark",
        transition: Slide,
      });
    }
  };

  const handleReset = () => {
    loadGameFromFen(STARTING_FEN);
  };

  const handleUndoPlayerMove = () => {
    const previousFen = playerUndoFenStackRef.current.at(-1);

    if (!previousFen) {
      return;
    }

    playerUndoFenStackRef.current = playerUndoFenStackRef.current.slice(0, -1);
    const preservedBoardHistory = (() => {
      const previousPositionIndex = boardHistory.findLastIndex(
        (entry) => entry.fenAfter === previousFen,
      );

      if (previousPositionIndex === -1) {
        return [];
      }

      return boardHistory.slice(0, previousPositionIndex + 1);
    })();

    loadGameFromFen(previousFen, {
      preserveUndoHistory: true,
      preservedBoardHistory,
      preservedHistoryStartFen: historyStartFen,
    });
  };

  const handleCopyBoardHistory = async () => {
    if (boardHistory.length === 0) {
      return;
    }

    try {
      await navigator.clipboard.writeText(
        buildBoardHistoryText(boardHistory, historyStartFen),
      );
      setHistoryCopyState("copied");

      if (historyCopyTimeoutRef.current) {
        clearTimeout(historyCopyTimeoutRef.current);
      }

      historyCopyTimeoutRef.current = setTimeout(() => {
        setHistoryCopyState("idle");
      }, 2000);
    } catch (error) {
      toast.error("Unable to copy board history.", {
        position: "bottom-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: false,
        pauseOnHover: true,
        draggable: false,
        progress: undefined,
        theme: "dark",
        transition: Slide,
      });
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadChessMetadata = async () => {
      setMetadataLoading(true);
      setMetadataError(null);

      try {
        const response = await fetch(CHESS_METADATA_URL);
        if (!response.ok) {
          throw new Error(
            `${response.status} ${response.statusText || "response"}`,
          );
        }

        const metadata = (await response.json()) as ChessMetadataResponse;
        const versions = Array.isArray(metadata.versions)
          ? metadata.versions
          : [];
        const normalizedVersions = versions.map((versionInfo) => ({
          ...versionInfo,
          served: Boolean(versionInfo.served),
          hypotheses: Array.isArray(versionInfo.hypotheses)
            ? versionInfo.hypotheses
            : [],
          limitations: Array.isArray(versionInfo.limitations)
            ? versionInfo.limitations
            : [],
        }));
        const hasBaselineVersion = normalizedVersions.some(
          (versionInfo) =>
            versionInfo.version.toLowerCase() === CHESS_V0_BASELINE.version,
        );
        const normalizedVersionsWithBaseline = hasBaselineVersion
          ? normalizedVersions
          : [CHESS_V0_BASELINE, ...normalizedVersions];

        if (cancelled) {
          return;
        }

        setChessVersions(normalizedVersionsWithBaseline);
        setChessMetadata({
          ...metadata,
          versions: normalizedVersionsWithBaseline,
        });
        const latestServedVersion =
          normalizedVersionsWithBaseline
            .filter((versionInfo) => versionInfo.served)
            .sort((leftVersion, rightVersion) =>
              compareVersionsDescending(
                leftVersion.version,
                rightVersion.version,
              ),
            )[0]?.version ?? "";
        setBotVersion((currentVersion) =>
          normalizedVersionsWithBaseline.some(
            (versionInfo) =>
              versionInfo.served && versionInfo.version === currentVersion,
          )
            ? currentVersion
            : latestServedVersion,
        );
      } catch (error) {
        if (cancelled) {
          return;
        }

        const message =
          "Chess metadata could not be loaded. Please try again later.";
        setMetadataError(message);
        notify(message, "error");
        setChessVersions([]);
        setChessMetadata(undefined);
        setBotVersion("");
      } finally {
        if (!cancelled) {
          setMetadataLoading(false);
        }
      }
    };

    loadChessMetadata();

    return () => {
      cancelled = true;
    };
  }, [notify]);

  useEffect(() => {
    syncTurnState(game);

    if (
      !game.isGameOver() &&
      game.turn() !== playerColor &&
      servedBotOptions.length > 0
    ) {
      makeBotMove();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerColor]);

  useEffect(() => {
    if (
      !metadataLoading &&
      botVersion &&
      !game.isGameOver() &&
      game.turn() !== playerColor
    ) {
      makeBotMove();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metadataLoading, botVersion]);

  useEffect(
    () => () => {
      if (historyCopyTimeoutRef.current) {
        clearTimeout(historyCopyTimeoutRef.current);
      }
    },
    [],
  );

  return (
    <>
      <section
        aria-label="Play against the engine"
        className="chess-play grid grid-cols-1 gap-5"
      >
        <div className="w-full">
          <EvaluationBar
            score={
              typeof latestApiResponse?.debug?.score === "number"
                ? latestApiResponse.debug.score
                : undefined
            }
            playerColor={playerColor}
          />
          {/* react-chessboard draws nothing until it has measured its box, so
              the square is reserved here and shaded like a skeleton meanwhile. */}
          <div
            className={`${BOARD_CONTAINER_CLASS} aspect-square border-4 border-[color:var(--site-border-strong)] bg-[color:var(--site-bg-soft)]`}
          >
            <Chessboard
              position={game.fen()}
              boardOrientation={playerColor === "w" ? "white" : "black"}
              showBoardNotation={true}
              onPieceDrop={onDrop}
              customLightSquareStyle={{ backgroundColor: "#d1fae5" }}
              customDarkSquareStyle={{ backgroundColor: "#34d399" }}
              customDropSquareStyle={{
                boxShadow: "inset 0 0 1px 6px rgba(6,95,70,1)",
              }}
              autoPromoteToQueen={true}
              arePiecesDraggable={pieceDraggable}
              animationDuration={150}
            />
          </div>
        </div>
        <div className="site-surface-card flex flex-col gap-5 rounded-lg p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              className="text-2xl font-semibold text-[color:var(--site-text-strong)]"
              role="status"
              aria-live="polite"
            >
              {turnMessage}
            </p>
            {botMoveFailed ? (
              <button
                className="site-button-primary rounded-md px-4 py-2"
                onClick={handleRetryBotMove}
                type="button"
              >
                Retry bot move
              </button>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className={CONTROL_LABEL_CLASS}>Play as</span>
              <DropdownField
                ariaLabel="Play as"
                options={[
                  { label: "White", value: "w" },
                  { label: "Black", value: "b" },
                ]}
                value={playerColor}
                onChange={(value) => setPlayerColor(value as PlayerColor)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={CONTROL_LABEL_CLASS}>Bot version</span>
              {metadataError ? (
                <span className="flex min-h-[42px] items-center rounded-md border border-[color:var(--site-border)] px-3 text-sm text-[color:var(--site-text-muted)]">
                  Live versions unavailable
                </span>
              ) : (
                <DropdownField
                  ariaLabel="Bot version"
                  options={servedBotOptions.map(({ label, value }) => ({
                    label,
                    value,
                  }))}
                  value={botVersion}
                  onChange={setBotVersion}
                  disabled={metadataLoading || servedBotOptions.length === 0}
                />
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="chess-fen-input" className={CONTROL_LABEL_CLASS}>
              Position (FEN)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="chess-fen-input"
                type="text"
                className="site-input min-w-[16rem] flex-[999_1_0%] rounded-md px-3 py-2 text-sm max-sm:min-w-0 max-sm:basis-full"
                placeholder="Paste a FEN string"
                spellCheck={false}
                defaultValue={game.fen()}
                ref={fenInputRef}
              />
              {/* The input's 999 grow share keeps the buttons at natural width
                  beside it; once they wrap, the group fills its own row. */}
              <div className="grid flex-1 grid-cols-2 gap-2 sm:flex">
                <button
                  className="site-button-primary col-span-2 whitespace-nowrap rounded-md px-4 py-2 sm:flex-1"
                  onClick={handleFenSubmit}
                  type="button"
                >
                  Load FEN
                </button>
                <button
                  className="site-button-secondary whitespace-nowrap rounded-md px-4 py-2 sm:flex-1"
                  onClick={handleReset}
                  type="button"
                >
                  Reset
                </button>
                <button
                  className="site-button-secondary whitespace-nowrap rounded-md px-4 py-2 sm:flex-1"
                  onClick={handleUndoPlayerMove}
                  disabled={playerUndoFenStackRef.current.length === 0}
                  type="button"
                >
                  Undo move
                </button>
              </div>
            </div>
          </div>
          <BoardHistoryPanel
            historyEntries={boardHistory}
            onCopy={handleCopyBoardHistory}
            copyState={historyCopyState}
            playerColor={playerColor}
          />
        </div>
      </section>
      <ChessDebugPanel response={latestApiResponse} />
      <ChessIntro />
      <ChessVersionInfo
        versions={chessVersions}
        metadata={chessMetadata}
        isLoading={metadataLoading}
        error={metadataError}
        showFallbackGraphOnError
      />
      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        limit={3}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick={false}
        rtl={false}
        pauseOnFocusLoss
        draggable={false}
        pauseOnHover
        theme="dark"
        transition={Slide}
      />
    </>
  );
};

export default ChessContent;
