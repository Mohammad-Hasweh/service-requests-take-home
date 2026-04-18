import { createTRPCRouter } from "./trpc";

import { serviceRequestsRouter } from "./service-requests_routers";

export const appRouter = createTRPCRouter({
  // Candidates add routers here, e.g.:
  serviceRequests: serviceRequestsRouter,
});

export type AppRouter = typeof appRouter;
