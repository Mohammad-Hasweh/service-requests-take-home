import {
    describe,
    it,
    expect,
    beforeEach
}
    from "vitest"

import { eq } from "drizzle-orm"

import { createCallerFactory } from "~/server/trpc/trpc"
import { appRouter } from "~/server/trpc/root"

import { db } from "~/server/db"

import {
    users,
    serviceRequests,
    serviceRequestEvents
} from "~/server/db/schema"


import { truncateAllTables } from "./setup"


/** Creates a tRPC caller with the given session context */
const createCaller = createCallerFactory(appRouter)

//Returns a tRPC caller authenticated as the given user
function callerAs(userId: string, role: "customer" | "admin") {
    return createCaller(
        {
            db,
            session: {
                user: { id: userId, role },
                expires: "",
            }
        }
    );
}

//unauthenticated
function callerAnonymous() {
    return createCaller({
        db,
        session: null
    })
}

let fCustomerId: string
let sCustomerId: string
let adminId: string


beforeEach(async () => {
    // Truncate all application tables to start with a clean database
    await truncateAllTables();

    const inserted = await db
        .insert(users)
        .values([
            { email: "customer@example.com", name: "Ahmad-saad", role: "customer" as const },
            { email: "admin@example.com", name: "Mohammad Hasweh", role: "admin" as const },
            { email: "customer-b@example.com", name: "adam", role: "customer" as const },
        ])
        .returning();
    // Store the IDs for use in tests 
    fCustomerId = inserted[0]!.id;
    adminId = inserted[1]!.id;
    sCustomerId = inserted[2]!.id;
});



