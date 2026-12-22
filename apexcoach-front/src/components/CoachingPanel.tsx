import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { analysisQuery, coachingQuery, runAnalysis } from "../api/queries";
import type { components } from "../api/schema";
import { formatDistanceRange, formatMetricValue } from "../lib/format";
import type { DistanceRange } from "./TraceChart";
import "../coaching.css";

type Metric = components["schemas"]["DrivingMetricDTO"];

const SEVERITY_ORDER: Record<string, number> = { WARN: 0, INFO: 1, GOOD: 2 };
const SEVERITY_LABEL: Record<string, string> = { WARN: "Improve", INFO: "Info", GOOD: "Good" };

function severityOf(metric: Metric): string {
    const severity = (metric.severity ?? "INFO").toUpperCase();
    return severity in SEVERITY_ORDER ? severity : "INFO";
}

function rangeOf(metric: Metric): DistanceRange | null {
    return metric.startDistance != null && metric.endDistance != null
        ? { start: metric.startDistance, end: metric.endDistance }
        : null;
}

function sameRange(a: DistanceRange | null, b: DistanceRange | null): boolean {
    return a !== null && b !== null && a.start === b.start && a.end === b.end;
}

function byImportance(a: Metric, b: Metric): number {
    const bySeverity = SEVERITY_ORDER[severityOf(a)] - SEVERITY_ORDER[severityOf(b)];
    if (bySeverity !== 0) {
        return bySeverity;
    }
    return (a.startDistance ?? Infinity) - (b.startDistance ?? Infinity);
}

interface CoachingPanelProps {
    lapId: string;
    selected: DistanceRange | null;
    onSelect: (range: DistanceRange | null) => void;
}

export default function CoachingPanel({ lapId, selected, onSelect }: CoachingPanelProps) {
    const queryClient = useQueryClient();
    const analysis = useQuery(analysisQuery(lapId));

    const analyze = useMutation({
        mutationFn: () => runAnalysis(lapId),
        onSuccess: (data) => {
            queryClient.setQueryData(analysisQuery(lapId).queryKey, data);
            void queryClient.invalidateQueries({ queryKey: ["coaching", lapId] });
        },
    });

    const coaching = useQuery({ ...coachingQuery(lapId), enabled: Boolean(analysis.data) });

    const { mutate: startAnalysis, isIdle } = analyze;
    const neverAnalyzed = analysis.data === null;

    // A lap that has never been analyzed is analyzed automatically, once.
    useEffect(() => {
        if (neverAnalyzed && isIdle) {
            startAnalysis();
        }
    }, [neverAnalyzed, isIdle, startAnalysis]);

    const busy = analysis.isPending || analyze.isPending || (neverAnalyzed && isIdle);
    const errorMessage = analyze.error?.message ?? analysis.error?.message ?? null;
    const metrics = [...(analysis.data?.metrics ?? [])].sort(byImportance);

    function retry() {
        if (analyze.error) {
            analyze.mutate();
        } else {
            void analysis.refetch();
        }
    }

    function rerun() {
        onSelect(null);
        analyze.mutate();
    }

    return (
        <section className="coaching">
            <div className="coaching-header">
                <h2>Coaching</h2>
                <button
                    type="button"
                    className="btn-inline btn-subtle"
                    disabled={busy}
                    onClick={rerun}
                >
                    Re-run analysis
                </button>
            </div>

            {busy && (
                <p className="muted">
                    {analysis.isPending && !analyze.isPending ? "Loading analysis..." : "Analyzing this lap..."}
                </p>
            )}

            {errorMessage && !busy && (
                <div>
                    <p className="error" role="alert">{errorMessage}</p>
                    <button type="button" className="btn-inline" onClick={retry}>Try again</button>
                </div>
            )}

            {analysis.data && (
                <>
                    {coaching.data && (
                        <div className="coach-notes">
                            <p className="coach-summary">{coaching.data.summary}</p>
                            <ul>
                                {(coaching.data.actionItems ?? []).map((item, index) => (
                                    <li key={`${index}-${item}`}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {coaching.error && (
                        <p className="muted">Coaching tips are unavailable right now.</p>
                    )}

                    {metrics.length === 0 && <p className="muted">No findings for this lap.</p>}

                    <div className="metric-grid">
                        {metrics.map((metric, index) => {
                            const range = rangeOf(metric);
                            const severity = severityOf(metric);
                            const active = sameRange(selected, range);
                            const key = `${index}-${metric.name}`;
                            const className = `metric-card sev-border-${severity.toLowerCase()}${active ? " active" : ""}`;

                            const content = (
                                <>
                                    <div className="metric-top">
                                        <span className={`sev sev-${severity.toLowerCase()}`}>{SEVERITY_LABEL[severity]}</span>
                                        {range && (
                                            <span className="metric-range">{formatDistanceRange(range.start, range.end)}</span>
                                        )}
                                    </div>
                                    <h3>{metric.name}</h3>
                                    <p>{metric.message}</p>
                                    <div className="metric-bottom">
                                        <span className="metric-value">{formatMetricValue(metric.value, metric.unit)}</span>
                                        {range && (
                                            <span className="metric-action">{active ? "Hide on charts" : "Show on charts"}</span>
                                        )}
                                    </div>
                                </>
                            );

                            return range ? (
                                <button
                                    type="button"
                                    key={key}
                                    className={className}
                                    aria-pressed={active}
                                    onClick={() => onSelect(active ? null : range)}
                                >
                                    {content}
                                </button>
                            ) : (
                                <article key={key} className={className}>
                                    {content}
                                </article>
                            );
                        })}
                    </div>
                </>
            )}
        </section>
    );
}