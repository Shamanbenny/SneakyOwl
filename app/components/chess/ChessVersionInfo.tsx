import React, { useState } from "react";
import { FaChevronDown } from "react-icons/fa6";

import ChessScoreRateGraph, {
  getEvaluationOpponentNames,
  getOpponentLabel,
  type ChessMetadata,
  type ChessVersionMetadata,
} from "./ChessScoreRateGraph";
import { CONTROL_LABEL_CLASS } from "./chessStyles";

export type { ChessMetadata, ChessVersionMetadata };

type ChessVersionInfoProps = {
  versions: ChessVersionMetadata[];
  metadata?: ChessMetadata;
  isLoading: boolean;
  error: string | null;
  showFallbackGraphOnError?: boolean;
};

const formatVersionLabel = (version: string) =>
  version.startsWith("v") ? `V${version.slice(1)}` : version;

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

const getBenchmarkTexts = (versionInfo: ChessVersionMetadata) => {
  const benchmarkEntries = Object.entries(versionInfo.evaluation_opponents ?? {})
    .map(([opponentName, result]) => ({
      opponentName,
      text: result.text,
    }))
    .filter((entry) => entry.text);

  if (benchmarkEntries.length > 0) {
    return benchmarkEntries;
  }

  if (versionInfo.stockfish_1350?.text) {
    return [
      {
        opponentName: "stockfish-1350",
        text: versionInfo.stockfish_1350.text,
      },
    ];
  }

  return [];
};

// The first opponent recorded is the one a version was judged against.
const getHeadlineResult = (versionInfo: ChessVersionMetadata) => {
  const [opponentName, result] =
    Object.entries(versionInfo.evaluation_opponents ?? {})[0] ?? [];

  if (opponentName && typeof result?.score_rate === "number") {
    return { opponentName, scoreRate: result.score_rate };
  }

  if (typeof versionInfo.stockfish_1350?.score_rate === "number") {
    return {
      opponentName: "stockfish-1350",
      scoreRate: versionInfo.stockfish_1350.score_rate,
    };
  }

  return undefined;
};

const BADGE_CLASS =
  "rounded-full border px-2 py-0.5 text-[11px] uppercase tracking-[0.12em]";

