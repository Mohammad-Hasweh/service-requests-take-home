
type Status = "submitted" | "in_progress" | "resolved" | "rejected" | "closed";

const ALLOWED_TRANSITIONS: Record<Status, readonly Status[]> =
    {
        submitted: ["in_progress", "rejected"],
        in_progress: ["resolved", "rejected"],
        resolved: ["closed"],
        rejected: [],
        closed: [],
    } as const;

export function canTransition(from: Status, to: Status): boolean {
    const allowed = ALLOWED_TRANSITIONS[from];

    // Check if the desired "to" status is in the list of allowed targets
    return allowed.includes(to);

}

export type { Status };