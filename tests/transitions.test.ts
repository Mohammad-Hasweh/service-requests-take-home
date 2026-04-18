import { describe, it, expect } from "vitest";
import { canTransition, type Status } from "~/server/service-requests/transitions";

describe("canTransition", () => {
    const allowedTransitions: [Status, Status][] = [
        ["submitted", "in_progress"],
        ["submitted", "rejected"],
        ["in_progress", "resolved"],
        ["in_progress", "rejected"],
        ["resolved", "closed"],
    ];

    const disallowedTransitions: [Status, Status][] = [
        // Same state
        ["submitted", "submitted"],
        ["in_progress", "in_progress"],
        ["resolved", "resolved"],
        // Skips
        ["submitted", "resolved"],
        ["submitted", "closed"],
        ["in_progress", "closed"],
        // Backwards
        ["in_progress", "submitted"],
        ["resolved", "in_progress"],
        ["resolved", "submitted"],
        // Invalid from resolved
        ["resolved", "rejected"],
        // Escaping terminal states (rejected)
        ["rejected", "submitted"],
        ["rejected", "in_progress"],
        ["rejected", "resolved"],
        ["rejected", "closed"],
        ["rejected", "rejected"],
        // Escaping terminal states (closed)
        ["closed", "submitted"],
        ["closed", "in_progress"],
        ["closed", "resolved"],
        ["closed", "rejected"],
        ["closed", "closed"],
    ];

    // The '%s' injects the strings from the array into the test name!
    it.each(allowedTransitions)("allows %s → %s", (from, to) => {
        expect(canTransition(from, to)).toBe(true);
    });

    // 3. The Loop for Disallowed Transitions
    it.each(disallowedTransitions)("disallows %s → %s", (from, to) => {
        expect(canTransition(from, to)).toBe(false);
    });
});