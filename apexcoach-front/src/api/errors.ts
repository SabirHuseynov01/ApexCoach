type ProblemLike = {
    detail?: string;
    title?: string;
    message?: string;
};

export function getErrorMessage(
    error: unknown,
    fallback = "Something went wrong. Please try again.",
): string {
    if (typeof error === "object" && error !== null) {
        const problem = error as ProblemLike;
        return problem.detail ?? problem.message ?? problem.title ?? fallback;
    }
    return fallback;
}