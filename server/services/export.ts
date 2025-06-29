import { jsPDF } from 'jspdf';
import * as PptxGenJS from 'pptxgenjs';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import type { AuditResults } from '@shared/schema';

export async function generatePDFReport(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  const doc = new jsPDF();
  let yPosition = 20;
  
  // Header
  doc.setFontSize(20);
  doc.text('CRO Audit Report', 20, yPosition);
  yPosition += 10;
  
  doc.setFontSize(12);
  doc.text(`Website: ${websiteUrl}`, 20, yPosition);
  yPosition += 10;
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, yPosition);
  yPosition += 15;
  
  // Overview
  doc.setFontSize(16);
  doc.text('Executive Summary', 20, yPosition);
  yPosition += 10;
  
  doc.setFontSize(10);
  const splitSummary = doc.splitTextToSize(results.executiveSummary, 170);
  doc.text(splitSummary, 20, yPosition);
  yPosition += splitSummary.length * 5 + 10;
  
  // Scores
  doc.setFontSize(14);
  doc.text('Key Metrics', 20, yPosition);
  yPosition += 10;
  
  doc.setFontSize(10);
  doc.text(`Overall Score: ${results.overallScore}/100`, 20, yPosition);
  yPosition += 5;
  doc.text(`Mobile Score: ${results.mobileScore}/100`, 20, yPosition);
  yPosition += 5;
  doc.text(`Priority Issues: ${results.priorityIssues}`, 20, yPosition);
  yPosition += 5;
  doc.text(`Estimated Impact: ${results.estimatedImpact}`, 20, yPosition);
  yPosition += 15;
  
  // Top Recommendations
  doc.setFontSize(14);
  doc.text('Top Recommendations', 20, yPosition);
  yPosition += 10;
  
  results.topRecommendations.forEach((rec, index) => {
    if (yPosition > 250) {
      doc.addPage();
      yPosition = 20;
    }
    
    doc.setFontSize(12);
    doc.text(`${index + 1}. ${rec.title}`, 20, yPosition);
    yPosition += 8;
    
    doc.setFontSize(10);
    const splitDesc = doc.splitTextToSize(rec.description, 170);
    doc.text(splitDesc, 25, yPosition);
    yPosition += splitDesc.length * 4 + 5;
    
    doc.text(`Time: ${rec.timeEstimate} | Impact: ${rec.impact}`, 25, yPosition);
    yPosition += 10;
  });
  
  return Buffer.from(doc.output('arraybuffer'));
}

export async function generatePPTReport(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  const pres = new PptxGenJS.default();
  
  // Title slide
  const titleSlide = pres.addSlide();
  titleSlide.addText('CRO Audit Report', { x: 1, y: 2, w: 8, h: 1, fontSize: 32, bold: true });
  titleSlide.addText(websiteUrl, { x: 1, y: 3.5, w: 8, h: 0.5, fontSize: 16 });
  titleSlide.addText(`Generated: ${new Date().toLocaleDateString()}`, { x: 1, y: 4, w: 8, h: 0.5, fontSize: 14 });
  
  // Executive Summary slide
  const summarySlide = pres.addSlide();
  summarySlide.addText('Executive Summary', { x: 0.5, y: 0.5, w: 9, h: 1, fontSize: 24, bold: true });
  summarySlide.addText(results.executiveSummary, { x: 0.5, y: 1.5, w: 9, h: 4, fontSize: 14 });
  
  // Metrics slide
  const metricsSlide = pres.addSlide();
  metricsSlide.addText('Key Metrics', { x: 0.5, y: 0.5, w: 9, h: 1, fontSize: 24, bold: true });
  
  const metricsData = [
    [{ text: 'Metric', options: { bold: true } }, { text: 'Score', options: { bold: true } }],
    [{ text: 'Overall Score' }, { text: `${results.overallScore}/100` }],
    [{ text: 'Mobile Score' }, { text: `${results.mobileScore}/100` }],
    [{ text: 'Priority Issues' }, { text: results.priorityIssues.toString() }],
    [{ text: 'Estimated Impact' }, { text: results.estimatedImpact }]
  ];
  
  metricsSlide.addTable(metricsData, { x: 1, y: 1.5, w: 8, h: 3 });
  
  // Top Recommendations slide
  const recsSlide = pres.addSlide();
  recsSlide.addText('Top 5 Recommendations', { x: 0.5, y: 0.5, w: 9, h: 1, fontSize: 24, bold: true });
  
  results.topRecommendations.forEach((rec, index) => {
    recsSlide.addText(`${index + 1}. ${rec.title}`, { 
      x: 0.5, 
      y: 1.5 + (index * 0.8), 
      w: 9, 
      h: 0.4, 
      fontSize: 12, 
      bold: true 
    });
    recsSlide.addText(`${rec.description} (${rec.timeEstimate})`, { 
      x: 0.7, 
      y: 1.9 + (index * 0.8), 
      w: 8.3, 
      h: 0.4, 
      fontSize: 10 
    });
  });
  
  // Generate PowerPoint as base64 and convert to buffer
  const base64Data = await pres.write({ outputType: 'base64' });
  return Buffer.from(base64Data as string, 'base64');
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
        
        // Top Recommendations
        new Paragraph({
          text: 'Top 5 Recommendations',
          heading: HeadingLevel.HEADING_1,
        }),
        ...results.topRecommendations.flatMap((rec, index) => [
          new Paragraph({
            text: `${index + 1}. ${rec.title}`,
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            text: rec.description,
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Time Estimate: ', bold: true }),
              new TextRun({ text: rec.timeEstimate }),
              new TextRun({ text: ' | Impact: ', bold: true }),
              new TextRun({ text: rec.impact }),
            ],
          }),
          new Paragraph({ text: '' }),
        ]),
        
        // Detailed Sections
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
              new TextRun({ text: section.status.replace('_', ' ').toUpperCase() }),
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