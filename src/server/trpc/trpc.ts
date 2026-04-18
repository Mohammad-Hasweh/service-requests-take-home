import { initTRPC, TRPCError } from "@trpc/server";

// Import superjson for automatic serialization of Dates, Maps, Sets, etc.
import superjson from "superjson";
import { ZodError } from "zod";

// Import the auth() function to read the current session from NextAuth
import { auth } from "~/server/auth";

// Import the database instance for use in procedure resolvers
import { db } from "~/server/db";

export const createTRPCContext = async () => {
  // Read the current authenticated session (null if not logged in)
  const session = await auth();
  return { db, session };
};

type Context = Awaited<ReturnType<typeof createTRPCContext>>;

// Initialize tRPC with our context type, superjson transformer, and error formatter
const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter: ({ shape, error }) => ({
    ...shape,
    data: {
      ...shape.data,
      zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
    },
  }),
});

export const createTRPCRouter = t.router;

// Export the caller factory for creating direct callers (used in tests)
export const createCallerFactory = t.createCallerFactory;


// No authentication required — anyone can call this
export const publicProcedure = t.procedure;


// Requires an authenticated session. Throws UNAUTHORIZED if no session.
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({
    ctx: {
      ...ctx,
      session: { ...ctx.session, user: ctx.session.user },
    },
  });
});



export const customerProcedure = protectedProcedure.use(({ ctx, next }) => {

  if (ctx.session.user.role !== "customer") {

    throw new TRPCError({ code: "FORBIDDEN", message: "Customers only" });
  }
  // Pass through with the same context — role is now guaranteed to be "customer"
  return next({ ctx });
});


export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {

  if (ctx.session.user.role !== "admin") {

    throw new TRPCError({ code: "FORBIDDEN", message: "Admins only" });
  }

  return next({ ctx });
});