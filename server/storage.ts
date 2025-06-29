import { audits, type Audit, type InsertAudit } from "@shared/schema";

export interface IStorage {
  createAudit(audit: InsertAudit): Promise<Audit>;
  getAudit(id: number): Promise<Audit | undefined>;
  getUserAudits(limit?: number): Promise<Audit[]>;
}

export class MemStorage implements IStorage {
  private audits: Map<number, Audit>;
  private currentId: number;

  constructor() {
    this.audits = new Map();
    this.currentId = 1;
  }

  async createAudit(insertAudit: InsertAudit): Promise<Audit> {
    const id = this.currentId++;
    const audit: Audit = { 
      id,
      websiteUrl: insertAudit.websiteUrl,
      businessContext: insertAudit.businessContext || null,
      screenshotData: insertAudit.screenshotData || null,
      auditResults: insertAudit.auditResults || null,
      overallScore: insertAudit.overallScore || null,
      priorityIssues: insertAudit.priorityIssues || null,
      mobileScore: insertAudit.mobileScore || null,
      estimatedImpact: insertAudit.estimatedImpact || null,
      createdAt: new Date() 
    };
    this.audits.set(id, audit);
    return audit;
  }

  async getAudit(id: number): Promise<Audit | undefined> {
    return this.audits.get(id);
  }

  async getUserAudits(limit: number = 10): Promise<Audit[]> {
    const allAudits = Array.from(this.audits.values());
    return allAudits
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }
}

export const storage = new MemStorage();