describe("serviceRequests", () => {
    describe("authorization", () => {
        it("rejects unauthenticated access to create", async () => {
            const caller = callerAnonymous();
            await expect(
                caller.serviceRequests.create({
                    type: "outage",
                    priority: "high",
                    description: "Test outage description that is long enough",
                }),
            ).rejects.toThrow("UNAUTHORIZED");
        });

        it("customer cannot call listAll (admin procedure)", async () => {
            const caller = callerAs(fCustomerId, "customer");
            await expect(
                caller.serviceRequests.listAll({}),
            ).rejects.toThrow("Admins only");
        });

        it("customer cannot call getOne (admin procedure)", async () => {
            const caller = callerAs(fCustomerId, "customer");
            await expect(
                caller.serviceRequests.getOne({ id: "00000000-0000-0000-0000-000000000000" }),
            ).rejects.toThrow("Admins only");
        });

        it("customer cannot call updateStatus (admin procedure)", async () => {
            const caller = callerAs(fCustomerId, "customer");
            await expect(
                caller.serviceRequests.updateStatus({
                    id: "00000000-0000-0000-0000-000000000000",
                    status: "in_progress",
                }),
            ).rejects.toThrow("Admins only");
        });

        it("customer cannot call addComment (admin procedure)", async () => {
            const caller = callerAs(fCustomerId, "customer");
            await expect(
                caller.serviceRequests.addComment({
                    id: "00000000-0000-0000-0000-000000000000",
                    visibility: "public",
                    body: "This should not be allowed",
                }),
            ).rejects.toThrow("Admins only");
        });
    });

    describe("ownership", () => {
        it("customer A cannot read customer B's request", async () => {
            const callerB = callerAs(sCustomerId, "customer");
            const requestB = await callerB.serviceRequests.create({
                type: "billing",
                priority: "low",
                description: "This is customer B's billing request",
            });

            const callerA = callerAs(fCustomerId, "customer");
            await expect(
                callerA.serviceRequests.getMine({ id: requestB.id }),
            ).rejects.toThrow("Request not found");
        });

        it("customer A can read their own request", async () => {
            const caller = callerAs(fCustomerId, "customer");
            const request = await caller.serviceRequests.create({
                type: "outage",
                priority: "high",
                description: "This is my own outage request test",
            });

            const fetched = await caller.serviceRequests.getMine({ id: request.id });
            expect(fetched.id).toBe(request.id);
            expect(fetched.reference).toBe(request.reference);
        });
    });

    describe("field-level visibility", () => {
        it("getMine strips internal comments from the response", async () => {
            const custCaller = callerAs(fCustomerId, "customer");
            const request = await custCaller.serviceRequests.create({
                type: "outage",
                priority: "high",
                description: "Test request for visibility verification",
            });

            const admCaller = callerAs(adminId, "admin");
            await admCaller.serviceRequests.addComment({
                id: request.id,
                visibility: "public",
                body: "This is a public comment visible to the customer",
            });
            await admCaller.serviceRequests.addComment({
                id: request.id,
                visibility: "internal",
                body: "This is an internal note NOT visible to the customer",
            });

            const fetched = await custCaller.serviceRequests.getMine({ id: request.id });

            expect(fetched.comments).toHaveLength(1);
            expect(fetched.comments[0]!.body).toBe(
                "This is a public comment visible to the customer",
            );
            const internalComments = fetched.comments.filter(
                (c) => c.visibility === "internal",
            );
            expect(internalComments).toHaveLength(0);

            const adminFetched = await admCaller.serviceRequests.getOne({ id: request.id });
            expect(adminFetched.comments).toHaveLength(2);
        });
    });

    describe("event logging", () => {
        it("create writes a service_request_events row", async () => {
            const caller = callerAs(fCustomerId, "customer");
            const request = await caller.serviceRequests.create({
                type: "start_service",
                priority: "medium",
                description: "Testing event creation on new request",
            });

            const events = await db
                .select()
                .from(serviceRequestEvents)
                .where(eq(serviceRequestEvents.requestId, request.id));
            expect(events).toHaveLength(1);
            expect(events[0]!.fromStatus).toBeNull();
            expect(events[0]!.toStatus).toBe("submitted");
            expect(events[0]!.actorId).toBe(fCustomerId);
        });
        it("updateStatus writes a service_request_events row", async () => {
            const custCaller = callerAs(fCustomerId, "customer");
            const request = await custCaller.serviceRequests.create({
                type: "outage",
                priority: "high",
                description: "Testing event creation on status update",
            });

            const admCaller = callerAs(adminId, "admin");
            await admCaller.serviceRequests.updateStatus({
                id: request.id,
                status: "in_progress",
            });

            const events = await db
                .select()
                .from(serviceRequestEvents)
                .where(eq(serviceRequestEvents.requestId, request.id));
            expect(events).toHaveLength(2);

            const updateEvent = events[1]!;
            expect(updateEvent.fromStatus).toBe("submitted");
            expect(updateEvent.toStatus).toBe("in_progress");
            expect(updateEvent.actorId).toBe(adminId);
        });
    });

    describe("status transitions via updateStatus", () => {
        it("rejects invalid transition submitted → closed", async () => {
            const custCaller = callerAs(fCustomerId, "customer");
            const request = await custCaller.serviceRequests.create({
                type: "outage",
                priority: "medium",
                description: "Testing invalid transition from submitted to closed",
            });

            const admCaller = callerAs(adminId, "admin");
            await expect(
                admCaller.serviceRequests.updateStatus({
                    id: request.id,
                    status: "closed",
                }),
            ).rejects.toThrow('Cannot transition from "submitted" to "closed"');
        });

        it("allows valid transition chain: submitted → in_progress → resolved → closed", async () => {
            const custCaller = callerAs(fCustomerId, "customer");
            const request = await custCaller.serviceRequests.create({
                type: "stop_service",
                priority: "low",
                description: "Testing full valid transition chain through all states",
            });

            const admCaller = callerAs(adminId, "admin");

            const r1 = await admCaller.serviceRequests.updateStatus({
                id: request.id,
                status: "in_progress",
            });
            expect(r1!.status).toBe("in_progress");

            const r2 = await admCaller.serviceRequests.updateStatus({
                id: request.id,
                status: "resolved",
            });
            expect(r2!.status).toBe("resolved");

            const r3 = await admCaller.serviceRequests.updateStatus({
                id: request.id,
                status: "closed",
            });
            expect(r3!.status).toBe("closed");

            const final = await admCaller.serviceRequests.getOne({ id: request.id });
            expect(final.status).toBe("closed");

            const events = await db
                .select()
                .from(serviceRequestEvents)
                .where(eq(serviceRequestEvents.requestId, request.id));
            expect(events).toHaveLength(4);
        });

        it("rejects updateStatus on non-existent request", async () => {
            const admCaller = callerAs(adminId, "admin");
            await expect(
                admCaller.serviceRequests.updateStatus({
                    id: "00000000-0000-0000-0000-000000000000",
                    status: "in_progress",
                }),
            ).rejects.toThrow("Request not found");
        });
    });

    describe("create", () => {
        it("creates a request with status submitted", async () => {
            const caller = callerAs(fCustomerId, "customer");
            const request = await caller.serviceRequests.create({
                type: "billing",
                priority: "medium",
                description: "I have a billing question about my last invoice",
            });

            expect(request.type).toBe("billing");
            expect(request.priority).toBe("medium");
            expect(request.status).toBe("submitted");
            expect(request.customerId).toBe(fCustomerId);
            expect(request.reference).toMatch(/^SR-/);
        });

        it("rejects description shorter than 10 characters", async () => {
            const caller = callerAs(fCustomerId, "customer");
            await expect(
                caller.serviceRequests.create({
                    type: "outage",
                    priority: "high",
                    description: "short",
                }),
            ).rejects.toThrow();
        });
    });
    describe("listMine", () => {
        it("returns only the authenticated customer's requests", async () => {
            const callerA = callerAs(fCustomerId, "customer");
            await callerA.serviceRequests.create({
                type: "outage",
                priority: "high",
                description: "Customer A's outage request for list test",
            });

            const callerB = callerAs(sCustomerId, "customer");
            await callerB.serviceRequests.create({
                type: "billing",
                priority: "low",
                description: "Customer B's billing request for list test",
            });

            const listA = await callerA.serviceRequests.listMine();
            expect(listA).toHaveLength(1);
            expect(listA[0]!.customerId).toBe(fCustomerId);
            const listB = await callerB.serviceRequests.listMine();
            expect(listB).toHaveLength(1);
            expect(listB[0]!.customerId).toBe(sCustomerId);
        });

        it("returns empty array when customer has no requests", async () => {
            const caller = callerAs(fCustomerId, "customer");
            const list = await caller.serviceRequests.listMine();
            expect(list).toHaveLength(0);
        });
    });
});


