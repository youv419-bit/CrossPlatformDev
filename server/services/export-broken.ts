import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import PptxGenJS from 'pptxgenjs';
import jsPDF from 'jspdf';
import { chromium } from 'playwright';
import type { AuditResults } from '@shared/schema';

// Function to capture website screenshot
async function captureWebsiteScreenshot(url: string): Promise<string> {
  try {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(url, { waitUntil: 'networkidle' });
    const screenshot = await page.screenshot({ fullPage: true, type: 'png' });
    await browser.close();
    return screenshot.toString('base64');
  } catch (error) {
    console.error('Error capturing screenshot:', error);
    return '';
  }
}

export async function generatePDFReport(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  try {
    const doc = new jsPDF();
    const pageHeight = doc.internal.pageSize.height;
    let yPosition = 20;

    // Title
    doc.setFontSize(24);
    doc.setTextColor(37, 99, 235);
    doc.text('CRO Audit Report', 20, yPosition);
    yPosition += 15;

    // Website info
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Website: ${websiteUrl}`, 20, yPosition);
    yPosition += 10;
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, yPosition);
    yPosition += 20;

    // Metrics
    doc.setFontSize(16);
    doc.setTextColor(37, 99, 235);
    doc.text('Key Metrics', 20, yPosition);
    yPosition += 15;

    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Overall Score: ${results.overallScore}/100`, 20, yPosition);
    yPosition += 10;
    doc.text(`Mobile Score: ${results.mobileScore}/100`, 20, yPosition);
    yPosition += 10;
    doc.text(`Priority Issues: ${results.priorityIssues}`, 20, yPosition);
    yPosition += 10;
    doc.text(`Estimated Impact: ${results.estimatedImpact}`, 20, yPosition);
    yPosition += 20;

    // Executive Summary
    doc.setFontSize(16);
    doc.setTextColor(37, 99, 235);
    doc.text('Executive Summary', 20, yPosition);
    yPosition += 15;

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    const summaryLines = doc.splitTextToSize(results.executiveSummary, 170);
    summaryLines.forEach((line: string) => {
      if (yPosition > pageHeight - 20) {
        doc.addPage();
        yPosition = 20;
      }
      doc.text(line, 20, yPosition);
      yPosition += 5;
    });
    yPosition += 15;

    // Top Recommendations
    doc.setFontSize(16);
    doc.setTextColor(37, 99, 235);
    doc.text('Priority Recommendations', 20, yPosition);
    yPosition += 15;

    results.topRecommendations.forEach((rec, index) => {
      if (yPosition > pageHeight - 40) {
        doc.addPage();
        yPosition = 20;
      }
      
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text(`${index + 1}. ${rec.title}`, 20, yPosition);
      yPosition += 10;
      
      doc.setFontSize(10);
      const descLines = doc.splitTextToSize(rec.description, 170);
      descLines.forEach((line: string) => {
        if (yPosition > pageHeight - 20) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(line, 25, yPosition);
        yPosition += 5;
      });
      
      doc.text(`Time: ${rec.timeEstimate} | Impact: ${rec.impact}`, 25, yPosition);
      yPosition += 15;
    });

    // Detailed Sections
    results.sections.forEach((section) => {
      if (yPosition > pageHeight - 60) {
        doc.addPage();
        yPosition = 20;
      }
      
      doc.setFontSize(14);
      doc.setTextColor(37, 99, 235);
      doc.text(section.title, 20, yPosition);
      yPosition += 10;
      
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      doc.text(`Status: ${section.status.toUpperCase()}`, 20, yPosition);
      yPosition += 15;
      
      doc.text('Key Findings:', 20, yPosition);
      yPosition += 8;
      section.findings.forEach((finding) => {
        const findingLines = doc.splitTextToSize(`• ${finding}`, 165);
        findingLines.forEach((line: string) => {
          if (yPosition > pageHeight - 20) {
            doc.addPage();
            yPosition = 20;
          }
          doc.text(line, 25, yPosition);
          yPosition += 5;
        });
      });
      
      yPosition += 5;
      doc.text('Recommendations:', 20, yPosition);
      yPosition += 8;
      section.recommendations.forEach((rec) => {
        const recLines = doc.splitTextToSize(`• ${rec}`, 165);
        recLines.forEach((line: string) => {
          if (yPosition > pageHeight - 20) {
            doc.addPage();
            yPosition = 20;
          }
          doc.text(line, 25, yPosition);
          yPosition += 5;
        });
      });
      
      yPosition += 10;
    });

    // Capture and add screenshot
    try {
      const screenshot = await captureWebsiteScreenshot(websiteUrl);
      if (screenshot) {
        doc.addPage();
        doc.setFontSize(16);
        doc.setTextColor(37, 99, 235);
        doc.text('Website Screenshot', 20, 20);
        
        // Add screenshot to PDF
        doc.addImage(`data:image/png;base64,${screenshot}`, 'PNG', 20, 35, 170, 100);
      }
    } catch (error) {
      console.error('Error adding screenshot to PDF:', error);
    }

    return Buffer.from(doc.output('arraybuffer'));
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF report');
  }
}

