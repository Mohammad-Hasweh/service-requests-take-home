import {
    createTRPCRouter,
    customerProcedure,
    adminProcedure,
}
    from "./trpc";

import { TRPCError } from "@trpc/server";

import { eq, desc, asc, and, type SQL } from "drizzle-orm";

import {
    serviceRequests,
    serviceRequestEvents,
    serviceRequestComments
}
    from "~/server/db/schema";


import {
    generateReference
}
    from "../service-requests/references"

import {
    canTransition,
    Status
} from "../service-requests/transitions"
import {
    createRequestInput,
    getRequestInput,
    listAllInput,
    updateStatusInput,
    addCommentInput,
} from "~/server/service-requests/validators";


export const serviceRequestsRouter = createTRPCRouter({
    create: customerProcedure.input(createRequestInput)
        .mutation(
            async ({ ctx, input }) => {

                const reference = generateReference();
                const [request] = await ctx.db
                    .insert(serviceRequests)
                    .values(
                        {
                            reference,
                            customerId: ctx.session.user.id,
                            type: input.type,
                            priority: input.priority,
                            description: input.description,
                            status: "submitted",

                        }
                    )
                    .returning();
                if (!request) {
                    throw new TRPCError(
                        {
                            code: "INTERNAL_SERVER_ERROR",
                            message: "Failed to create service request",
                        }
                    );
                }
                await ctx.db.insert(serviceRequestEvents).values(
                    {
                        requestId: request.id,
                        actorId: ctx.session.user.id,
                        fromStatus: null,
                        toStatus: "submitted"
                    }
                );
                return request;
            }),

    listMine: customerProcedure.query(async ({ ctx }) => {
        const requests = await ctx.db
            .select()
            .from(serviceRequests)
            .where(eq(serviceRequests.customerId, ctx.session.user.id))
            .orderBy(desc(serviceRequests.createdAt));
        return requests;
    }),


    getMine: customerProcedure.
        input(getRequestInput)
        .query(async ({ ctx, input }) => {
            const request = await ctx.db.query.serviceRequests.findFirst({
                where: and(eq(serviceRequests.id, input.id),
                    eq(serviceRequests.customerId, ctx.session.user.id)),
                with:
                {
                    events: {
                        with: {
                            actor: {
                                columns: { name: true },
                            },
                        },
                        orderBy: [asc(serviceRequestEvents.at)],
                    },
                    comments: {
                        where: eq(serviceRequestComments.visibility, "public"),
                        with: {
                            author: {
                                columns: { name: true },
                            },
                        },
                        orderBy: [asc(serviceRequestComments.createdAt)]
                    },
                },
            }
            );
            if (!request) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Request not found" });
            }
            return request;
        }),
    //Admin
    listAll: adminProcedure.input(listAllInput).query(async ({ ctx, input }) => {
        // Build an array of SQL WHERE conditions based on provided filters
        const conditions: SQL[] = []
        if (input.status) {
            conditions.push(eq(serviceRequests.status, input.status));
        }
        if (input.priority) {
            conditions.push(eq(serviceRequests.priority, input.priority));
        }
        // upack result and combine it 
        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        const orderByClause =
            input.sort === "asc" ? asc(serviceRequests.createdAt) : desc(serviceRequests.createdAt);

        const requests = await ctx.db.query.serviceRequests.findMany({
            where: whereClause,
            orderBy: [orderByClause],
            with: {
                customer: {
                    columns: { name: true, email: true },
                },
            },
        },
        );
        return requests
    }),

    // Returns full detail of a single request
    getOne: adminProcedure.input(getRequestInput).query(async ({ ctx, input }) => {
        const request = await ctx.db.query.serviceRequests.findFirst({
            where: eq(serviceRequests.id, input.id),
            with: {
                customer: {
                    columns: { name: true, email: true }
                },
                // Include ALL status-change events with actor details
                events: {
                    with: {
                        actor: {
                            columns: { name: true },
                        },
                    },
                    // Order events chronologically
                    orderBy: [asc(serviceRequestEvents.at)],
                },
                comments: {
                    with: {
                        author: {
                            columns: { name: true }
                        },
                    },
                    orderBy: [asc(serviceRequestComments.createdAt)]
                },

            },
        });
        if (!request) {
            throw new TRPCError({ code: "NOT_FOUND", message: "Request not found" });
        }

        return request;

    }),
    addComment: adminProcedure
        .input(addCommentInput)
        .mutation(async ({ ctx, input }) => {
            const existing = await ctx.db.query.serviceRequests.findFirst({
                where: eq(serviceRequests.id, input.id)
            });
            if (!existing) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Request not found" });
            }

            const [comment] = await ctx.db
                .insert(serviceRequestComments)
                .values({
                    requestId: input.id,
                    authorId: ctx.session.user.id,
                    visibility: input.visibility,
                    body: input.body,
                })
                .returning();


            return comment;
        }),
    updateStatus: adminProcedure
        .input(updateStatusInput)
        .mutation(async ({ ctx, input }) => {
            const existing = await ctx.db.query.serviceRequests.findFirst({
                where: eq(serviceRequests.id, input.id)
            })
            if (!existing) {
                throw new TRPCError({ code: "NOT_FOUND", message: "Request not found" });
            }
            if (!canTransition(existing.status as Status, input.status as Status)) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `Cannot transition from "${existing.status}" to "${input.status}"`,
                });
            }
            const [updated] = await ctx.db.
                update(serviceRequests)
                .set({
                    status: input.status,
                    updatedAt: new Date()
                })
                .where(eq(serviceRequests.id, input.id))
                .returning();

            await ctx.db
                .insert(serviceRequestEvents)
                .values({
                    requestId: input.id,
                    actorId: ctx.session.user.id,
                    fromStatus: existing.status,
                    toStatus: input.status,
                });
            return updated;

        })



});


