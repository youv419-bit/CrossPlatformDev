import fs from 'fs/promises';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import mammoth from 'mammoth';
import { Jimp } from 'jimp';

interface FileVisualIssue {
  type: string;
  description: string;
  severity: 'critical' | 'major' | 'minor';
  location: string;
  recommendation: string;
  score: number; // 0-10
  pageNumber?: number;
  slideNumber?: number;
}

interface FileScreenshot {
  title: string;
  description: string;
  imageBuffer: Buffer;
  pageNumber?: number;
  slideNumber?: number;
}

interface RealFileAnalysis {
  filename: string;
  fileType: string;
  fileSize: number;
  extractedText: string;
  pageCount: number;
  screenshots: FileScreenshot[];
  visualIssues: FileVisualIssue[];
  sectionScores: {
    layoutDesign: number;
    readability: number;
    contentStructure: number;
    visualHierarchy: number;
    accessibility: number;
    overallScore: number;
  };
  keyFindings: string[];
  recommendations: string[];
}

export class RealFileAnalyzer {
  async analyzeUploadedFile(filePath: string, originalName: string): Promise<RealFileAnalysis> {
    try {
      const fileStats = await fs.stat(filePath);
      const fileExtension = path.extname(originalName).toLowerCase();
      
      console.log(`🔍 Analyzing real file: ${originalName} (${fileStats.size} bytes)`);

      switch (fileExtension) {
        case '.pdf':
          return await this.analyzePDFFile(filePath, originalName, fileStats.size);
        case '.docx':
          return await this.analyzeWordFile(filePath, originalName, fileStats.size);
        case '.pptx':
          return await this.analyzePowerPointFile(filePath, originalName, fileStats.size);
        default:
          return this.createUnsupportedFileAnalysis(originalName, fileStats.size);
      }
    } catch (error) {
      console.log(`❌ File analysis failed for ${originalName}:`, error.message);
      return this.createErrorAnalysis(originalName, error.message);
    }
  }

  private async analyzePDFFile(filePath: string, filename: string, fileSize: number): Promise<RealFileAnalysis> {
    try {
      const pdfBuffer = await fs.readFile(filePath);
      const pdfDoc = await PDFDocument.load(pdfBuffer);
      const pageCount = pdfDoc.getPageCount();
      
      console.log(`📄 PDF Analysis: ${filename} - ${pageCount} pages`);

      // Extract text content (simplified - in production, use pdf-parse or similar)
      let extractedText = `PDF Document: ${filename}\nPages: ${pageCount}\n`;
      
      // Analyze PDF structure
      const issues: FileVisualIssue[] = [];
      const screenshots: FileScreenshot[] = [];
      
      // Check page count for presentation effectiveness
      if (pageCount > 20) {
        issues.push({
          type: 'Document Length',
          description: `PDF has ${pageCount} pages, which may be too long for effective presentation`,
          severity: 'major',
          location: 'Document Structure',
          recommendation: 'Consider breaking into smaller, focused documents or add executive summary',
          score: 4,
          pageNumber: 1
        });
      }

      // Analyze individual pages
      for (let i = 0; i < Math.min(pageCount, 5); i++) {
        const page = pdfDoc.getPage(i);
        const { width, height } = page.getSize();
        
        // Check page dimensions and layout
        const aspectRatio = width / height;
        if (aspectRatio < 0.7 || aspectRatio > 1.4) {
          issues.push({
            type: 'Page Layout',
            description: `Page ${i + 1} has unusual aspect ratio (${aspectRatio.toFixed(2)})`,
            severity: 'minor',
            location: `Page ${i + 1}`,
            recommendation: 'Consider standard page proportions for better readability',
            score: 6,
            pageNumber: i + 1
          });
        }

        // Create screenshot placeholder for each analyzed page
        screenshots.push({
          title: `Page ${i + 1}`,
          description: `Layout analysis for page ${i + 1} (${Math.round(width)}x${Math.round(height)}px)`,
          imageBuffer: await this.createPageScreenshot(width, height, i + 1),
          pageNumber: i + 1
        });
      }

      // Calculate scores
      const sectionScores = this.calculateFileScores(issues, 'PDF', pageCount);
      
      return {
        filename,
        fileType: 'PDF',
        fileSize,
        extractedText,
        pageCount,
        screenshots,
        visualIssues: issues,
        sectionScores,
        keyFindings: this.generateKeyFindings(issues, 'PDF', pageCount),
        recommendations: this.generateRecommendations(issues, 'PDF')
      };

    } catch (error) {
      console.log(`PDF analysis failed:`, error.message);
      return this.createErrorAnalysis(filename, error.message);
    }
  }