const VersionEntry = ({
  versionInfo,
  metadata,
  isLatest,
  defaultOpen,
}: {
  versionInfo: ChessVersionMetadata;
  metadata: ChessMetadata;
  isLatest: boolean;
  defaultOpen: boolean;
}) => {
  const headline = getHeadlineResult(versionInfo);
  const benchmarkTexts = getBenchmarkTexts(versionInfo);
  const summary = versionInfo.summary ?? versionInfo.implementation_summary;

  return (
    <details className="group" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-[color:var(--site-bg-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--site-accent-focus-ring)] [&::-webkit-details-marker]:hidden">
        <h3 className="font-semibold tabular-nums text-[color:var(--site-text-strong)]">
          {formatVersionLabel(versionInfo.version)}
        </h3>
        {isLatest ? (
          <span
            className={`${BADGE_CLASS} border-[color:var(--site-accent-border-soft)] bg-[color:var(--site-accent-strong)] text-[color:var(--site-text-strong)]`}
          >
            Latest
          </span>
        ) : versionInfo.served ? (
          <span
            className={`${BADGE_CLASS} border-[color:var(--site-accent-border-soft)] text-[color:var(--site-accent-soft)]`}
          >
            Served
          </span>
        ) : null}
        <span className="ml-auto text-sm tabular-nums text-[color:var(--site-text-muted)]">
          {headline ? (
            <>
              <span className="text-[color:var(--site-text-strong)]">
                {headline.scoreRate.toFixed(4)}
              </span>
              <span className="max-sm:hidden">
                {" "}
                vs {getOpponentLabel(metadata, headline.opponentName)}
              </span>
            </>
          ) : null}
        </span>
        <FaChevronDown
          aria-hidden="true"
          className="h-3 w-3 shrink-0 text-[color:var(--site-text-muted)] transition-transform duration-200 group-open:rotate-180"
        />
      </summary>
      <div className="max-w-[72ch] space-y-4 px-4 pb-5 pt-1 text-sm leading-6">
        {summary ? (
          <p className="text-[color:var(--site-text-strong)]">{summary}</p>
        ) : null}
        {versionInfo.hypotheses.length > 0 ? (
          <section>
            <h4 className={CONTROL_LABEL_CLASS}>Hypotheses</h4>
            <ul className="mt-2 list-outside list-disc space-y-1 pl-5">
              {versionInfo.hypotheses.map((hypothesis) => (
                <li key={hypothesis}>{hypothesis}</li>
              ))}
            </ul>
          </section>
        ) : null}
        <section>
          <h4 className={CONTROL_LABEL_CLASS}>Benchmark</h4>
          {benchmarkTexts.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {benchmarkTexts.map((entry) => (
                <li key={entry.opponentName}>{entry.text}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2">Not benchmarked.</p>
          )}
        </section>
        {versionInfo.limitations.length > 0 ? (
          <section>
            <h4 className={CONTROL_LABEL_CLASS}>Limitations</h4>
            <ul className="mt-2 list-outside list-disc space-y-1 pl-5">
              {versionInfo.limitations.map((limitation) => (
                <li key={limitation}>{limitation}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </details>
  );
};

const ChessVersionInfo = ({
  versions,
  metadata,
  isLoading,
  error,
  showFallbackGraphOnError = false,
}: ChessVersionInfoProps) => {
  const [selectedOpponent, setSelectedOpponent] = useState<string | null>(
    null,
  );
  const approvedVersions = versions.filter(
    (versionInfo) => versionInfo.status === "approved",
  );
  const latestServedVersion = [...approvedVersions]
    .filter((versionInfo) => versionInfo.served)
    .sort((leftVersion, rightVersion) =>
      compareVersionsDescending(leftVersion.version, rightVersion.version),
    )[0]?.version;
  const orderedVersions = [...approvedVersions].sort((leftVersion, rightVersion) =>
    compareVersionsDescending(leftVersion.version, rightVersion.version),
  );
  const graphMetadata = metadata ?? { versions };
  const opponentNames = getEvaluationOpponentNames(graphMetadata);
  const latestOpponent = orderedVersions[0]
    ? getHeadlineResult(orderedVersions[0])?.opponentName
    : undefined;
  const activeOpponent =
    selectedOpponent ?? latestOpponent ?? opponentNames[0] ?? null;
  const shouldShowFallbackGraphOnly =
    showFallbackGraphOnError && !isLoading && Boolean(error);

  return (
    <div className="mt-12 text-[color:var(--site-text)]">
      <h2
        className="site-section-heading z-[6] mx-auto mb-3 w-[90%] border-b-2 pt-5 text-center text-[1.4rem]
        max-lg:pt-3 lg:text-[1.8rem] xl:mb-5 xl:text-[2rem] xxl:text-[2.4rem]"
      >
        Engine Versions
      </h2>
      {isLoading ? (
        <p className="site-surface-card rounded-lg p-4 text-center text-[color:var(--site-text-muted)]">
          Loading chess engine metadata...
        </p>
      ) : null}
      {error ? (
        <p className="site-surface-card rounded-lg p-4 text-center text-[color:var(--site-text-muted)]">
          {error}
        </p>
      ) : null}
      {!isLoading && !error && orderedVersions.length === 0 ? (
        <p className="site-surface-card rounded-lg p-4 text-center text-[color:var(--site-text-muted)]">
          No approved chess bot information is available right now.
        </p>
      ) : null}
      {!isLoading && !error && activeOpponent ? (
        <div className="mb-5">
          {opponentNames.length > 1 ? (
            <div
              role="group"
              aria-label="Benchmark opponent"
              className="mb-3 flex flex-wrap gap-2"
            >
              {opponentNames.map((opponentName) => {
                const opponent =
                  graphMetadata.evaluation_opponents?.[opponentName];

                return (
                  <button
                    key={opponentName}
                    type="button"
                    className="site-filter-chip"
                    aria-pressed={opponentName === activeOpponent}
                    onClick={() => setSelectedOpponent(opponentName)}
                  >
                    {opponent?.name && opponent.elo !== undefined ? (
                      <>
                        {/* Both full names do not fit side by side on phones. */}
                        <span className="max-sm:hidden">{opponent.name} </span>
                        {opponent.elo}
                      </>
                    ) : (
                      getOpponentLabel(graphMetadata, opponentName)
                    )}
                  </button>
                );
              })}
            </div>
          ) : null}
          <ChessScoreRateGraph
            key={activeOpponent}
            opponentName={activeOpponent}
            metadata={graphMetadata}
            axisTitleClassName="text-[12px] leading-none"
            useSvgYAxisTitle
          />
        </div>
      ) : null}
      {shouldShowFallbackGraphOnly ? (
        <div className="mb-5">
          <ChessScoreRateGraph
            opponentName="stockfish-1350"
            title="Autoresearch Score Rate vs Stockfish 1350"
            axisTitleClassName="text-[12px] leading-none"
            useSvgYAxisTitle
          />
        </div>
      ) : null}
      {!shouldShowFallbackGraphOnly && orderedVersions.length > 0 ? (
        <ol className="site-surface-card divide-y divide-[color:var(--site-border)] overflow-hidden rounded-lg">
          {orderedVersions.map((versionInfo, index) => (
            <li key={versionInfo.version}>
              <VersionEntry
                versionInfo={versionInfo}
                metadata={graphMetadata}
                isLatest={versionInfo.version === latestServedVersion}
                defaultOpen={index === 0}
              />
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
};

export default ChessVersionInfo;
