import { useState } from "react";

import {
    Link,
    Navigate,
    NavLink,
    Outlet,
    useLocation,
    useOutletContext,
} from "react-router-dom";

import { useAuth } from "../auth/auth-context";

import {
    ListIcon,
    LogOutIcon,
    UploadIcon,
} from "../components/icons";

import RaceArt from "../components/RaceArt";

import {
    ActionLink,
    Button,
} from "../ui/Controls";

import "../apex.css";

import "./desktop.css";

const games = [
    [
        "F1 25",
        "Formula",
        "#ff5937",
    ],

    [
        "iRacing",
        "Multiclass",
        "#549cff",
    ],

    [
        "Assetto Corsa Competizione",
        "GT",
        "#fc4558",
    ],

    [
        "Le Mans Ultimate",
        "Endurance",
        "#da94ff",
    ],

    [
        "Assetto Corsa",
        "Circuit",
        "#ffb650",
    ],

    [
        "Automobilista 2",
        "Multiclass",
        "#56ce9a",
    ],

    [
        "Forza Motorsport",
        "Circuit",
        "#49cdda",
    ],

    [
        "Other / CSV",
        "General",
        "#acb7c0",
    ],
];

type GamePickerProps = {
    choose: (name: string) => void;
};

function GamePicker({
                        choose,
                    }: GamePickerProps) {
    const { logout } = useAuth();

    const [pick, setPick] =
        useState("");

    return (
        <main className="garage">
            <header>
                <div className="entry-brand">
                    <img
                        src="/apex.svg"
                        alt=""
                    />

                    ApexCoach
                </div>

                <Button onClick={logout}>
                    Sign out
                </Button>
            </header>

            <div className="ui-label">
                02 / Simulator profile
            </div>

            <h1>
                What do you drive?
            </h1>

            <p>
                Choose a profile for this session.
                All profiles use ApexCoach CSV files.
                Live game connections are in development.
            </p>

            <fieldset>
                <legend>
                    Choose one simulator
                </legend>

                {games.map(
                    ([name, category, color], i) => (
                        <label
                            key={name}
                            style={{
                                borderTopColor: color,
                            }}
                        >
                            <input
                                type="radio"
                                name="game"
                                checked={pick === name}
                                onChange={() =>
                                    setPick(name)
                                }
                            />

                            <small
                                style={{
                                    color,
                                }}
                            >
                                0{i + 1} / {category}
                            </small>

                            <strong>
                                {name}
                            </strong>
                        </label>
                    ),
                )}
            </fieldset>

            <Button
                variant="primary"
                disabled={!pick}
                onClick={() => choose(pick)}
            >
                {pick
                    ? "Continue with " + pick + " →"
                    : "Choose a simulator"}
            </Button>
        </main>
    );
}

export function DriverHome() {
    const game =
        useOutletContext<string>();

    return (
        <main className="driver-home">
            <div className="ui-label">
                Driver overview / CSV mode
            </div>

            <h1>
                {game}
            </h1>

            <p>
                Import a telemetry file or compare
                laps from your archive.
                Saved sessions are shared across
                all profiles.
            </p>

            <div className="entry-actions">
                <ActionLink to="/upload">
                    Import CSV ↗
                </ActionLink>

                <ActionLink
                    to="/review"
                    variant="secondary"
                >
                    Review latest session →
                </ActionLink>
            </div>

            <RaceArt />
        </main>
    );
}

export default function DesktopLayout() {
    const {
        user,
        logout,
        signedOut,
    } = useAuth();

    const location = useLocation();

    const [game, setGame] =
        useState("");

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                state={
                    signedOut
                        ? null
                        : {
                            from: location,
                        }
                }
            />
        );
    }

    if (!game) {
        return (
            <GamePicker
                choose={setGame}
            />
        );
    }

    return (
        <div className="pit">
            <aside className="pit-rail">
                <Link
                    to="/"
                    className="ax-brand"
                >
                    <img
                        src="/apex.svg"
                        alt=""
                    />

                    ApexCoach
                </Link>

                <Link
                    className="switch-game"
                    to="/"
                    onClick={() =>
                        setGame("")
                    }
                >
                    <strong>
                        {game}
                    </strong>

                    Change simulator ⇄
                </Link>

                <nav aria-label="Workspace">
                    <NavLink
                        to="/"
                        end
                    >
                        Overview
                    </NavLink>

                    <NavLink to="/review">
                        Lap review
                    </NavLink>

                    <NavLink to="/sessions">
                        <ListIcon />

                        Sessions
                    </NavLink>

                    <NavLink to="/upload">
                        <UploadIcon />

                        Upload CSV
                    </NavLink>
                </nav>

                <div className="pit-user">
                    <strong>
                        {user.displayName
                            || user.email
                            || "Driver"}
                    </strong>

                    <button
                        type="button"
                        onClick={logout}
                    >
                        <LogOutIcon />

                        Sign out
                    </button>
                </div>
            </aside>

            <div className="pit-content">
                <Outlet context={game} />
            </div>
        </div>
    );
}