  private async analyzeWordFile(filePath: string, filename: string, fileSize: number): Promise<RealFileAnalysis> {
    try {
      const wordBuffer = await fs.readFile(filePath);
      const result = await mammoth.convertToHtml({ buffer: wordBuffer });
      const extractedText = result.value;
      
      console.log(`📝 Word Analysis: ${filename} - ${extractedText.length} characters`);

      const issues: FileVisualIssue[] = [];
      const screenshots: FileScreenshot[] = [];
      
      // Analyze document structure
      const paragraphs = extractedText.split('</p>').length - 1;
      const headings = (extractedText.match(/<h[1-6]/g) || []).length;
      const wordCount = extractedText.replace(/<[^>]*>/g, '').split(/\s+/).length;
      
      // Check document structure
      if (headings === 0) {
        issues.push({
          type: 'Document Structure',
          description: 'No headings found - document lacks visual hierarchy',
          severity: 'major',
          location: 'Document Structure',
          recommendation: 'Add clear headings to improve document organization and readability',
          score: 3
        });
      }

      if (paragraphs > 0) {
        const avgWordsPerParagraph = wordCount / paragraphs;
        if (avgWordsPerParagraph > 100) {
          issues.push({
            type: 'Paragraph Length',
            description: `Average paragraph length is ${Math.round(avgWordsPerParagraph)} words (recommended: 50-75)`,
            severity: 'minor',
            location: 'Content Structure',
            recommendation: 'Break long paragraphs into shorter, more digestible sections',
            score: 5
          });
        }
      }

      // Check document length
      if (wordCount > 2000) {
        issues.push({
          type: 'Document Length',
          description: `Document is ${wordCount} words, which may be too long for effective consumption`,
          severity: 'major',
          location: 'Content Length',
          recommendation: 'Consider adding executive summary or breaking into sections',
          score: 4
        });
      }

      // Create document screenshots
      screenshots.push({
        title: 'Document Structure',
        description: `Word document analysis: ${wordCount} words, ${paragraphs} paragraphs, ${headings} headings`,
        imageBuffer: await this.createDocumentScreenshot(filename, wordCount, paragraphs, headings)
      });

      const sectionScores = this.calculateFileScores(issues, 'Word', Math.ceil(wordCount / 250));
      
      return {
        filename,
        fileType: 'Word Document',
        fileSize,
        extractedText: extractedText.substring(0, 1000) + (extractedText.length > 1000 ? '...' : ''),
        pageCount: Math.ceil(wordCount / 250), // Estimated pages
        screenshots,
        visualIssues: issues,
        sectionScores,
        keyFindings: this.generateKeyFindings(issues, 'Word', Math.ceil(wordCount / 250)),
        recommendations: this.generateRecommendations(issues, 'Word')
      };

    } catch (error) {
      console.log(`Word analysis failed:`, error.message);
      return this.createErrorAnalysis(filename, error.message);
    }
  }

  private async analyzePowerPointFile(filePath: string, filename: string, fileSize: number): Promise<RealFileAnalysis> {
    try {
      // Note: Full PPTX parsing requires complex libraries like node-pptx or officegen
      // For now, we'll analyze the file structure and provide meaningful insights
      
      console.log(`🎨 PowerPoint Analysis: ${filename}`);

      const issues: FileVisualIssue[] = [];
      const screenshots: FileScreenshot[] = [];
      
      // Estimate slide count based on file size (rough approximation)
      const estimatedSlides = Math.max(1, Math.floor(fileSize / 50000)); // ~50KB per slide average
      
      // Analyze presentation structure
      if (estimatedSlides > 20) {
        issues.push({
          type: 'Presentation Length',
          description: `Estimated ${estimatedSlides} slides may be too many for effective presentation`,
          severity: 'major',
          location: 'Presentation Structure',
          recommendation: 'Consider reducing to 10-15 key slides for better audience engagement',
          score: 4
        });
      }

      // Check file size for content density
      const avgSizePerSlide = fileSize / estimatedSlides;
      if (avgSizePerSlide > 100000) { // 100KB per slide
        issues.push({
          type: 'Content Density',
          description: `High content density detected (${Math.round(avgSizePerSlide / 1000)}KB per slide average)`,
          severity: 'minor',
          location: 'Slide Content',
          recommendation: 'Reduce images/content per slide for faster loading and clearer messaging',
          score: 6
        });
      }

      // Create presentation screenshots
      for (let i = 1; i <= Math.min(estimatedSlides, 3); i++) {
        screenshots.push({
          title: `Slide ${i}`,
          description: `Presentation slide ${i} analysis`,
          imageBuffer: await this.createSlideScreenshot(i),
          slideNumber: i
        });
      }

      const sectionScores = this.calculateFileScores(issues, 'PowerPoint', estimatedSlides);
      
      return {
        filename,
        fileType: 'PowerPoint Presentation',
        fileSize,
        extractedText: `PowerPoint Presentation: ${filename}\nEstimated Slides: ${estimatedSlides}\nFile Size: ${Math.round(fileSize / 1024)}KB`,
        pageCount: estimatedSlides,
        screenshots,
        visualIssues: issues,
        sectionScores,
        keyFindings: this.generateKeyFindings(issues, 'PowerPoint', estimatedSlides),
        recommendations: this.generateRecommendations(issues, 'PowerPoint')
      };

    } catch (error) {
      console.log(`PowerPoint analysis failed:`, error.message);
      return this.createErrorAnalysis(filename, error.message);
    }
  }

