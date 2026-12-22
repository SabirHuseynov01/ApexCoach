import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { telemetryFilesQuery } from "../api/queries";
import { formatDateTime, formatSize } from "../lib/format";

export default function SessionListPage() {
    const { data, isPending, error, refetch } = useQuery(telemetryFilesQuery());

    return (
        <>
            <h1>Your sessions</h1>

            {isPending && <p className="muted">Loading sessions...</p>}

            {error && (
                <div>
                    <p className="error" role="alert">{error.message}</p>
                    <button type="button" className="btn-inline" onClick={() => refetch()}>Try again</button>
                </div>
            )}

            {data && data.length === 0 && (
                <div className="empty">
                    <p>You have not uploaded any telemetry yet.</p>
                    <Link to="/upload">Upload your first file</Link>
                </div>
            )}

            {data && data.length > 0 && (
                <div className="table-wrap">
                    <table>
                        <thead>
                        <tr>
                            <th>File</th>
                            <th>Source</th>
                            <th className="num">Laps</th>
                            <th className="num">Best lap</th>
                            <th>Uploaded</th>
                            <th className="num">Size</th>
                        </tr>
                        </thead>
                        <tbody>
                        {data.map((file) => (
                            <tr key={file.id}>
                                <td><Link to={`/sessions/${file.id}`}>{file.fileName}</Link></td>
                                <td>{file.simulationType}</td>
                                <td className="num">{file.lapCount}</td>
                                <td className="num">
                                    {file.bestLapTime != null ? file.formattedBestLapTime : "—"}
                                </td>
                                <td>{formatDateTime(file.uploadedAt)}</td>
                                <td className="num">{formatSize(file.fileSizeBytes)}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
}