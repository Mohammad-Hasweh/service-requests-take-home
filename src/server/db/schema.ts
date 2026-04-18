import { pgTable, pgEnum, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
export const userRole = pgEnum("user_role", ["customer", "admin"]);

export const requestType = pgEnum("request_type", [
  "outage",
  "billing",
  "start_service",
  "stop_service",
  "other",
]);


export const requestStatus = pgEnum("request_status", [
  "submitted",
  "in_progress",
  "resolved",
  "rejected",
  "closed",
]);




export const requestPriority = pgEnum("request_priority", [
  "low",
  "medium",
  "high",
]);



export const commentVisibility = pgEnum("comment_visibility", [
  "public",   // Visible to both customers and admins
  "internal", // Visible only to admins (must be stripped from customer API responses)
]);



export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: userRole("role").notNull().default("customer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const serviceRequests = pgTable("service_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  reference: varchar("reference", { length: 20 }).notNull().unique(),
  customerId: uuid("customer_id").notNull().references(() => users.id),
  type: requestType("type").notNull(),
  priority: requestPriority("priority").notNull(),
  description: text("description").notNull(),
  status: requestStatus("status").notNull().default("submitted"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const serviceRequestEvents = pgTable("service_request_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id").notNull().references(() => serviceRequests.id),
  // Foreign key linking to the user who triggered this status change
  actorId: uuid("actor_id").notNull().references(() => users.id),
  fromStatus: requestStatus("from_status"),
  toStatus: requestStatus("to_status").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});


export const serviceRequestComments = pgTable("service_request_comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id").notNull().references(() => serviceRequests.id),
  // Foreign key linking to the admin who wrote this comment
  authorId: uuid("author_id").notNull().references(() => users.id),
  // Controls who can see this comment: "public" (customer+admin) or "internal" (admin-only)
  visibility: commentVisibility("visibility").notNull(),

  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});


// Define Drizzle relations for the users table to enable nested queries
export const usersRelations = relations(users, ({ many }) => ({
  // A user (customer) can submit many service requests
  serviceRequests: many(serviceRequests),
  // A user (admin) can be the actor in many status-change events
  events: many(serviceRequestEvents),
  // A user (admin) can author many comments
  comments: many(serviceRequestComments),
}));


export const serviceRequestsRelations = relations(serviceRequests, ({ one, many }) => ({
  // Each request belongs to exactly one customer
  customer: one(users, {
    fields: [serviceRequests.customerId],
    references: [users.id],
  }),
  // Each request can have many status-change events
  events: many(serviceRequestEvents),
  // Each request can have many comments
  comments: many(serviceRequestComments),
}));

export const serviceRequestEventsRelations = relations(serviceRequestEvents, ({ one }) => ({
  // Each event belongs to exactly one service request
  request: one(serviceRequests, {
    fields: [serviceRequestEvents.requestId],
    references: [serviceRequests.id],
  }),
  // Each event was triggered by exactly one user (the actor)
  actor: one(users, {
    fields: [serviceRequestEvents.actorId], // FK field on this table
    references: [users.id],                  // PK field on users
  }),
}));

export const serviceRequestCommentsRelations = relations(serviceRequestComments, ({ one }) => ({
  // Each comment belongs to exactly one service request
  request: one(serviceRequests, {
    fields: [serviceRequestComments.requestId], // FK field on this table
    references: [serviceRequests.id],            // PK field on service_requests
  }),
  // Each comment was written by exactly one user (the author)
  author: one(users, {
    fields: [serviceRequestComments.authorId], // FK field on this table
    references: [users.id],                     // PK field on users
  }),
}));


// Inferred SELECT type for the users table (what you get when reading from DB)
export type User = typeof users.$inferSelect;
// Inferred INSERT type for the users table (what you pass when inserting into DB)
export type NewUser = typeof users.$inferInsert;


export type ServiceRequest = typeof serviceRequests.$inferSelect;

export type NewServiceRequest = typeof serviceRequests.$inferInsert;

export type ServiceRequestEvent = typeof serviceRequestEvents.$inferSelect;

export type NewServiceRequestEvent = typeof serviceRequestEvents.$inferInsert;

export type ServiceRequestComment = typeof serviceRequestComments.$inferSelect;

export type NewServiceRequestComment = typeof serviceRequestComments.$inferInsert;
