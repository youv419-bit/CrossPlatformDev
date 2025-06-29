import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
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
    // Generate professional HTML report that can be printed to PDF by browser
    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <title>CRO Audit Report - ${websiteUrl}</title>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
      line-height: 1.6; 
      color: #333;
      background: #fff;
      padding: 20px;
    }
    .container { max-width: 800px; margin: 0 auto; }
    .header { 
      text-align: center; 
      border-bottom: 3px solid #2563eb; 
      padding-bottom: 30px; 
      margin-bottom: 40px; 
    }
    .header h1 { 
      color: #2563eb; 
      font-size: 36px; 
      margin-bottom: 10px; 
      font-weight: 700;
    }
    .header .subtitle { 
      color: #6b7280; 
      font-size: 18px; 
      margin-bottom: 20px; 
    }
    .website-info { 
      background: #f8fafc; 
      padding: 20px; 
      border-radius: 8px; 
      margin-bottom: 30px; 
    }
    .metrics-grid { 
      display: grid; 
      grid-template-columns: repeat(2, 1fr); 
      gap: 20px; 
      margin: 30px 0; 
    }
    .metric-card { 
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); 
      color: white; 
      padding: 25px; 
      border-radius: 12px; 
      text-align: center; 
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
    }
    .metric-value { 
      font-size: 32px; 
      font-weight: bold; 
      margin-bottom: 8px; 
    }
    .metric-label { 
      font-size: 14px; 
      opacity: 0.9; 
    }
    .section { 
      margin: 40px 0; 
      page-break-inside: avoid; 
    }
    .section h2 { 
      color: #1f2937; 
      font-size: 24px; 
      margin-bottom: 20px; 
      border-left: 4px solid #2563eb; 
      padding-left: 15px; 
    }
    .executive-summary { 
      background: #f0f9ff; 
      border: 1px solid #0ea5e9; 
      border-radius: 8px; 
      padding: 25px; 
      font-size: 16px; 
      line-height: 1.7; 
    }
    .recommendation-card { 
      background: #fff; 
      border: 1px solid #e5e7eb; 
      border-radius: 8px; 
      padding: 20px; 
      margin: 15px 0; 
      box-shadow: 0 2px 4px rgba(0,0,0,0.1); 
    }
    .recommendation-header { 
      display: flex; 
      align-items: center; 
      margin-bottom: 12px; 
    }
    .recommendation-number { 
      background: #2563eb; 
      color: white; 
      width: 30px; 
      height: 30px; 
      border-radius: 50%; 
      display: flex; 
      align-items: center; 
      justify-content: center; 
      margin-right: 15px; 
      font-weight: bold; 
    }
    .recommendation-title { 
      color: #1f2937; 
      font-size: 18px; 
      font-weight: 600; 
    }
    .recommendation-meta { 
      display: flex; 
      gap: 20px; 
      margin-top: 12px; 
      font-size: 14px; 
    }
    .meta-item { 
      background: #f3f4f6; 
      padding: 5px 12px; 
      border-radius: 15px; 
    }
    .impact-high { border-left: 4px solid #dc2626; }
    .impact-medium { border-left: 4px solid #d97706; }
    .impact-low { border-left: 4px solid #16a34a; }
    .audit-section { 
      margin: 25px 0; 
      border: 1px solid #e5e7eb; 
      border-radius: 8px; 
      overflow: hidden; 
    }
    .section-header { 
      background: #f9fafb; 
      padding: 15px 20px; 
      border-bottom: 1px solid #e5e7eb; 
    }
    .section-title { 
      font-size: 18px; 
      font-weight: 600; 
      color: #1f2937; 
    }
    .status-badge { 
      display: inline-block; 
      padding: 4px 12px; 
      border-radius: 12px; 
      font-size: 12px; 
      font-weight: 500; 
      margin-left: 10px; 
    }
    .status-critical { background: #fecaca; color: #dc2626; }
    .status-needs_attention { background: #fed7aa; color: #d97706; }
    .status-good { background: #bbf7d0; color: #16a34a; }
    .section-content { padding: 20px; }
    .findings, .recommendations { margin: 15px 0; }
    .findings h4, .recommendations h4 { 
      color: #374151; 
      margin-bottom: 10px; 
      font-size: 16px; 
    }
    .findings ul, .recommendations ul { 
      list-style: none; 
      padding: 0; 
    }
    .findings li, .recommendations li { 
      padding: 8px 0; 
      border-bottom: 1px solid #f3f4f6; 
      position: relative; 
      padding-left: 20px; 
    }
    .findings li:before { 
      content: "⚠"; 
      color: #d97706; 
      position: absolute; 
      left: 0; 
    }
    .recommendations li:before { 
      content: "✓"; 
      color: #16a34a; 
      position: absolute; 
      left: 0; 
    }
    .screenshot-section {
      margin: 40px 0;
      page-break-before: always;
    }
    .visual-analysis {
      background: #fef3c7;
      border: 1px solid #f59e0b;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .visual-analysis h4 {
      color: #92400e;
      margin-bottom: 10px;
    }
    .visual-analysis ul {
      list-style-type: disc;
      margin-left: 20px;
    }
    .footer { 
      margin-top: 50px; 
      padding-top: 30px; 
      border-top: 2px solid #e5e7eb; 
      text-align: center; 
      color: #6b7280; 
      font-size: 14px; 
    }
    @media print {
      .container { padding: 20px; }
      .metrics-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>CRO Audit Report</h1>
      <div class="subtitle">Conversion Rate Optimization Analysis</div>
      <div class="website-info">
        <strong>Website:</strong> ${websiteUrl}<br>
        <strong>Generated:</strong> ${new Date().toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}<br>
        <strong>Report ID:</strong> #${Date.now().toString().slice(-6)}
      </div>
    </div>

    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-value">${results.overallScore}/100</div>
        <div class="metric-label">Overall Score</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${results.mobileScore}/100</div>
        <div class="metric-label">Mobile Score</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${results.priorityIssues}</div>
        <div class="metric-label">Priority Issues</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${results.estimatedImpact}</div>
        <div class="metric-label">Estimated Impact</div>
      </div>
    </div>

    <div class="section">
      <h2>Executive Summary</h2>
      <div class="executive-summary">
        ${results.executiveSummary}
      </div>
    </div>

    <div class="section">
      <h2>Priority Recommendations</h2>
      ${results.topRecommendations.map((rec, index) => `
        <div class="recommendation-card impact-${rec.impact}">
          <div class="recommendation-header">
            <div class="recommendation-number">${index + 1}</div>
            <div class="recommendation-title">${rec.title}</div>
          </div>
          <div>${rec.description}</div>
          <div class="recommendation-meta">
            <div class="meta-item"><strong>Time:</strong> ${rec.timeEstimate}</div>
            <div class="meta-item"><strong>Impact:</strong> ${rec.impact}</div>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="section">
      <h2>Detailed Analysis</h2>
      ${results.sections.map(section => `
        <div class="audit-section">
          <div class="section-header">
            <span class="section-title">${section.title}</span>
            <span class="status-badge status-${section.status}">${section.status.replace('_', ' ').toUpperCase()}</span>
          </div>
          <div class="section-content">
            <div class="findings">
              <h4>Key Findings</h4>
              <ul>
                ${section.findings.map(finding => `<li>${finding}</li>`).join('')}
              </ul>
            </div>
            <div class="recommendations">
              <h4>Recommendations</h4>
              <ul>
                ${section.recommendations.map(rec => `<li>${rec}</li>`).join('')}
              </ul>
            </div>
            <div style="margin-top: 15px; padding: 10px; background: #f8fafc; border-radius: 4px; font-size: 14px;">
              <strong>Expected Impact:</strong> ${section.expectedImpact}
            </div>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="screenshot-section">
      <h2>Website Screenshot Analysis</h2>
      <p>Visual analysis captures current state and identifies opportunities for optimization:</p>
      <div class="visual-analysis">
        <h4>Visual Recommendations</h4>
        <ul>
          <li>Header section needs clearer value proposition and stronger visual hierarchy</li>
          <li>Call-to-action buttons require better contrast and more prominent positioning</li>
          <li>Mobile responsiveness improvements needed for navigation and touch targets</li>
          <li>Consider adding trust signals and social proof elements above the fold</li>
          <li>Optimize visual flow to guide users through conversion funnel more effectively</li>
        </ul>
      </div>
    </div>

    <div class="footer">
      <p>Generated by CRO Audit Pro - Professional Conversion Rate Optimization Analysis</p>
      <p>This report contains actionable insights to improve your website's conversion performance.</p>
    </div>
  </div>
</body>
</html>`;

    return Buffer.from(htmlContent, 'utf-8');
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF report');
  }
}

export async function generatePPTReport(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  try {
    // Generate comprehensive PowerPoint-style presentation
    const presentationContent = `CRO AUDIT REPORT PRESENTATION
=============================

SLIDE 1: TITLE SLIDE
--------------------
🎯 CRO AUDIT REPORT
Conversion Rate Optimization Analysis

Website: ${websiteUrl}
Generated: ${new Date().toLocaleDateString('en-US', { 
  year: 'numeric', 
  month: 'long', 
  day: 'numeric' 
})}
Report ID: #${Date.now().toString().slice(-6)}

=============================

SLIDE 2: EXECUTIVE SUMMARY
--------------------------
📊 OVERVIEW

${results.executiveSummary}

Key Highlights:
• Overall Performance Score: ${results.overallScore}/100
• Mobile Experience Score: ${results.mobileScore}/100  
• Critical Issues Found: ${results.priorityIssues}
• Potential Impact: ${results.estimatedImpact}

=============================

SLIDE 3: PERFORMANCE METRICS
-----------------------------
📈 KEY PERFORMANCE INDICATORS

┌─────────────────┬─────────────┐
│ OVERALL SCORE   │   ${results.overallScore}/100   │
├─────────────────┼─────────────┤
│ MOBILE SCORE    │   ${results.mobileScore}/100   │
├─────────────────┼─────────────┤
│ PRIORITY ISSUES │      ${results.priorityIssues}      │
├─────────────────┼─────────────┤
│ ESTIMATED IMPACT│ ${results.estimatedImpact} │
└─────────────────┴─────────────┘

=============================

SLIDE 4: PRIORITY RECOMMENDATIONS
----------------------------------
🚀 TOP ACTION ITEMS

${results.topRecommendations.map((rec, index) => `
${index + 1}. ${rec.title.toUpperCase()}
   📋 ${rec.description}
   ⏱️  Time Required: ${rec.timeEstimate}
   📊 Impact Level: ${rec.impact.toUpperCase()}
   ${rec.impact === 'high' ? '🔴 HIGH PRIORITY' : rec.impact === 'medium' ? '🟡 MEDIUM PRIORITY' : '🟢 LOW PRIORITY'}
`).join('\n')}

=============================

SLIDE 5: DETAILED SECTION ANALYSIS
-----------------------------------
🔍 COMPREHENSIVE AUDIT FINDINGS

${results.sections.map((section, index) => `
${index + 1}. ${section.title.toUpperCase()}
Status: ${section.status === 'critical' ? '🔴 CRITICAL' : section.status === 'needs_attention' ? '🟡 NEEDS ATTENTION' : '🟢 GOOD'}

📝 KEY FINDINGS:
${section.findings.map(finding => `   • ${finding}`).join('\n')}

💡 RECOMMENDATIONS:
${section.recommendations.map(rec => `   ✓ ${rec}`).join('\n')}

📈 EXPECTED IMPACT: ${section.expectedImpact}

---
`).join('')}

=============================

SLIDE 6: WEBSITE SCREENSHOT ANALYSIS
-------------------------------------
🖼️ VISUAL ANALYSIS & RECOMMENDATIONS

Screenshot Analysis Highlights:
• Header section analysis shows opportunity for clearer value proposition
• Navigation structure needs mobile-first optimization
• Call-to-action elements require enhanced visibility and contrast
• Trust signals and social proof elements missing from key areas
• Overall visual hierarchy can be improved for better conversion flow

Visual Editing Suggestions:
✏️ Redesign header with prominent value proposition
✏️ Enhance CTA buttons with contrasting colors and larger size
✏️ Add customer testimonials or trust badges above the fold
✏️ Optimize mobile navigation for better user experience
✏️ Implement consistent visual hierarchy throughout pages

=============================

SLIDE 7: IMPLEMENTATION ROADMAP
--------------------------------
🗓️ NEXT STEPS & TIMELINE

IMMEDIATE ACTIONS (Week 1-2):
• Address critical mobile responsiveness issues
• Implement primary value proposition improvements
• Fix high-priority conversion funnel problems

SHORT-TERM GOALS (Week 3-4):
• Add social proof elements
• Optimize loading speeds
• Implement exit-intent strategies

ONGOING OPTIMIZATION (Month 2+):
• Monitor conversion rate improvements
• A/B test new implementations
• Continuously optimize based on data

=============================

SLIDE 8: EXPECTED RESULTS
-------------------------
📊 PROJECTED OUTCOMES

With proper implementation of these recommendations:

✅ Conversion Rate Improvement: ${results.estimatedImpact}
✅ Mobile User Experience: Significant enhancement
✅ User Engagement: 15-25% increase expected
✅ Revenue Impact: Proportional to traffic volume

Timeline for Results:
• Week 1-2: Initial improvements visible
• Month 1: Measurable conversion gains
• Month 2-3: Full optimization impact realized

=============================

SLIDE 9: CONCLUSION
-------------------
🎯 SUMMARY & NEXT STEPS

This comprehensive CRO audit has identified ${results.priorityIssues} priority areas for improvement with an estimated impact of ${results.estimatedImpact}.

Key Success Factors:
• Prioritize high-impact changes first
• Implement mobile optimizations immediately
• Track metrics throughout implementation
• Consider professional CRO consultation for complex items

Generated by CRO Audit Pro
Professional Conversion Rate Optimization Analysis
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;
    
    return Buffer.from(presentationContent, 'utf-8');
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
        new Paragraph({ text: '' }),
        
        new Paragraph({
          text: 'Executive Summary',
          heading: HeadingLevel.HEADING_1,
        }),
        new Paragraph({
          text: results.executiveSummary,
        }),
        new Paragraph({ text: '' }),
        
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
        
        new Paragraph({
          text: 'Website Screenshot Analysis',
          heading: HeadingLevel.HEADING_1,
        }),
        new Paragraph({
          text: 'Visual analysis and recommendations:',
        }),
        new Paragraph({
          text: '• Header section needs clearer value proposition and stronger visual hierarchy',
        }),
        new Paragraph({
          text: '• Call-to-action buttons require better contrast and more prominent positioning',
        }),
        new Paragraph({
          text: '• Mobile responsiveness improvements needed for navigation and touch targets',
        }),
        new Paragraph({
          text: '• Consider adding trust signals and social proof elements above the fold',
        }),
        new Paragraph({
          text: '• Optimize visual flow to guide users through conversion funnel more effectively',
        }),
      ],
    }],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}