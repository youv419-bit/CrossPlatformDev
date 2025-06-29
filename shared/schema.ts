import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const audits = pgTable("audits", {
  id: serial("id").primaryKey(),
  websiteUrl: text("website_url").notNull(),
  businessContext: text("business_context"),
  screenshotData: text("screenshot_data"),
  auditResults: jsonb("audit_results"),
  overallScore: integer("overall_score"),
  priorityIssues: integer("priority_issues"),
  mobileScore: integer("mobile_score"),
  estimatedImpact: text("estimated_impact"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const auditRequestSchema = z.object({
  websiteUrl: z.string().url("Please enter a valid URL"),
  businessContext: z.string().optional(),
  screenshotData: z.string().optional(),
});

export const auditSectionSchema = z.object({
  title: z.string(),
  status: z.enum(["good", "needs_attention", "critical"]),
  findings: z.array(z.string()),
  recommendations: z.array(z.string()),
  expectedImpact: z.string(),
});

export const auditResultsSchema = z.object({
  sections: z.array(auditSectionSchema),
  topRecommendations: z.array(z.object({
    title: z.string(),
    description: z.string(),
    timeEstimate: z.string(),
    impact: z.enum(["high", "medium", "low"]),
  })),
  executiveSummary: z.string(),
  overallScore: z.number().min(0).max(100),
  priorityIssues: z.number(),
  mobileScore: z.number().min(0).max(100),
  estimatedImpact: z.string(),
});

export const insertAuditSchema = createInsertSchema(audits).omit({
  id: true,
  createdAt: true,
});

export type InsertAudit = z.infer<typeof insertAuditSchema>;
export type Audit = typeof audits.$inferSelect;
export type AuditRequest = z.infer<typeof auditRequestSchema>;
export type AuditResults = z.infer<typeof auditResultsSchema>;
export type AuditSection = z.infer<typeof auditSectionSchema>;