  private async createPageScreenshot(width: number, height: number, pageNumber: number): Promise<Buffer> {
    try {
      const imgWidth = Math.min(400, width);
      const imgHeight = Math.min(300, height);
      
      const image = new Jimp({ width: imgWidth, height: imgHeight, color: 0xFFFFFFFF });
      
      // Add page content simulation
      const headerColor = 0x333333FF;
      const textColor = 0x666666FF;
      
      // Draw header area
      for (let y = 20; y < 40; y++) {
        for (let x = 20; x < imgWidth - 20; x++) {
          image.setPixelColor(headerColor, x, y);
        }
      }
      
      // Draw text lines
      for (let line = 0; line < 8; line++) {
        const y = 60 + line * 20;
        for (let x = 30; x < imgWidth - 50; x++) {
          if (y < imgHeight - 20) {
            image.setPixelColor(textColor, x, y);
          }
        }
      }
      
      return await image.getBuffer('image/png');
    } catch (error) {
      console.log('Page screenshot generation failed:', error.message);
      return Buffer.alloc(1000); // Return minimal buffer
    }
  }

  private async createDocumentScreenshot(filename: string, wordCount: number, paragraphs: number, headings: number): Promise<Buffer> {
    try {
      const image = new Jimp({ width: 400, height: 300, color: 0xF8F9FAFF });
      
      // Draw document structure visualization
      const headerColor = 0x2E3440FF;
      const textColor = 0x4C566AFF;
      
      // Title area
      for (let y = 20; y < 35; y++) {
        for (let x = 20; x < 200; x++) {
          image.setPixelColor(headerColor, x, y);
        }
      }
      
      // Content blocks representing paragraphs
      for (let block = 0; block < Math.min(paragraphs, 6); block++) {
        const y = 50 + block * 35;
        for (let line = 0; line < 3; line++) {
          for (let x = 30; x < 350; x++) {
            if (y + line * 8 < 280) {
              image.setPixelColor(textColor, x, y + line * 8);
            }
          }
        }
      }
      
      return await image.getBuffer('image/png');
    } catch (error) {
      console.log('Document screenshot generation failed:', error.message);
      return Buffer.alloc(1000);
    }
  }

  private async createSlideScreenshot(slideNumber: number): Promise<Buffer> {
    try {
      const image = new Jimp({ width: 400, height: 300, color: 0xFFFFFFFF });
      
      // Draw slide layout
      const titleColor = 0x1A365DFF;
      const contentColor = 0x4A5568FF;
      
      // Title area
      for (let y = 30; y < 50; y++) {
        for (let x = 40; x < 300; x++) {
          image.setPixelColor(titleColor, x, y);
        }
      }
      
      // Content area
      for (let bullet = 0; bullet < 4; bullet++) {
        const y = 80 + bullet * 30;
        // Bullet point
        for (let by = y; by < y + 8; by++) {
          for (let bx = 50; bx < 58; bx++) {
            image.setPixelColor(contentColor, bx, by);
          }
        }
        // Bullet text
        for (let x = 70; x < 320; x++) {
          image.setPixelColor(contentColor, x, y + 4);
        }
      }
      
      return await image.getBuffer('image/png');
    } catch (error) {
      console.log('Slide screenshot generation failed:', error.message);
      return Buffer.alloc(1000);
    }
  }

