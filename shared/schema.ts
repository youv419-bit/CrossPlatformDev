import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const audits = pgTable("audits", {
  id: serial("id").primaryKey(),
  websiteUrl: text("website_url").notNull(),
  businessContext: text("business_context"),
  auditResults: jsonb("audit_results"),
  overallScore: integer("overall_score"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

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

export const insertAuditSchema = createInsertSchema(audits).omit({
  id: true,
  createdAt: true,
});

export type InsertAudit = z.infer<typeof insertAuditSchema>;
export type Audit = typeof audits.$inferSelect;
export type AuditRequest = z.infer<typeof auditRequestSchema>;
export type PDPCriteria = z.infer<typeof pdpCriteriaSchema>;
export type PageAnalysis = z.infer<typeof pageAnalysisSchema>;
export type PDPAuditResults = z.infer<typeof pdpAuditResultsSchema>;
