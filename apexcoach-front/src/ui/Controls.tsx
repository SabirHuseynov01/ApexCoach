import type {
    ComponentProps,
    ReactNode,
} from "react";

import { Link } from "react-router-dom";

type Style = {
    variant?: "primary" | "secondary";
};

export function Button({
                           variant = "secondary",
                           busy = false,
                           disabled,
                           type = "button",
                           className = "",
                           children,
                           ...props
                       }: ComponentProps<"button"> & Style & {
    busy?: boolean;
}) {
    return (
        <button
            {...props}
            type={type}
            disabled={disabled || busy}
            aria-busy={busy}
            className={`ui-btn ${className}`}
            data-variant={variant}
        >
            {busy && (
                <span
                    className="ui-spinner"
                    aria-hidden="true"
                />
            )}

            {children}
        </button>
    );
}

export function ActionLink({
                               variant = "primary",
                               className = "",
                               ...props
                           }: ComponentProps<typeof Link> & Style) {
    return (
        <Link
            {...props}
            className={`ui-btn ${className}`}
            data-variant={variant}
        />
    );
}

export function PageHeading({
                                eyebrow,
                                title,
                                action,
                            }: {
    eyebrow: string;
    title: string;
    action?: ReactNode;
}) {
    return (
        <header className="ui-heading">
            <div>
                <div className="ui-label">
                    {eyebrow}
                </div>

                <h1>
                    {title}
                </h1>
            </div>

            {action}
        </header>
    );
}

export function Notice({
                           title,
                           children,
                           error = false,
                       }: {
    title: string;
    children?: ReactNode;
    error?: boolean;
}) {
    return (
        <div
            className="ui-notice"
            role={error ? "alert" : "status"}
        >
            <strong>
                {title}
            </strong>

            {children}
        </div>
    );
}