import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { generateCROAudit, analyzeScreenshot } from "./services/openai";
import { auditRequestSchema } from "@shared/schema";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Generate CRO Audit
  app.post("/api/audits", upload.single("screenshot"), async (req, res) => {
    try {
      const { websiteUrl, businessContext } = auditRequestSchema.parse(req.body);
      
      let screenshotAnalysis = "";
      if (req.file) {
        const base64Image = req.file.buffer.toString('base64');
        screenshotAnalysis = await analyzeScreenshot(base64Image);
      }

      const auditResults = await generateCROAudit(
        websiteUrl, 
        businessContext || "", 
        screenshotAnalysis
      );

      const audit = await storage.createAudit({
        websiteUrl,
        businessContext: businessContext || null,
        screenshotData: req.file ? req.file.buffer.toString('base64') : null,
        auditResults,
        overallScore: auditResults.overallScore || 0,
        priorityIssues: auditResults.priorityIssues || 0,
        mobileScore: auditResults.mobileScore || 0,
        estimatedImpact: auditResults.estimatedImpact || ""
      });

      res.json({
        id: audit.id,
        ...auditResults,
        websiteUrl,
        createdAt: audit.createdAt
      });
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
      const id = parseInt(req.params.id);
      const audit = await storage.getAudit(id);
      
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
  app.get("/api/audits", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const audits = await storage.getUserAudits(limit);
      res.json(audits);
    } catch (error) {
      console.error("Error fetching audits:", error);
      res.status(500).json({ message: "Failed to fetch audits" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
