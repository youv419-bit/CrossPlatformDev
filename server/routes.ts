import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { generateCROAudit, analyzeScreenshot } from "./services/openai";
import { generateProfessionalPDF, generateProfessionalDOCX, generateProfessionalPPTX } from "./services/professional-export";
import { generateWorldClassPDFReport } from "./services/world-class-pdf-export";
import { newComprehensiveAudit } from "./services/new-comprehensive-audit";
import { ultimateCROAudit, type UltimateAuditResult } from "./services/ultimate-cro-audit";
import { auditRequestSchema } from "@shared/schema";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // NEW: Ultimate CRO Audit with Real Playwright Screenshots
  app.post("/api/audits/ultimate", upload.fields([
    { name: 'screenshot', maxCount: 5 },
    { name: 'files', maxCount: 3 }
  ]), async (req, res) => {
    try {
      const { websiteUrl, businessContext } = auditRequestSchema.parse(req.body);
      
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const uploadedFiles = files?.files || [];
      
      console.log(`🌟 ULTIMATE AUDIT REQUEST:`, {
        url: websiteUrl,
        context: businessContext,
        files: uploadedFiles.length
      });

      // Generate ultimate audit with real browser screenshots
      const ultimateResults = await ultimateCROAudit.generateUltimateAudit(
        websiteUrl,
        businessContext,
        uploadedFiles
      );

      // Store results
      const auditId = await storage.createAudit({
        websiteUrl,
        businessContext: businessContext || null,
        auditResults: ultimateResults as any,
        overallScore: ultimateResults.scores.overall,
        mobileScore: ultimateResults.scores.mobile,
        screenshotPaths: ultimateResults.realScreenshots.map(s => `${s.device.toLowerCase()}-screenshot.png`)
      });

      res.json({ 
        id: auditId, 
        ...ultimateResults,
        message: "Ultimate CRO audit completed with real browser analysis" 
      });

    } catch (error) {
      console.error("Ultimate audit error:", error);
      res.status(500).json({ message: "Failed to generate ultimate audit", error: String(error) });
    }
  });
  
  // Generate CRO Audit with file and screenshot support
  app.post("/api/audits", upload.fields([
    { name: 'screenshot', maxCount: 5 },
    { name: 'files', maxCount: 3 }
  ]), async (req, res) => {
    try {
      const { websiteUrl, businessContext } = auditRequestSchema.parse(req.body);
      
      // Extract uploaded files and screenshots
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const screenshots = files?.screenshot || [];
      const uploadedFiles = files?.files || [];
      
      console.log(`Processing audit request:`, {
        url: websiteUrl,
        screenshots: screenshots.length,
        files: uploadedFiles.length,
        fileTypes: uploadedFiles.map(f => f.originalname)
      });

      // Generate comprehensive audit with REAL screenshots
      const auditResults = await newComprehensiveAudit.generateComprehensiveAudit(
        websiteUrl,
        businessContext,
        uploadedFiles
      );


      // Store audit results in memory storage
      const audit = await storage.createAudit({
        websiteUrl,
        businessContext: businessContext || null,
        screenshotData: null,
        auditResults: auditResults,
        overallScore: auditResults.overallScore || 0,
        priorityIssues: auditResults.priorityIssues || 0,
        mobileScore: auditResults.mobileScore || 0,
        estimatedImpact: auditResults.estimatedImpact || ""
      });

      res.json({
        ...auditResults,
        id: audit.id, // Use the storage ID for client reference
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

  // Export audit as PDF with real screenshots
  app.get("/api/audits/:id/export/pdf", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const audit = await storage.getAudit(id);
      
      if (!audit || !audit.auditResults) {
        return res.status(404).json({ message: "Audit not found" });
      }

      // Generate PDF with WORLD-CLASS comprehensive audit data and real screenshots
      const pdfBuffer = await generateWorldClassPDFReport(audit.auditResults as any);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="CRO-Audit-${audit.websiteUrl.replace(/https?:\/\//, '').replace(/[^a-zA-Z0-9]/g, '-')}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ message: "Failed to generate PDF report" });
    }
  });

  // Export audit as PowerPoint
  app.get("/api/audits/:id/export/ppt", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const audit = await storage.getAudit(id);
      
      if (!audit || !audit.auditResults) {
        return res.status(404).json({ message: "Audit not found" });
      }

      const pptBuffer = await generateProfessionalPPTX(audit.auditResults as any, audit.websiteUrl);
      
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename="CRO-Audit-${audit.websiteUrl.replace(/https?:\/\//, '').replace(/[^a-zA-Z0-9]/g, '-')}-PowerPoint.txt"`);
      res.send(pptBuffer);
    } catch (error) {
      console.error("Error generating PowerPoint:", error);
      res.status(500).json({ message: "Failed to generate PowerPoint report" });
    }
  });

  // Export audit as Word document
  app.get("/api/audits/:id/export/docx", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const audit = await storage.getAudit(id);
      
      if (!audit || !audit.auditResults) {
        return res.status(404).json({ message: "Audit not found" });
      }

      const docxBuffer = await generateProfessionalDOCX(audit.auditResults as any, audit.websiteUrl);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="CRO-Audit-${audit.websiteUrl.replace(/https?:\/\//, '').replace(/[^a-zA-Z0-9]/g, '-')}.docx"`);
      res.send(docxBuffer);
    } catch (error) {
      console.error("Error generating Word document:", error);
      res.status(500).json({ message: "Failed to generate Word document" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
