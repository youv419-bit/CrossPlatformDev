import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import Stripe from "stripe";
import { storage } from "./storage";
import { aiPDPAuditEngine } from "./services/ai-pdp-audit-engine";
import { auditRequestSchema, PLAN_LIMITS } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-10-29.clover",
});

const STRIPE_PRICE_MAP: Record<string, string> = {
  PRO: process.env.STRIPE_PRO_PRICE_ID || '',
  AGENCY: process.env.STRIPE_AGENCY_PRICE_ID || '',
};

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

function isTestMode(): boolean {
  return process.env.TEST_MODE === 'true';
}

const testModeAuditCache: Map<string, any> = new Map();

// Helper to get numeric userId from session with fallback for legacy sessions
async function getUserId(req: any): Promise<number | null> {
  if (!req.isAuthenticated()) {
    return null;
  }
  
  // New sessions have userId stored directly
  if (req.user.userId) {
    return req.user.userId;
  }
  
  // Fallback for legacy sessions: lookup by replId
  if (req.user.claims?.sub) {
    const user = await storage.getUserByReplId(req.user.claims.sub);
    if (user) {
      req.user.userId = user.id; // Update session for next request
      return user.id;
    }
  }
  
  return null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  await setupAuth(app);
  
  app.get('/api/auth/user', async (req: any, res) => {
    try {
      const userId = await getUserId(req);
      if (!userId) {
        return res.json({ user: null });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.json({ user: null });
      }
      
      const subscription = await storage.getSubscriptionByUserId(userId);
      const currentMonth = new Date().toISOString().slice(0, 7);
      const usage = await storage.getUsageForMonth(userId, currentMonth);
      
      res.json({
        user: user,
        subscription: subscription || { plan: 'FREE', status: 'active' },
        usage: usage || { auditsUsed: 0, month: currentMonth },
        testMode: isTestMode(),
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  
  // AI Provider Status Route
  app.get('/api/ai/status', async (req, res) => {
    try {
      const { multiAI } = await import('./services/ai-providers');
      const availableProviders = multiAI.getAvailableProviders();
      const bestProvider = multiAI.getBestProvider();
      
      const providerInfo = {
        claude: {
          name: 'Anthropic Claude',
          description: 'Most reliable and detailed analysis',
          available: availableProviders.includes('claude'),
          recommended: true
        },
        gemini: {
          name: 'Google Gemini',
          description: 'Fast and cost-effective analysis',
          available: availableProviders.includes('gemini'),
          recommended: true
        },
        openai: {
          name: 'OpenAI GPT-4',
          description: 'Comprehensive analysis (may have quota limits)',
          available: availableProviders.includes('openai'),
          recommended: false
        }
      };

      res.json({
        bestProvider,
        availableProviders,
        providerInfo,
        hasAnyProvider: availableProviders.length > 0
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to check AI status' });
    }
  });

  // Stripe: Create checkout session for subscription
  app.post('/api/create-checkout-session', isAuthenticated, async (req: any, res) => {
    try {
      const userId = await getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: 'User not authenticated' });
      }
      const { plan } = req.body;

      if (!['PRO', 'AGENCY'].includes(plan)) {
        return res.status(400).json({ message: 'Invalid plan' });
      }

      const priceId = STRIPE_PRICE_MAP[plan];
      if (!priceId) {
        return res.status(500).json({ message: `Stripe price not configured for ${plan} plan. Please contact support.` });
      }

      const user = await storage.getUser(userId);
      if (!user || !user.email) {
        return res.status(400).json({ message: 'User not found or missing email' });
      }

      let customerId = user.stripeCustomerId;

      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: { userId: user.id },
        });
        customerId = customer.id;
        await storage.updateUserStripeCustomerId(userId, customerId);
      }

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        success_url: `${req.headers.origin || 'http://localhost:5000'}/account?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.headers.origin || 'http://localhost:5000'}/pricing`,
        metadata: {
          userId: user.id,
          plan: plan,
        },
      });

      res.json({ sessionId: session.id, url: session.url });
    } catch (error: any) {
      console.error('Stripe checkout error:', error);
      res.status(500).json({ message: error.message || 'Failed to create checkout session' });
    }
  });

  // Stripe: Webhook handler for subscription events
  app.post('/api/stripe-webhook', async (req, res) => {
    const sig = req.headers['stripe-signature'];
    
    if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
      return res.status(400).send('Missing webhook signature or secret');
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          const userId = session.metadata?.userId;
          const plan = session.metadata?.plan;

          if (userId && plan && session.subscription) {
            const stripeSubscription = await stripe.subscriptions.retrieve(session.subscription as string);
            
            const existingSubscription = await storage.getSubscriptionByUserId(userId);
            if (existingSubscription) {
              await storage.updateSubscription(existingSubscription.id, {
                plan,
                status: 'active',
                stripeSubscriptionId: stripeSubscription.id,
                stripePriceId: stripeSubscription.items.data[0]?.price.id,
                currentPeriodStart: new Date((stripeSubscription as any).current_period_start * 1000),
                currentPeriodEnd: new Date((stripeSubscription as any).current_period_end * 1000),
                cancelAtPeriodEnd: false,
              });
            } else {
              await storage.createSubscription({
                userId,
                plan,
                status: 'active',
                stripeSubscriptionId: stripeSubscription.id,
                stripePriceId: stripeSubscription.items.data[0]?.price.id,
                currentPeriodStart: new Date((stripeSubscription as any).current_period_start * 1000),
                currentPeriodEnd: new Date((stripeSubscription as any).current_period_end * 1000),
                cancelAtPeriodEnd: false,
              });
            }
          }
          break;
        }

        case 'customer.subscription.updated': {
          const subscription = event.data.object as Stripe.Subscription;
          const dbSubscription = await storage.getSubscriptionByStripeId(subscription.id);

          if (dbSubscription) {
            await storage.updateSubscriptionByStripeId(subscription.id, {
              status: subscription.status === 'active' ? 'active' : subscription.status === 'canceled' ? 'canceled' : 'past_due',
              currentPeriodStart: new Date((subscription as any).current_period_start * 1000),
              currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
              cancelAtPeriodEnd: (subscription as any).cancel_at_period_end || false,
            });
          }
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          const dbSubscription = await storage.getSubscriptionByStripeId(subscription.id);

          if (dbSubscription) {
            await storage.updateSubscriptionByStripeId(subscription.id, {
              plan: 'FREE',
              status: 'canceled',
              cancelAtPeriodEnd: false,
            });
          }
          break;
        }
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error('Webhook handler error:', error);
      res.status(500).json({ message: error.message });
    }
  });

  // Stripe: Cancel subscription
  app.post('/api/cancel-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const userId = await getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: 'User not authenticated' });
      }
      const subscription = await storage.getSubscriptionByUserId(userId);

      if (!subscription || !subscription.stripeSubscriptionId) {
        return res.status(404).json({ message: 'No active subscription found' });
      }

      const updated = await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });

      await storage.updateSubscription(subscription.id, {
        cancelAtPeriodEnd: true,
      });

      res.json({ 
        message: 'Subscription will be canceled at period end',
        cancelAt: new Date((updated as any).current_period_end * 1000),
      });
    } catch (error: any) {
      console.error('Cancel subscription error:', error);
      res.status(500).json({ message: error.message || 'Failed to cancel subscription' });
    }
  });
  
  // Generate PDP Audit  
  app.post("/api/audits", async (req: any, res) => {
    try {
      let userId = await getUserId(req);
      
      if (!userId && !isTestMode()) {
        return res.status(401).json({ message: 'User not authenticated' });
      }
      
      if (!userId && isTestMode()) {
        console.log('[TEST MODE] Allowing unauthenticated audit');
        userId = 0;
      }
      
      const { websiteUrl, businessContext } = auditRequestSchema.parse(req.body);
      
      if (!isTestMode() && userId) {
        let subscription = await storage.getSubscriptionByUserId(userId);
        
        if (!subscription) {
          try {
            subscription = await storage.createSubscription({
              userId,
              plan: "FREE",
              status: "active",
            });
          } catch (error) {
            console.error("Failed to create subscription:", error);
          }
        }
        
        const plan = (subscription?.plan as keyof typeof PLAN_LIMITS) || 'FREE';
        const limits = PLAN_LIMITS[plan];
        const currentMonth = new Date().toISOString().slice(0, 7);
        const usage = await storage.getUsageForMonth(userId, currentMonth);
        
        if (limits.auditsPerMonth !== -1) {
          const usedAudits = usage?.auditsUsed || 0;
          if (usedAudits >= limits.auditsPerMonth) {
            return res.status(403).json({ 
              message: `You've reached your ${plan} plan limit of ${limits.auditsPerMonth} audits per month. Please upgrade to continue.`,
              limit: limits.auditsPerMonth,
              used: usedAudits,
            });
          }
        }
      }
      
      if (isTestMode()) {
        console.log('[TEST MODE] Bypassing auth and audit limits for testing');
      }
      
      console.log(`Processing PDP audit request for: ${websiteUrl}`);

      const auditResults = await aiPDPAuditEngine.auditWebsite(
        websiteUrl,
        businessContext
      );

      if (isTestMode() && userId === 0) {
        const testAuditId = `test-${Date.now()}`;
        const testAudit = {
          id: testAuditId,
          websiteUrl,
          auditResults,
          overallScore: auditResults.overallScore || 0,
          createdAt: new Date().toISOString()
        };
        testModeAuditCache.set(testAuditId, testAudit);
        console.log(`[TEST MODE] Cached audit with ID: ${testAuditId}`);
        
        res.json({
          ...auditResults,
          id: testAuditId,
          websiteUrl,
          createdAt: testAudit.createdAt
        });
      } else {
        const audit = await storage.createAudit({
          userId: userId!,
          websiteUrl,
          businessContext: businessContext || null,
          auditResults: auditResults,
          overallScore: auditResults.overallScore || 0
        });
        
        const currentMonth = new Date().toISOString().slice(0, 7);
        await storage.incrementUsage(userId!, currentMonth);

        res.json({
          ...auditResults,
          id: audit.id,
          websiteUrl,
          createdAt: audit.createdAt
        });
      }
    } catch (error) {
      console.error("Error generating audit:", error);
      res.status(500).json({ 
        message: "Failed to generate audit. Please check your website URL and try again.",
        error: (error as Error).message 
      });
    }
  });

  // Get audit by ID
  app.get("/api/audits/:id", async (req, res) => {
    try {
      const idParam = req.params.id;
      let audit: any = null;
      
      if (idParam.startsWith('test-') && testModeAuditCache.has(idParam)) {
        audit = testModeAuditCache.get(idParam);
        console.log(`[TEST MODE] Retrieved audit from cache: ${idParam}`);
      } else {
        const id = parseInt(idParam);
        if (!isNaN(id)) {
          audit = await storage.getAudit(id);
        }
      }
      
      if (!audit) {
        return res.status(404).json({ message: "Audit not found" });
      }

      res.json(audit);
    } catch (error) {
      console.error("Error fetching audit:", error);
      res.status(500).json({ message: "Failed to fetch audit" });
    }
  });

  // Get recent audits
  app.get("/api/audits", isAuthenticated, async (req: any, res) => {
    try {
      const userId = await getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: 'User not authenticated' });
      }
      const limit = parseInt(req.query.limit as string) || 10;
      const audits = await storage.getUserAudits(userId, limit);
      res.json(audits);
    } catch (error) {
      console.error("Error fetching audits:", error);
      res.status(500).json({ message: "Failed to fetch audits" });
    }
  });

  // Export audit as PDF with real screenshots
  app.get("/api/audits/:id/export/pdf", async (req, res) => {
    try {
      const idParam = req.params.id;
      let audit: any = null;
      
      if (idParam.startsWith('test-') && testModeAuditCache.has(idParam)) {
        audit = testModeAuditCache.get(idParam);
        console.log(`[TEST MODE] Retrieved audit from cache: ${idParam}`);
      } else {
        const id = parseInt(idParam);
        if (!isNaN(id)) {
          audit = await storage.getAudit(id);
        }
      }
      
      if (!audit || !audit.auditResults) {
        return res.status(404).json({ message: "Audit not found" });
      }

      // Generate simple PDP audit PDF report
      const { generateSimplePDPReport } = await import('./services/simple-pdf-export');
      const pdfBuffer = await generateSimplePDPReport(audit.auditResults as any);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="CRO-Audit-${audit.websiteUrl.replace(/https?:\/\//, '').replace(/[^a-zA-Z0-9]/g, '-')}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ message: "Failed to generate PDF report" });
    }
  });



  // Export audit as Word document
  app.get("/api/audits/:id/export/docx", async (req, res) => {
    try {
      const idParam = req.params.id;
      let audit: any = null;
      
      if (idParam.startsWith('test-') && testModeAuditCache.has(idParam)) {
        audit = testModeAuditCache.get(idParam);
        console.log(`[TEST MODE] Retrieved audit from cache: ${idParam}`);
      } else {
        const id = parseInt(idParam);
        if (!isNaN(id)) {
          audit = await storage.getAudit(id);
        }
      }
      
      if (!audit || !audit.auditResults) {
        return res.status(404).json({ message: "Audit not found" });
      }

      // Generate real Word document
      const { generatePDPAuditDocx } = await import('./services/docx-export');
      const docxBuffer = await generatePDPAuditDocx(audit.auditResults as any);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="CRO-Audit-${audit.websiteUrl.replace(/https?:\/\//, '').replace(/[^a-zA-Z0-9]/g, '-')}.docx"`);
      res.send(docxBuffer);
    } catch (error) {
      console.error("Error generating Word document:", error);
      res.status(500).json({ message: "Failed to generate Word document" });
    }
  });

  // Export audit as CRO Fix Report (Markdown)
  app.get("/api/audits/:id/export/fix-report", async (req, res) => {
    try {
      const idParam = req.params.id;
      let audit: any = null;
      
      if (idParam.startsWith('test-') && testModeAuditCache.has(idParam)) {
        audit = testModeAuditCache.get(idParam);
        console.log(`[TEST MODE] Retrieved audit from cache: ${idParam}`);
      } else {
        const id = parseInt(idParam);
        if (!isNaN(id)) {
          audit = await storage.getAudit(id);
        }
      }
      
      if (!audit || !audit.auditResults) {
        return res.status(404).json({ message: "Audit not found" });
      }

      const { generateCROFixReport } = await import('./services/cro-fix-report-generator');
      const report = await generateCROFixReport(audit.auditResults as any);
      
      res.json(report);
    } catch (error) {
      console.error("Error generating CRO Fix Report:", error);
      res.status(500).json({ message: "Failed to generate CRO Fix Report" });
    }
  });

  // Export CRO Fix Report as PDF
  app.get("/api/audits/:id/export/fix-report-pdf", async (req, res) => {
    try {
      const idParam = req.params.id;
      let audit: any = null;
      
      if (idParam.startsWith('test-') && testModeAuditCache.has(idParam)) {
        audit = testModeAuditCache.get(idParam);
        console.log(`[TEST MODE] Retrieved audit from cache: ${idParam}`);
      } else {
        const id = parseInt(idParam);
        if (!isNaN(id)) {
          audit = await storage.getAudit(id);
        }
      }
      
      if (!audit || !audit.auditResults) {
        return res.status(404).json({ message: "Audit not found" });
      }

      const { generateCROFixReport } = await import('./services/cro-fix-report-generator');
      const report = await generateCROFixReport(audit.auditResults as any);
      
      const { generateCROFixReportPDF } = await import('./services/cro-fix-report-pdf');
      const pdfBuffer = await generateCROFixReportPDF(report);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="CRO-Fix-Report-${audit.websiteUrl.replace(/https?:\/\//, '').replace(/[^a-zA-Z0-9]/g, '-')}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("Error generating CRO Fix Report PDF:", error);
      res.status(500).json({ message: "Failed to generate CRO Fix Report PDF" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