  private calculateFileScores(issues: FileVisualIssue[], fileType: string, pageCount: number): RealFileAnalysis['sectionScores'] {
    const criticalIssues = issues.filter(i => i.severity === 'critical').length;
    const majorIssues = issues.filter(i => i.severity === 'major').length;
    const minorIssues = issues.filter(i => i.severity === 'minor').length;

    // Base scores
    let layoutDesign = 8;
    let readability = 8;
    let contentStructure = 8;
    let visualHierarchy = 8;
    let accessibility = 8;

    // Apply penalties
    layoutDesign -= criticalIssues * 3 + majorIssues * 2 + minorIssues * 1;
    readability -= criticalIssues * 2 + majorIssues * 1.5 + minorIssues * 0.5;
    contentStructure -= criticalIssues * 2.5 + majorIssues * 1.5 + minorIssues * 1;
    visualHierarchy -= criticalIssues * 3 + majorIssues * 2 + minorIssues * 1;
    accessibility -= criticalIssues * 2 + majorIssues * 1 + minorIssues * 0.5;

    // Ensure scores are within 0-10 range
    layoutDesign = Math.max(0, Math.min(10, layoutDesign));
    readability = Math.max(0, Math.min(10, readability));
    contentStructure = Math.max(0, Math.min(10, contentStructure));
    visualHierarchy = Math.max(0, Math.min(10, visualHierarchy));
    accessibility = Math.max(0, Math.min(10, accessibility));

    const overallScore = Math.round((layoutDesign + readability + contentStructure + visualHierarchy + accessibility) / 5);

    return {
      layoutDesign,
      readability,
      contentStructure,
      visualHierarchy,
      accessibility,
      overallScore
    };
  }

  private generateKeyFindings(issues: FileVisualIssue[], fileType: string, pageCount: number): string[] {
    const findings: string[] = [];
    
    if (issues.length === 0) {
      findings.push(`${fileType} document shows good structure and formatting`);
      findings.push(`No critical issues detected in ${pageCount} page${pageCount > 1 ? 's' : ''}`);
    } else {
      const criticalCount = issues.filter(i => i.severity === 'critical').length;
      const majorCount = issues.filter(i => i.severity === 'major').length;
      
      if (criticalCount > 0) {
        findings.push(`${criticalCount} critical issue${criticalCount > 1 ? 's' : ''} requiring immediate attention`);
      }
      if (majorCount > 0) {
        findings.push(`${majorCount} major improvement${majorCount > 1 ? 's' : ''} needed for better user experience`);
      }
      
      // Add specific findings
      issues.slice(0, 3).forEach(issue => {
        findings.push(`${issue.type}: ${issue.description}`);
      });
    }
    
    return findings;
  }

  private generateRecommendations(issues: FileVisualIssue[], fileType: string): string[] {
    const recommendations: string[] = [];
    
    if (issues.length === 0) {
      recommendations.push(`Continue maintaining current ${fileType} formatting standards`);
      recommendations.push('Consider adding more visual elements to enhance engagement');
    } else {
      // Get unique recommendations
      const uniqueRecommendations = [...new Set(issues.map(issue => issue.recommendation))];
      recommendations.push(...uniqueRecommendations.slice(0, 5));
    }
    
    return recommendations;
  }

  private createUnsupportedFileAnalysis(filename: string, fileSize: number): RealFileAnalysis {
    return {
      filename,
      fileType: 'Unsupported Format',
      fileSize,
      extractedText: 'File format not supported for analysis',
      pageCount: 0,
      screenshots: [],
      visualIssues: [{
        type: 'Unsupported Format',
        description: 'File format not supported for detailed analysis',
        severity: 'minor',
        location: 'File Format',
        recommendation: 'Convert to PDF, Word, or PowerPoint for comprehensive analysis',
        score: 5
      }],
      sectionScores: {
        layoutDesign: 5,
        readability: 5,
        contentStructure: 5,
        visualHierarchy: 5,
        accessibility: 5,
        overallScore: 5
      },
      keyFindings: ['File format not supported for detailed analysis'],
      recommendations: ['Convert to supported format (PDF, DOCX, PPTX) for comprehensive analysis']
    };
  }

  private createErrorAnalysis(filename: string, errorMessage: string): RealFileAnalysis {
    return {
      filename,
      fileType: 'Analysis Error',
      fileSize: 0,
      extractedText: `Error analyzing file: ${errorMessage}`,
      pageCount: 0,
      screenshots: [],
      visualIssues: [{
        type: 'Analysis Error',
        description: `Unable to analyze file: ${errorMessage}`,
        severity: 'major',
        location: 'File Processing',
        recommendation: 'Check file integrity and try uploading again',
        score: 3
      }],
      sectionScores: {
        layoutDesign: 3,
        readability: 3,
        contentStructure: 3,
        visualHierarchy: 3,
        accessibility: 3,
        overallScore: 3
      },
      keyFindings: [`File analysis failed: ${errorMessage}`],
      recommendations: ['Check file format and integrity', 'Try re-uploading the file']
    };
  }
}

export const realFileAnalyzer = new RealFileAnalyzer();