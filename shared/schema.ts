import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations, sql } from "drizzle-orm";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table (compatible with Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  stripeCustomerId: varchar("stripe_customer_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Subscriptions table
export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  plan: varchar("plan").notNull().default("FREE"), // FREE, PRO, AGENCY
  status: varchar("status").notNull().default("active"), // active, canceled, past_due
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  stripePriceId: varchar("stripe_price_id"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Usage tracking table
export const usageTracking = pgTable("usage_tracking", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  month: varchar("month").notNull(), // Format: YYYY-MM
  auditsUsed: integer("audits_used").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Audits table
export const audits = pgTable("audits", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  websiteUrl: text("website_url").notNull(),
  businessContext: text("business_context"),
  auditResults: jsonb("audit_results"),
  overallScore: integer("overall_score"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  audits: many(audits),
  subscription: one(subscriptions, {
    fields: [users.id],
    references: [subscriptions.userId],
  }),
  usageTracking: many(usageTracking),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
}));

export const auditsRelations = relations(audits, ({ one }) => ({
  user: one(users, {
    fields: [audits.userId],
    references: [users.id],
  }),
}));

export const usageTrackingRelations = relations(usageTracking, ({ one }) => ({
  user: one(users, {
    fields: [usageTracking.userId],
    references: [users.id],
  }),
}));

export const auditRequestSchema = z.object({
  websiteUrl: z.string().url("Please enter a valid URL"),
  businessContext: z.string().optional(),
});

// PDP Criteria Schema - 20 specific criteria for Product Detail Pages
export const pdpCriteriaSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  weight: z.number(),
  status: z.enum(["pass", "fail", "partial"]),
  score: z.number().min(0).max(100),
  findings: z.array(z.string()),
  recommendations: z.array(z.string()),
  detectMethod: z.string(),
});

export const pageAnalysisSchema = z.object({
  pageType: z.enum(["homepage", "product"]),
  pageUrl: z.string(),
  pageTitle: z.string(),
  criteria: z.array(pdpCriteriaSchema),
  pageScore: z.number().min(0).max(100),
});

export const pdpAuditResultsSchema = z.object({
  websiteUrl: z.string(),
  businessContext: z.string().optional(),
  pages: z.array(pageAnalysisSchema),
  overallScore: z.number().min(0).max(100),
  totalWeightedScore: z.number(),
  maxPossibleScore: z.number(),
  executiveSummary: z.string(),
  topIssues: z.array(z.object({
    criterion: z.string(),
    impact: z.enum(["high", "medium", "low"]),
    description: z.string(),
    recommendation: z.string(),
  })),
  createdAt: z.string(),
});

// Upsert user schema for Replit Auth
export type UpsertUser = typeof users.$inferInsert;

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUsageTrackingSchema = createInsertSchema(usageTracking).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAuditSchema = createInsertSchema(audits).omit({
  id: true,
  createdAt: true,
});

// Type exports
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type UsageTracking = typeof usageTracking.$inferSelect;
export type InsertUsageTracking = z.infer<typeof insertUsageTrackingSchema>;
export type Audit = typeof audits.$inferSelect;
export type InsertAudit = z.infer<typeof insertAuditSchema>;
export type AuditRequest = z.infer<typeof auditRequestSchema>;
export type PDPCriteria = z.infer<typeof pdpCriteriaSchema>;
export type PageAnalysis = z.infer<typeof pageAnalysisSchema>;
export type PDPAuditResults = z.infer<typeof pdpAuditResultsSchema>;

// Plan limits configuration
export const PLAN_LIMITS = {
  FREE: { auditsPerMonth: 1, name: "Free", price: 0 },
  PRO: { auditsPerMonth: 5, name: "Pro", price: 29 },
  AGENCY: { auditsPerMonth: -1, name: "Agency", price: 149 }, // -1 = unlimited
} as const;

export type PlanType = keyof typeof PLAN_LIMITS;
