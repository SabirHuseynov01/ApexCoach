export default function RaceArt() {
    const road =
        "M-60 248H330C465 248 490 222 600 156S735 64 870 64H1260";

    return (
        <svg
            className="race-art"
            viewBox="0 0 1200 312"
            aria-hidden="true"
        >
            <g fill="none">
                <path
                    d={road}
                    stroke="#1e292c"
                    strokeWidth="124"
                />

                <path
                    d={road}
                    stroke="#e5e3da"
                    strokeWidth="98"
                />

                <path
                    d={road}
                    stroke="#e54929"
                    strokeWidth="98"
                    strokeDasharray="18 18"
                />

                <path
                    d={road}
                    stroke="#343b40"
                    strokeWidth="82"
                />

                <path
                    d={road}
                    stroke="#23292c"
                    strokeWidth="64"
                />

                <path
                    d={road}
                    stroke="#14181a"
                    strokeWidth="42"
                />

                <path
                    d={road}
                    stroke="#242b2e"
                    strokeWidth="34"
                />

                <path
                    d="M0 265H295C478 265 503 204 600 156S740 46 909 46H1200"
                    stroke="#85dcff"
                    strokeWidth="2"
                    strokeDasharray="8 7"
                />

                <path
                    d={road}
                    stroke="#ff582f"
                    strokeWidth="3"
                />
            </g>

            <g transform="translate(600 156) rotate(-31)">
                <path
                    fill="#090c0d"
                    d="M-47-22H-24V-12H21V-20H39V20H21V12H-24V22H-47Z"
                />

                <path
                    fill="#ff582f"
                    d="M-42-15L-19-9L-8-15H12L22-6L48-3V3L22 6L12 15H-8L-19 9L-42 15Z"
                />

                <path
                    fill="#faf4e9"
                    d="M-45-20H-40V20H-45ZM42-21H49V21H42ZM-34-3H3V3H-34Z"
                />

                <ellipse
                    cx="6"
                    rx="13"
                    ry="7"
                    fill="#111517"
                />

                <circle
                    cx="4"
                    r="4.5"
                    fill="#85dcff"
                />

                <path
                    d="M-64 0H-202M-51 11H-149M-57-11H-160"
                    stroke="#ff582f"
                    strokeWidth="2"
                />
            </g>
        </svg>
    );
}