export async function generatePPTReport(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  try {
    const pptx = new PptxGenJS();
    
    // Slide 1: Title Slide
    const slide1 = pptx.addSlide();
    slide1.addText('CRO AUDIT REPORT', { 
      x: 1, y: 1.5, w: 8, h: 1.5, 
      fontSize: 44, bold: true, color: '2563eb', align: 'center' 
    });
    slide1.addText('Conversion Rate Optimization Analysis', { 
      x: 1, y: 3, w: 8, h: 0.8, 
      fontSize: 24, color: '6b7280', align: 'center' 
    });
    slide1.addText(`Website: ${websiteUrl}`, { 
      x: 1, y: 4.5, w: 8, h: 0.5, 
      fontSize: 16, align: 'center' 
    });
    slide1.addText(`Generated: ${new Date().toLocaleDateString()}`, { 
      x: 1, y: 5, w: 8, h: 0.5, 
      fontSize: 16, align: 'center' 
    });

    // Slide 2: Executive Summary
    const slide2 = pptx.addSlide();
    slide2.addText('EXECUTIVE SUMMARY', { 
      x: 0.5, y: 0.5, w: 9, h: 1, 
      fontSize: 32, bold: true, color: '2563eb' 
    });
    slide2.addText(results.executiveSummary, { 
      x: 0.5, y: 1.8, w: 9, h: 4, 
      fontSize: 16, lineSpacing: 28 
    });

    // Slide 3: Key Metrics
    const slide3 = pptx.addSlide();
    slide3.addText('KEY PERFORMANCE METRICS', { 
      x: 0.5, y: 0.5, w: 9, h: 1, 
      fontSize: 28, bold: true, color: '2563eb' 
    });
    
    // Add metric boxes
    slide3.addShape(pptx.ShapeType.rect, { 
      x: 1, y: 2, w: 3.5, h: 2, 
      fill: { color: '2563eb' }, 
      line: { color: '1d4ed8', width: 2 } 
    });
    slide3.addText(`${results.overallScore}/100`, { 
      x: 1, y: 2.3, w: 3.5, h: 0.8, 
      fontSize: 36, bold: true, color: 'ffffff', align: 'center' 
    });
    slide3.addText('Overall Score', { 
      x: 1, y: 3.2, w: 3.5, h: 0.5, 
      fontSize: 16, color: 'ffffff', align: 'center' 
    });

    slide3.addShape(pptx.ShapeType.rect, { 
      x: 5.5, y: 2, w: 3.5, h: 2, 
      fill: { color: '2563eb' }, 
      line: { color: '1d4ed8', width: 2 } 
    });
    slide3.addText(`${results.mobileScore}/100`, { 
      x: 5.5, y: 2.3, w: 3.5, h: 0.8, 
      fontSize: 36, bold: true, color: 'ffffff', align: 'center' 
    });
    slide3.addText('Mobile Score', { 
      x: 5.5, y: 3.2, w: 3.5, h: 0.5, 
      fontSize: 16, color: 'ffffff', align: 'center' 
    });

    slide3.addShape(pptx.ShapeType.rect, { 
      x: 1, y: 4.5, w: 3.5, h: 2, 
      fill: { color: 'd97706' }, 
      line: { color: 'b45309', width: 2 } 
    });
    slide3.addText(`${results.priorityIssues}`, { 
      x: 1, y: 4.8, w: 3.5, h: 0.8, 
      fontSize: 36, bold: true, color: 'ffffff', align: 'center' 
    });
    slide3.addText('Priority Issues', { 
      x: 1, y: 5.7, w: 3.5, h: 0.5, 
      fontSize: 16, color: 'ffffff', align: 'center' 
    });

    slide3.addShape(pptx.ShapeType.rect, { 
      x: 5.5, y: 4.5, w: 3.5, h: 2, 
      fill: { color: '16a34a' }, 
      line: { color: '15803d', width: 2 } 
    });
    slide3.addText(`${results.estimatedImpact}`, { 
      x: 5.5, y: 4.8, w: 3.5, h: 0.8, 
      fontSize: 36, bold: true, color: 'ffffff', align: 'center' 
    });
    slide3.addText('Estimated Impact', { 
      x: 5.5, y: 5.7, w: 3.5, h: 0.5, 
      fontSize: 16, color: 'ffffff', align: 'center' 
    });

    // Slide 4: Priority Recommendations
    const slide4 = pptx.addSlide();
    slide4.addText('PRIORITY RECOMMENDATIONS', { 
      x: 0.5, y: 0.5, w: 9, h: 1, 
      fontSize: 28, bold: true, color: '2563eb' 
    });
    
    let yPos = 1.8;
    results.topRecommendations.slice(0, 3).forEach((rec, index) => {
      slide4.addText(`${index + 1}. ${rec.title}`, { 
        x: 0.5, y: yPos, w: 9, h: 0.5, 
        fontSize: 18, bold: true, color: '1f2937' 
      });
      slide4.addText(rec.description, { 
        x: 0.8, y: yPos + 0.4, w: 8.2, h: 0.8, 
        fontSize: 14, lineSpacing: 20 
      });
      slide4.addText(`Time: ${rec.timeEstimate} | Impact: ${rec.impact.toUpperCase()}`, { 
        x: 0.8, y: yPos + 1.1, w: 8.2, h: 0.3, 
        fontSize: 12, color: '6b7280', italic: true 
      });
      yPos += 1.8;
    });

    // Slide 5: Detailed Analysis
    const slide5 = pptx.addSlide();
    slide5.addText('DETAILED SECTION ANALYSIS', { 
      x: 0.5, y: 0.5, w: 9, h: 1, 
      fontSize: 28, bold: true, color: '2563eb' 
    });
    
    yPos = 1.8;
    results.sections.slice(0, 3).forEach((section, index) => {
      const statusColor = section.status === 'critical' ? 'dc2626' : 
                          section.status === 'needs_attention' ? 'd97706' : '16a34a';
      
      slide5.addText(`${index + 1}. ${section.title}`, { 
        x: 0.5, y: yPos, w: 7, h: 0.4, 
        fontSize: 16, bold: true, color: '1f2937' 
      });
      slide5.addText(section.status.toUpperCase(), { 
        x: 7.5, y: yPos, w: 2, h: 0.4, 
        fontSize: 12, bold: true, color: statusColor, align: 'center' 
      });
      
      slide5.addText(`Key Finding: ${section.findings[0] || 'No specific findings'}`, { 
        x: 0.8, y: yPos + 0.5, w: 8.2, h: 0.6, 
        fontSize: 12, lineSpacing: 16 
      });
      slide5.addText(`Recommendation: ${section.recommendations[0] || 'No specific recommendation'}`, { 
        x: 0.8, y: yPos + 1.0, w: 8.2, h: 0.6, 
        fontSize: 12, color: '374151', lineSpacing: 16 
      });
      yPos += 1.8;
    });

    // Slide 6: Website Screenshot
    try {
      const screenshot = await captureWebsiteScreenshot(websiteUrl);
      if (screenshot) {
        const slide6 = pptx.addSlide();
        slide6.addText('WEBSITE SCREENSHOT ANALYSIS', { 
          x: 0.5, y: 0.5, w: 9, h: 1, 
          fontSize: 28, bold: true, color: '2563eb' 
        });
        slide6.addImage({ 
          data: `data:image/png;base64,${screenshot}`, 
          x: 1, y: 1.8, w: 8, h: 4.5 
        });
      }
    } catch (error) {
      console.error('Error adding screenshot to PPT:', error);
    }

    // Slide 7: Implementation Timeline
    const slide7 = pptx.addSlide();
    slide7.addText('IMPLEMENTATION ROADMAP', { 
      x: 0.5, y: 0.5, w: 9, h: 1, 
      fontSize: 28, bold: true, color: '2563eb' 
    });
    
    slide7.addText('IMMEDIATE ACTIONS (Week 1-2):', { 
      x: 0.5, y: 1.8, w: 9, h: 0.5, 
      fontSize: 18, bold: true, color: 'dc2626' 
    });
    slide7.addText('• Address critical mobile responsiveness issues\n• Implement primary value proposition improvements\n• Fix high-priority conversion funnel problems', { 
      x: 0.8, y: 2.3, w: 8.2, h: 1, 
      fontSize: 14, lineSpacing: 20 
    });

    slide7.addText('SHORT-TERM GOALS (Week 3-4):', { 
      x: 0.5, y: 3.5, w: 9, h: 0.5, 
      fontSize: 18, bold: true, color: 'd97706' 
    });
    slide7.addText('• Add social proof elements\n• Optimize loading speeds\n• Implement exit-intent strategies', { 
      x: 0.8, y: 4, w: 8.2, h: 1, 
      fontSize: 14, lineSpacing: 20 
    });

    slide7.addText('ONGOING OPTIMIZATION (Month 2+):', { 
      x: 0.5, y: 5.2, w: 9, h: 0.5, 
      fontSize: 18, bold: true, color: '16a34a' 
    });
    slide7.addText('• Monitor conversion rate improvements\n• A/B test new implementations\n• Continuously optimize based on data', { 
      x: 0.8, y: 5.7, w: 8.2, h: 1, 
      fontSize: 14, lineSpacing: 20 
    });

    return Buffer.from(await pptx.write('nodebuffer') as ArrayBuffer);
  } catch (error) {
    console.error('Error generating PowerPoint:', error);
    throw new Error('Failed to generate PowerPoint report');
  }
}

