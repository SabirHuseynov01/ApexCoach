import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { lapsQuery, telemetryFilesQuery } from "../api/queries";
import { formatDateTime, formatSeconds } from "../lib/format";

type SectorKey = "sector1Time" | "sector2Time" | "sector3Time";

const SECTORS: { key: SectorKey; label: string }[] = [
    { key: "sector1Time", label: "S1" },
    { key: "sector2Time", label: "S2" },
    { key: "sector3Time", label: "S3" },
];

export default function SessionDetailPage() {
    const { fileId = "" } = useParams<{ fileId: string }>();
    const navigate = useNavigate();
    const [selectedLapIds, setSelectedLapIds] = useState<string[]>([]);

    const files = useQuery(telemetryFilesQuery());
    const laps = useQuery(lapsQuery(fileId));

    const file = files.data?.find((item) => item.id === fileId);

    const validLaps = (laps.data ?? []).filter((lap) => lap.valid && (lap.lapTime ?? 0) > 0);

    const toggleLap = (lapId: string) => {
        setSelectedLapIds((current) =>
            current.includes(lapId)
                ? current.filter((id) => id !== lapId)
                : current.length < 2
                    ? [...current, lapId]
                    : [current[1], lapId],
        );
    };

    const bestLapTime =
        validLaps.length > 0
            ? Math.min(...validLaps.map((lap) => lap.lapTime as number))
            : null;

    const bestSector = (key: SectorKey): number | null => {
        const values = validLaps
            .map((lap) => lap[key])
            .filter((value): value is number => typeof value === "number" && value > 0);

        return values.length > 0 ? Math.min(...values) : null;
    };

    const bestSectors: Record<SectorKey, number | null> = {
        sector1Time: bestSector("sector1Time"),
        sector2Time: bestSector("sector2Time"),
        sector3Time: bestSector("sector3Time"),
    };

    return (
        <>
            <Link to="/sessions" className="back-link">← All sessions</Link>

            <h1>{file?.fileName ?? "Session"}</h1>

            {file && (
                <div className="meta muted">
                    <span>{file.simulationType}</span>
                    <span>Uploaded {formatDateTime(file.uploadedAt)}</span>
                    <span>{file.lapCount} laps</span>
                </div>
            )}

            {laps.isPending && <p className="muted">Loading laps...</p>}

            {laps.error && (
                <div>
                    <p className="error" role="alert">{laps.error.message}</p>
                    <button
                        type="button"
                        className="btn-inline"
                        onClick={() => laps.refetch()}
                    >
                        Try again
                    </button>
                </div>
            )}

            {laps.data && laps.data.length === 0 && (
                <div className="empty">
                    <p>No laps were found in this file.</p>
                </div>
            )}

            {laps.data && laps.data.length > 0 && (
                <>
                    <div className="compare-toolbar">
                        <p className="muted">
                            Select two laps to compare. First selected is the reference lap.
                        </p>
                        <button
                            type="button"
                            disabled={selectedLapIds.length !== 2}
                            onClick={() =>
                                navigate(
                                    `/sessions/${fileId}/laps/${selectedLapIds[1]}?compare=${selectedLapIds[0]}`,
                                )
                            }
                        >
                            Compare selected laps
                        </button>
                    </div>

                    <div className="table-wrap">
                        <table>
                            <thead>
                            <tr>
                                <th className="num">Lap</th>
                                <th className="num">Time</th>
                                {SECTORS.map((sector) => (
                                    <th key={sector.key} className="num">
                                        {sector.label}
                                    </th>
                                ))}
                                <th>Status</th>
                                <th>Compare</th>
                                <th></th>
                            </tr>
                            </thead>

                            <tbody>
                            {laps.data.map((lap) => {
                                const isBest =
                                    lap.valid === true &&
                                    bestLapTime !== null &&
                                    lap.lapTime === bestLapTime;

                                return (
                                    <tr
                                        key={lap.id}
                                        className={isBest ? "best-row" : undefined}
                                    >
                                        <td className="num">
                                            <Link to={`/sessions/${fileId}/laps/${lap.id}`}>
                                                {lap.lapNumber}
                                            </Link>
                                        </td>

                                        <td className={`num${isBest ? " best" : ""}`}>
                                            {lap.lapTime != null
                                                ? lap.formattedLapTime
                                                : "—"}
                                        </td>

                                        {SECTORS.map((sector) => {
                                            const value = lap[sector.key];
                                            const isBestSector =
                                                lap.valid === true &&
                                                value != null &&
                                                value === bestSectors[sector.key];

                                            return (
                                                <td
                                                    key={sector.key}
                                                    className={`num${isBestSector ? " best" : ""}`}
                                                >
                                                    {formatSeconds(value)}
                                                </td>
                                            );
                                        })}

                                        <td>
                                            {lap.valid
                                                ? <span className="badge">Valid</span>
                                                : <span className="badge invalid">Invalid</span>}
                                        </td>

                                        <td>
                                            <input
                                                aria-label={`Select lap ${lap.lapNumber} for comparison`}
                                                type="checkbox"
                                                checked={selectedLapIds.includes(lap.id ?? "")}
                                                onChange={() => lap.id && toggleLap(lap.id)}
                                            />
                                        </td>

                                        <td>
                                            <Link to={`/sessions/${fileId}/laps/${lap.id}`}>
                                                View telemetry →
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </>
    );
}