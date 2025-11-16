import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { 
  audits, 
  users, 
  subscriptions, 
  usageTracking,
  type Audit, 
  type InsertAudit,
  type User,
  type InsertUser,
  type Subscription,
  type InsertSubscription,
  type UsageTracking,
  type InsertUsageTracking,
} from "@shared/schema";

export interface IStorage {
  createAudit(audit: InsertAudit): Promise<Audit>;
  getAudit(id: number): Promise<Audit | undefined>;
  getUserAudits(userId: number, limit?: number): Promise<Audit[]>;
  
  getUser(id: number): Promise<User | undefined>;
  getUserByReplId(replId: string): Promise<User | undefined>;
  upsertUser(user: Partial<User>): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updateUser(id: number, data: Partial<User>): Promise<User | undefined>;
  updateUserStripeCustomerId(userId: number, stripeCustomerId: string): Promise<User | undefined>;
  
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  getSubscriptionByUserId(userId: number): Promise<Subscription | undefined>;
  getSubscriptionByStripeId(stripeSubscriptionId: string): Promise<Subscription | undefined>;
  updateSubscription(id: number, data: Partial<InsertSubscription>): Promise<Subscription | undefined>;
  updateSubscriptionByStripeId(stripeSubscriptionId: string, data: Partial<InsertSubscription>): Promise<Subscription | undefined>;
  
  getUsageForMonth(userId: number, month: string): Promise<UsageTracking | undefined>;
  incrementUsage(userId: number, month: string): Promise<UsageTracking>;
}

export class DbStorage implements IStorage {
  private db;

  constructor(connectionString: string) {
    neonConfig.webSocketConstructor = ws;
    neonConfig.useSecureWebSocket = true;
    neonConfig.pipelineConnect = false;
    neonConfig.fetchConnectionCache = true;
    
    const pool = new Pool({ connectionString });
    this.db = drizzle(pool);
  }

  async createAudit(insertAudit: InsertAudit): Promise<Audit> {
    const [audit] = await this.db.insert(audits).values(insertAudit).returning();
    return audit;
  }

  async getAudit(id: number): Promise<Audit | undefined> {
    const [audit] = await this.db.select().from(audits).where(eq(audits.id, id));
    return audit;
  }

  async getUserAudits(userId: number, limit: number = 10): Promise<Audit[]> {
    return this.db
      .select()
      .from(audits)
      .where(eq(audits.userId, userId))
      .orderBy(desc(audits.createdAt))
      .limit(limit);
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByReplId(replId: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.replId, replId));
    return user;
  }

  async upsertUser(userData: Partial<User>): Promise<User> {
    if (!userData.replId && !userData.email) {
      throw new Error("Either replId or email is required for user upsert");
    }
    
    const target = userData.replId ? users.replId : users.email;
    const [user] = await this.db
      .insert(users)
      .values(userData as any)
      .onConflictDoUpdate({
        target,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User | undefined> {
    const [user] = await this.db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserStripeCustomerId(userId: number, stripeCustomerId: string): Promise<User | undefined> {
    const [user] = await this.db
      .update(users)
      .set({ stripeCustomerId, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async createSubscription(insertSubscription: InsertSubscription): Promise<Subscription> {
    const [subscription] = await this.db
      .insert(subscriptions)
      .values(insertSubscription)
      .returning();
    return subscription;
  }

  async getSubscriptionByUserId(userId: number): Promise<Subscription | undefined> {
    const [subscription] = await this.db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .orderBy(desc(subscriptions.createdAt))
      .limit(1);
    return subscription;
  }

  async getSubscriptionByStripeId(stripeSubscriptionId: string): Promise<Subscription | undefined> {
    const [subscription] = await this.db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.stripeSubscriptionId, stripeSubscriptionId))
      .limit(1);
    return subscription;
  }

  async updateSubscription(id: number, data: Partial<InsertSubscription>): Promise<Subscription | undefined> {
    const [subscription] = await this.db
      .update(subscriptions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(subscriptions.id, id))
      .returning();
    return subscription;
  }

  async updateSubscriptionByStripeId(stripeSubscriptionId: string, data: Partial<InsertSubscription>): Promise<Subscription | undefined> {
    const [subscription] = await this.db
      .update(subscriptions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(subscriptions.stripeSubscriptionId, stripeSubscriptionId))
      .returning();
    return subscription;
  }

  async getUsageForMonth(userId: number, month: string): Promise<UsageTracking | undefined> {
    const [usage] = await this.db
      .select()
      .from(usageTracking)
      .where(and(eq(usageTracking.userId, userId), eq(usageTracking.month, month)));
    return usage;
  }

  async incrementUsage(userId: number, month: string): Promise<UsageTracking> {
    const existing = await this.getUsageForMonth(userId, month);
    
    if (existing) {
      const [updated] = await this.db
        .update(usageTracking)
        .set({
          auditsUsed: existing.auditsUsed + 1,
          updatedAt: new Date(),
        })
        .where(eq(usageTracking.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await this.db
        .insert(usageTracking)
        .values({ userId, month, auditsUsed: 1 })
        .returning();
      return created;
    }
  }
}

const connectionString = process.env.DATABASE_URL!;
export const storage = new DbStorage(connectionString);