export async function generateDOCXReport(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        // Title
        new Paragraph({
          text: 'CRO Audit Report',
          heading: HeadingLevel.TITLE,
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: `Website: ${websiteUrl}`,
              bold: true,
            }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: `Generated: ${new Date().toLocaleDateString()}`,
            }),
          ],
        }),
        new Paragraph({ text: '' }), // Empty line
        
        // Executive Summary
        new Paragraph({
          text: 'Executive Summary',
          heading: HeadingLevel.HEADING_1,
        }),
        new Paragraph({
          text: results.executiveSummary,
        }),
        new Paragraph({ text: '' }),
        
        // Key Metrics
        new Paragraph({
          text: 'Key Metrics',
          heading: HeadingLevel.HEADING_1,
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'Overall Score: ', bold: true }),
            new TextRun({ text: `${results.overallScore}/100` }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'Mobile Score: ', bold: true }),
            new TextRun({ text: `${results.mobileScore}/100` }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'Priority Issues: ', bold: true }),
            new TextRun({ text: results.priorityIssues.toString() }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: 'Estimated Impact: ', bold: true }),
            new TextRun({ text: results.estimatedImpact }),
          ],
        }),
        new Paragraph({ text: '' }),
        
        // Priority Recommendations
        new Paragraph({
          text: 'Priority Recommendations',
          heading: HeadingLevel.HEADING_1,
        }),
        ...results.topRecommendations.flatMap((rec, index) => [
          new Paragraph({
            children: [
              new TextRun({ text: `${index + 1}. ${rec.title}`, bold: true }),
            ],
          }),
          new Paragraph({
            text: rec.description,
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Time: ', bold: true }),
              new TextRun({ text: rec.timeEstimate }),
              new TextRun({ text: ' | Impact: ', bold: true }),
              new TextRun({ text: rec.impact }),
            ],
          }),
          new Paragraph({ text: '' }),
        ]),
        
        // Detailed Analysis
        new Paragraph({
          text: 'Detailed Analysis',
          heading: HeadingLevel.HEADING_1,
        }),
        ...results.sections.flatMap(section => [
          new Paragraph({
            text: section.title,
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Status: ', bold: true }),
              new TextRun({ text: section.status.toUpperCase() }),
            ],
          }),
          new Paragraph({
            text: 'Key Findings:',
            heading: HeadingLevel.HEADING_3,
          }),
          ...section.findings.map(finding => new Paragraph({
            text: `• ${finding}`,
          })),
          new Paragraph({
            text: 'Recommendations:',
            heading: HeadingLevel.HEADING_3,
          }),
          ...section.recommendations.map(rec => new Paragraph({
            text: `• ${rec}`,
          })),
          new Paragraph({
            children: [
              new TextRun({ text: 'Expected Impact: ', bold: true }),
              new TextRun({ text: section.expectedImpact }),
            ],
          }),
          new Paragraph({ text: '' }),
        ]),
      ],
    }],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}