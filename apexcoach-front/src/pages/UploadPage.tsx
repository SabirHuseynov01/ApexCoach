import { useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadTelemetry } from "../api/upload";
import sampleUrl from "../../../samples/sample-telemetry.csv?url";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

const SIMULATIONS = [
    { value: "GENERIC_CSV", label: "Generic CSV", available: true },
    { value: "F1_25", label: "F1 25 (coming soon)", available: false },
    { value: "IRACING", label: "iRacing (coming soon)", available: false },
    { value: "ASSETTO_CORSA_COMPETIZIONE", label: "Assetto Corsa Competizione (coming soon)", available: false },
    { value: "LE_MANS_ULTIMATE", label: "Le Mans Ultimate (coming soon)", available: false },
    { value: "AUTOMOBILISTA_2", label: "Automobilista 2 (coming soon)", available: false },
    { value: "RACE_ROOM", label: "RaceRoom (coming soon)", available: false },
    { value: "RENNSPORT", label: "Rennsport (coming soon)", available: false },
];

function formatSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateFile(file: File): string | null {
    if (!file.name.toLowerCase().endsWith(".csv")) {
        return "Only .csv files are supported.";
    }
    if (file.size === 0) {
        return "This file is empty.";
    }
    if (file.size > MAX_FILE_BYTES) {
        return `File is too large (${formatSize(file.size)}). The limit is 20 MB.`;
    }
    return null;
}

export default function UploadPage() {
    const queryClient = useQueryClient();
    const inputRef = useRef<HTMLInputElement>(null);

    const [file, setFile] = useState<File | null>(null);
    const [simulationType, setSimulationType] = useState("GENERIC_CSV");
    const [dragActive, setDragActive] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const mutation = useMutation({
        mutationFn: (variables: { file: File; simulationType: string }) =>
            uploadTelemetry(variables.file, variables.simulationType),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["telemetry-files"] }),
    });

    function selectFile(candidate: File | undefined) {
        mutation.reset();

        if (!candidate) {
            return;
        }

        const problem = validateFile(candidate);
        setValidationError(problem);
        setFile(problem ? null : candidate);
    }

    function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
        selectFile(event.target.files?.[0]);
        event.target.value = "";
    }

    function handleDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setDragActive(false);
        selectFile(event.dataTransfer.files[0]);
    }

    function handleDragOver(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setDragActive(true);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
        }
    }

    function resetForm() {
        mutation.reset();
        setFile(null);
        setValidationError(null);
    }

    if (mutation.isSuccess) {
        const result = mutation.data;
        const quality = result.quality;

        return (
            <div className="card narrow">
                <h1>Upload complete</h1>

                <ul className="result-list">
                    <li><span className="label">File</span><span className="value">{result.fileName}</span></li>
                    <li><span className="label">Laps found</span><span className="value">{result.lapCount}</span></li>
                    <li><span className="label">Source</span><span className="value">{result.simulationType}</span></li>
                    {quality && (
                        <>
                            <li>Invalid laps <strong>{quality.invalidLapCount}</strong></li>
                            <li>Repeated distances merged <strong>{quality.duplicateDistances}</strong></li>
                            <li>Average sampling rate <strong>{quality.sampleRateHz || "<1"} Hz</strong></li>
                            <li>Track coordinates <strong>{quality.hasPosition ? "Available" : "Unavailable"}</strong></li>
                            <li>Lateral and longitudinal G <strong>{quality.hasGForce ? "Available" : "Incomplete"}</strong></li>
                        </>
                    )}
                </ul>

                {quality && (
                    <p className="muted">
                        {quality.hasLapValidity ? "CSV validity flags and start checks applied." : "Lap starts checked. No validity flags supplied."}
                        {" "}Finish crossing is unverified.
                    </p>
                )}
                {quality && quality.missingFieldCount > 0 && (
                    <p role="status">
                        {quality.missingFieldCount} missing optional values were filled with zero.
                        {" "}Affected channels: {quality.incompleteChannels.join(", ")}.
                    </p>
                )}
                {result.telemetryFileId && (
                    <Link to={`/sessions/${result.telemetryFileId}`}>View laps →</Link>
                )}

                <div className="actions">
                    <button type="button" onClick={resetForm}>Upload another</button>
                    <Link to="/sessions" className="button-link">Back to sessions</Link>
                </div>
            </div>
        );
    }

    const errorMessage = validationError ?? mutation.error?.message ?? null;

    return (
        <>
            <h1>Upload telemetry</h1>
            <p className="muted">
                Upload a session or <a href={sampleUrl} download="sample-telemetry.csv">download a six-lap sample</a>.
            </p>

            <div className="card narrow">
                <label>
                    Telemetry source
                    <select value={simulationType} onChange={(e) => setSimulationType(e.target.value)}>
                        {SIMULATIONS.map((option) => (
                            <option key={option.value} value={option.value} disabled={!option.available}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>

                <details>
                    <summary>CSV format and units</summary>
                    <p>Use UTF-8, commas and decimal points. Include these columns in any order:</p>
                    <code>time, lap, lapTime, distance, speed, throttle, brake</code>
                    <p>Use seconds for both clocks, metres for distance and km/h for speed.
                        For other speeds, use speedMps or speedMph instead of speed.</p>
                    <p>Pedals use 0–1. Values above 1 switch the entire column to percent.
                        Use throttlePct, brakePct or clutchPct to specify percent explicitly.</p>
                    <p>Start laps at 1 or higher. Reset lapTime and distance on each new lap.
                        Keep session time increasing. The last row at a repeated distance wins.</p>
                    <p>Optional channels include valid (true/false), steering in degrees,
                        rpm, gear, clutch, latG, longG and x/y/z coordinates in metres.</p>
                </details>

                <div
                    className={`dropzone${dragActive ? " active" : ""}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => inputRef.current?.click()}
                    onKeyDown={handleKeyDown}
                    onDragOver={handleDragOver}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                >
                    {file ? (
                        <>
                            <strong className="file-name">{file.name}</strong>
                            <span className="file-size">{formatSize(file.size)}</span>
                        </>
                    ) : (
                        <>
                            <strong className="dropzone-title">Drag and drop your CSV here</strong>
                            <span className="dropzone-hint">or click to choose a file (max 20 MB)</span>
                        </>
                    )}
                </div>

                <input
                    ref={inputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleInputChange}
                    hidden
                />

                {errorMessage && <p className="error" role="alert">{errorMessage}</p>}

                <button
                    type="button"
                    disabled={!file || mutation.isPending}
                    onClick={() => file && mutation.mutate({ file, simulationType })}
                >
                    {mutation.isPending ? "Uploading..." : "Upload"}
                </button>
            </div>
        </>
    );
}
