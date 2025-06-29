import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import type { AuditResults } from '@shared/schema';

export async function generatePDFReport(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  // Create a simple HTML-based PDF alternative for now
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>CRO Audit Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        h1 { color: #2563eb; border-bottom: 2px solid #2563eb; }
        h2 { color: #374151; margin-top: 30px; }
        .metric { background: #f3f4f6; padding: 10px; margin: 10px 0; border-radius: 5px; }
        .recommendation { margin: 15px 0; padding: 10px; border-left: 4px solid #10b981; }
        .score { font-size: 24px; font-weight: bold; color: #059669; }
      </style>
    </head>
    <body>
      <h1>CRO Audit Report</h1>
      <p><strong>Website:</strong> ${websiteUrl}</p>
      <p><strong>Generated:</strong> ${new Date().toLocaleDateString()}</p>
      
      <h2>Executive Summary</h2>
      <p>${results.executiveSummary}</p>
      
      <h2>Key Metrics</h2>
      <div class="metric">
        <strong>Overall Score:</strong> <span class="score">${results.overallScore}/100</span>
      </div>
      <div class="metric">
        <strong>Mobile Score:</strong> <span class="score">${results.mobileScore}/100</span>
      </div>
      <div class="metric">
        <strong>Priority Issues:</strong> ${results.priorityIssues}
      </div>
      <div class="metric">
        <strong>Estimated Impact:</strong> ${results.estimatedImpact}
      </div>
      
      <h2>Top Recommendations</h2>
      ${results.topRecommendations.map((rec, index) => `
        <div class="recommendation">
          <h3>${index + 1}. ${rec.title}</h3>
          <p>${rec.description}</p>
          <p><strong>Time:</strong> ${rec.timeEstimate} | <strong>Impact:</strong> ${rec.impact}</p>
        </div>
      `).join('')}
      
      <h2>Detailed Analysis</h2>
      ${results.sections.map(section => `
        <h3>${section.title}</h3>
        <p><strong>Status:</strong> ${section.status.replace('_', ' ').toUpperCase()}</p>
        <h4>Key Findings:</h4>
        <ul>
          ${section.findings.map(finding => `<li>${finding}</li>`).join('')}
        </ul>
        <h4>Recommendations:</h4>
        <ul>
          ${section.recommendations.map(rec => `<li>${rec}</li>`).join('')}
        </ul>
        <p><strong>Expected Impact:</strong> ${section.expectedImpact}</p>
      `).join('')}
    </body>
    </html>
  `;
  
  return Buffer.from(htmlContent, 'utf-8');
}

export async function generatePPTReport(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  // Create a simple text-based presentation format for now
  const presentationContent = `
CRO AUDIT REPORT PRESENTATION
=============================

SLIDE 1: TITLE
--------------
CRO Audit Report
Website: ${websiteUrl}
Generated: ${new Date().toLocaleDateString()}

SLIDE 2: EXECUTIVE SUMMARY
--------------------------
${results.executiveSummary}

SLIDE 3: KEY METRICS
--------------------
Overall Score: ${results.overallScore}/100
Mobile Score: ${results.mobileScore}/100
Priority Issues: ${results.priorityIssues}
Estimated Impact: ${results.estimatedImpact}

SLIDE 4: TOP RECOMMENDATIONS
----------------------------
${results.topRecommendations.map((rec, index) => `
${index + 1}. ${rec.title}
   ${rec.description}
   Time: ${rec.timeEstimate} | Impact: ${rec.impact}
`).join('')}

SLIDE 5: DETAILED ANALYSIS
--------------------------
${results.sections.map(section => `
${section.title}
Status: ${section.status.replace('_', ' ').toUpperCase()}

Key Findings:
${section.findings.map(finding => `• ${finding}`).join('\n')}

Recommendations:
${section.recommendations.map(rec => `• ${rec}`).join('\n')}

Expected Impact: ${section.expectedImpact}
`).join('\n---\n')}
  `;
  
  return Buffer.from(presentationContent, 'utf-8');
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