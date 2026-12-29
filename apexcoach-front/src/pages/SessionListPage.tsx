import { useState } from "react";

import { Link } from "react-router-dom";

import { useQuery } from "@tanstack/react-query";

import { telemetryFilesQuery } from "../api/queries";

import {
    formatDateTime,
    formatSize,
    formatSeconds,
} from "../lib/format";

import { UploadIcon } from "../components/icons";

import {
    ActionLink,
    Button,
    Notice,
    PageHeading,
} from "../ui/Controls";

import "./sessions.css";

function timestamp(iso?: string) {
    return Date.parse(iso ?? "") || 0;
}

export default function SessionListPage() {
    const [search, setSearch] = useState("");

    const [order, setOrder] = useState("new");

    const query = useQuery(
        telemetryFilesQuery(),
    );

    const files = query.data ?? [];

    const term = search
        .trim()
        .toLowerCase();

    const results = files
        .filter(file =>
            [
                file.fileName,

                file.simulationType?.replaceAll(
                    "_",
                    " ",
                ),
            ]
                .join(" ")
                .toLowerCase()
                .includes(term)
        )
        .sort((a, b) => {
            const recent =
                timestamp(b.uploadedAt)
                - timestamp(a.uploadedAt);

            if (order === "laps") {
                return (
                    (b.lapCount ?? 0)
                    - (a.lapCount ?? 0)
                ) || recent;
            }

            if (order === "name") {
                return (
                    a.fileName ?? ""
                ).localeCompare(
                    b.fileName ?? "",
                );
            }

            return recent;
        });

    const total = results.reduce(
        (number, file) =>
            number + (file.lapCount ?? 0),
        0,
    );

    return (
        <section
            className="library"
            aria-label="Saved telemetry"
        >
            <PageHeading
                eyebrow="Telemetry archive"
                title="Sessions"
                action={
                    <ActionLink to="/upload">
                        <UploadIcon />

                        Upload CSV
                    </ActionLink>
                }
            />

            {query.error && (
                <Notice
                    title="Sessions could not be refreshed"
                    error
                >
                    <p>
                        {query.error.message}
                    </p>

                    <Button
                        busy={query.isFetching}
                        onClick={() =>
                            void query.refetch()
                        }
                    >
                        Try again
                    </Button>
                </Notice>
            )}

            {query.isPending && (
                <Notice
                    title={
                        query.isPaused
                            ? "Waiting for connection…"
                            : "Loading sessions…"
                    }
                />
            )}

            {query.isSuccess && files.length === 0 && (
                <Notice
                    title="Your first session starts here"
                >
                    <p>
                        Upload a CSV to see lap times
                        and compare corners.
                    </p>

                    <ActionLink to="/upload">
                        Choose a file ↗
                    </ActionLink>
                </Notice>
            )}

            {files.length > 0 && (
                <>
                    <div className="library-tools">
                        <input
                            type="search"
                            placeholder="Search by file or simulator"
                            aria-label="Search by file or simulator"
                            value={search}
                            onChange={event =>
                                setSearch(
                                    event.target.value,
                                )
                            }
                        />

                        <select
                            aria-label="Sort sessions"
                            value={order}
                            onChange={event =>
                                setOrder(
                                    event.target.value,
                                )
                            }
                        >
                            <option value="new">
                                Newest first
                            </option>

                            <option value="laps">
                                Most laps
                            </option>

                            <option value="name">
                                File name
                            </option>
                        </select>
                    </div>

                    <div
                        className="library-count"
                        aria-live="polite"
                    >
                        {results.length}
                        {" / "}
                        {files.length}
                        {" sessions · "}
                        {total}
                        {" laps"}
                    </div>

                    {results.length === 0 ? (
                        <Notice
                            title="No matching sessions"
                        >
                            <Button
                                onClick={() =>
                                    setSearch("")
                                }
                            >
                                Clear search
                            </Button>
                        </Notice>
                    ) : (
                        <ul className="library-list">
                            {results.map((file, index) => (
                                <li key={file.id ?? index}>
                                    <div className="library-file">
                                        {file.id ? (
                                            <Link
                                                to={`/sessions/${file.id}`}
                                            >
                                                {file.fileName
                                                    || "Untitled session"}
                                            </Link>
                                        ) : (
                                            <strong>
                                                {file.fileName
                                                    || "Unavailable"}
                                            </strong>
                                        )}

                                        <small>
                                            {formatDateTime(
                                                file.uploadedAt,
                                            )}

                                            {" · "}

                                            {formatSize(
                                                file.fileSizeBytes,
                                            )}
                                        </small>
                                    </div>

                                    <span className="library-source">
                                        {file.simulationType
                                                ?.replaceAll("_", " ")
                                            ?? "—"}
                                    </span>

                                    <span className="library-num">
                                        <small>
                                            Laps
                                        </small>

                                        {file.lapCount ?? "—"}
                                    </span>

                                    <span className="library-num">
                                        <small>
                                            Best lap
                                        </small>

                                        {file.formattedBestLapTime
                                            || formatSeconds(
                                                file.bestLapTime,
                                            )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}
        </section>
    );
}