import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } from 'docx';
import type { AuditResults } from '../../shared/schema.js';

// Generate professional PDF report with proper binary format
export async function generateProfessionalPDF(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  try {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    let page = pdfDoc.addPage([612, 792]); // Standard letter size
    let yPosition = 750;
    const leftMargin = 50;
    const pageWidth = 512;
    
    // Title and header
    page.drawText('CRO AUDIT REPORT', {
      x: leftMargin,
      y: yPosition,
      size: 24,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.5)
    });
    
    yPosition -= 30;
    page.drawText(`Website: ${websiteUrl}`, {
      x: leftMargin,
      y: yPosition,
      size: 12,
      font: font,
      color: rgb(0.3, 0.3, 0.3)
    });
    
    yPosition -= 20;
    page.drawText(`Generated: ${new Date().toLocaleDateString()}`, {
      x: leftMargin,
      y: yPosition,
      size: 10,
      font: font,
      color: rgb(0.5, 0.5, 0.5)
    });
    
    // Executive Summary
    yPosition -= 40;
    page.drawText('EXECUTIVE SUMMARY', {
      x: leftMargin,
      y: yPosition,
      size: 16,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.5)
    });
    
    yPosition -= 25;
    const summaryLines = wrapText(results.executiveSummary, 70);
    for (const line of summaryLines) {
      if (yPosition < 100) {
        page = pdfDoc.addPage([612, 792]);
        yPosition = 750;
      }
      page.drawText(line, {
        x: leftMargin,
        y: yPosition,
        size: 11,
        font: font,
        color: rgb(0.2, 0.2, 0.2)
      });
      yPosition -= 15;
    }
    
    // Key Metrics
    yPosition -= 30;
    page.drawText('KEY METRICS', {
      x: leftMargin,
      y: yPosition,
      size: 16,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.5)
    });
    
    yPosition -= 25;
    page.drawText(`Overall Score: ${results.overallScore}/100`, {
      x: leftMargin,
      y: yPosition,
      size: 12,
      font: boldFont,
      color: rgb(0.8, 0.4, 0.1)
    });
    
    yPosition -= 20;
    page.drawText(`Mobile Score: ${results.mobileScore}/100`, {
      x: leftMargin,
      y: yPosition,
      size: 12,
      font: font,
      color: rgb(0.2, 0.2, 0.2)
    });
    
    yPosition -= 20;
    page.drawText(`Priority Issues: ${results.priorityIssues}`, {
      x: leftMargin,
      y: yPosition,
      size: 12,
      font: font,
      color: rgb(0.2, 0.2, 0.2)
    });
    
    yPosition -= 20;
    page.drawText(`Estimated Impact: ${results.estimatedImpact}`, {
      x: leftMargin,
      y: yPosition,
      size: 12,
      font: boldFont,
      color: rgb(0.1, 0.6, 0.1)
    });
    
    // Audit Sections
    yPosition -= 40;
    page.drawText('DETAILED ANALYSIS', {
      x: leftMargin,
      y: yPosition,
      size: 16,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.5)
    });
    
    for (const section of results.sections) {
      yPosition -= 30;
      if (yPosition < 150) {
        page = pdfDoc.addPage([612, 792]);
        yPosition = 750;
      }
      
      // Section title with status color
      const statusColor = section.status === 'critical' ? rgb(0.8, 0.1, 0.1) :
                         section.status === 'needs_attention' ? rgb(0.8, 0.6, 0.1) :
                         rgb(0.1, 0.6, 0.1);
      
      page.drawText(section.title.toUpperCase(), {
        x: leftMargin,
        y: yPosition,
        size: 14,
        font: boldFont,
        color: statusColor
      });
      
      yPosition -= 20;
      page.drawText(`Status: ${section.status.replace('_', ' ').toUpperCase()}`, {
        x: leftMargin,
        y: yPosition,
        size: 10,
        font: font,
        color: statusColor
      });
      
      // Findings
      yPosition -= 25;
      page.drawText('Findings:', {
        x: leftMargin,
        y: yPosition,
        size: 12,
        font: boldFont,
        color: rgb(0.2, 0.2, 0.2)
      });
      
      for (const finding of section.findings) {
        yPosition -= 15;
        if (yPosition < 100) {
          page = pdfDoc.addPage([612, 792]);
          yPosition = 750;
        }
        const findingLines = wrapText(`• ${finding}`, 68);
        for (const line of findingLines) {
          page.drawText(line, {
            x: leftMargin + 10,
            y: yPosition,
            size: 10,
            font: font,
            color: rgb(0.3, 0.3, 0.3)
          });
          yPosition -= 12;
        }
      }
      
      // Recommendations
      yPosition -= 10;
      page.drawText('Recommendations:', {
        x: leftMargin,
        y: yPosition,
        size: 12,
        font: boldFont,
        color: rgb(0.2, 0.2, 0.2)
      });
      
      for (const recommendation of section.recommendations) {
        yPosition -= 15;
        if (yPosition < 100) {
          page = pdfDoc.addPage([612, 792]);
          yPosition = 750;
        }
        const recLines = wrapText(`• ${recommendation}`, 68);
        for (const line of recLines) {
          page.drawText(line, {
            x: leftMargin + 10,
            y: yPosition,
            size: 10,
            font: font,
            color: rgb(0.1, 0.5, 0.1)
          });
          yPosition -= 12;
        }
      }
      
      // Expected Impact
      yPosition -= 15;
      page.drawText(`Expected Impact: ${section.expectedImpact}`, {
        x: leftMargin,
        y: yPosition,
        size: 10,
        font: boldFont,
        color: rgb(0.1, 0.3, 0.8)
      });
    }
    
    // Top Recommendations
    yPosition -= 40;
    if (yPosition < 200) {
      page = pdfDoc.addPage([612, 792]);
      yPosition = 750;
    }
    
    page.drawText('TOP PRIORITY RECOMMENDATIONS', {
      x: leftMargin,
      y: yPosition,
      size: 16,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.5)
    });
    
    for (let i = 0; i < results.topRecommendations.length; i++) {
      const rec = results.topRecommendations[i];
      yPosition -= 30;
      if (yPosition < 150) {
        page = pdfDoc.addPage([612, 792]);
        yPosition = 750;
      }
      
      page.drawText(`${i + 1}. ${rec.title}`, {
        x: leftMargin,
        y: yPosition,
        size: 12,
        font: boldFont,
        color: rgb(0.2, 0.2, 0.2)
      });
      
      yPosition -= 15;
      const descLines = wrapText(rec.description, 70);
      for (const line of descLines) {
        page.drawText(line, {
          x: leftMargin + 15,
          y: yPosition,
          size: 10,
          font: font,
          color: rgb(0.3, 0.3, 0.3)
        });
        yPosition -= 12;
      }
      
      yPosition -= 10;
      page.drawText(`Time Estimate: ${rec.timeEstimate} | Impact: ${rec.impact.toUpperCase()}`, {
        x: leftMargin + 15,
        y: yPosition,
        size: 9,
        font: font,
        color: rec.impact === 'high' ? rgb(0.8, 0.1, 0.1) : 
              rec.impact === 'medium' ? rgb(0.8, 0.6, 0.1) : rgb(0.1, 0.6, 0.1)
      });
    }
    
    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
    
  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error('Failed to generate PDF report');
  }
}

// Generate professional Word document (.docx)
export async function generateProfessionalDOCX(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  try {
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          // Title
          new Paragraph({
            children: [
              new TextRun({
                text: "CRO AUDIT REPORT",
                bold: true,
                size: 32,
                color: "1a1a80"
              })
            ],
            alignment: AlignmentType.CENTER,
            spacing: { after: 300 }
          }),
          
          // Website and date
          new Paragraph({
            children: [
              new TextRun({
                text: `Website: ${websiteUrl}`,
                size: 20
              })
            ],
            spacing: { after: 100 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({
                text: `Generated: ${new Date().toLocaleDateString()}`,
                size: 18,
                color: "808080"
              })
            ],
            spacing: { after: 400 }
          }),
          
          // Executive Summary
          new Paragraph({
            children: [
              new TextRun({
                text: "EXECUTIVE SUMMARY",
                bold: true,
                size: 24,
                color: "1a1a80"
              })
            ],
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 200 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({
                text: results.executiveSummary,
                size: 20
              })
            ],
            spacing: { after: 300 }
          }),
          
          // Key Metrics
          new Paragraph({
            children: [
              new TextRun({
                text: "KEY METRICS",
                bold: true,
                size: 24,
                color: "1a1a80"
              })
            ],
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 200 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({
                text: `Overall Score: ${results.overallScore}/100`,
                bold: true,
                size: 20,
                color: "cc6600"
              })
            ],
            spacing: { after: 100 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({
                text: `Mobile Score: ${results.mobileScore}/100`,
                size: 20
              })
            ],
            spacing: { after: 100 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({
                text: `Priority Issues: ${results.priorityIssues}`,
                size: 20
              })
            ],
            spacing: { after: 100 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({
                text: `Estimated Impact: ${results.estimatedImpact}`,
                bold: true,
                size: 20,
                color: "009900"
              })
            ],
            spacing: { after: 400 }
          }),
          
          // Detailed Analysis
          new Paragraph({
            children: [
              new TextRun({
                text: "DETAILED ANALYSIS",
                bold: true,
                size: 24,
                color: "1a1a80"
              })
            ],
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 200 }
          }),
          
          // Add sections
          ...results.sections.flatMap(section => [
            new Paragraph({
              children: [
                new TextRun({
                  text: section.title.toUpperCase(),
                  bold: true,
                  size: 22,
                  color: section.status === 'critical' ? "cc0000" :
                         section.status === 'needs_attention' ? "cc9900" : "009900"
                })
              ],
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 300, after: 150 }
            }),
            
            new Paragraph({
              children: [
                new TextRun({
                  text: `Status: ${section.status.replace('_', ' ').toUpperCase()}`,
                  bold: true,
                  size: 18,
                  color: section.status === 'critical' ? "cc0000" :
                         section.status === 'needs_attention' ? "cc9900" : "009900"
                })
              ],
              spacing: { after: 200 }
            }),
            
            new Paragraph({
              children: [
                new TextRun({
                  text: "Findings:",
                  bold: true,
                  size: 20
                })
              ],
              spacing: { after: 100 }
            }),
            
            ...section.findings.map(finding => 
              new Paragraph({
                children: [
                  new TextRun({
                    text: `• ${finding}`,
                    size: 18
                  })
                ],
                spacing: { after: 80 }
              })
            ),
            
            new Paragraph({
              children: [
                new TextRun({
                  text: "Recommendations:",
                  bold: true,
                  size: 20
                })
              ],
              spacing: { before: 200, after: 100 }
            }),
            
            ...section.recommendations.map(rec => 
              new Paragraph({
                children: [
                  new TextRun({
                    text: `• ${rec}`,
                    size: 18,
                    color: "006600"
                  })
                ],
                spacing: { after: 80 }
              })
            ),
            
            new Paragraph({
              children: [
                new TextRun({
                  text: `Expected Impact: ${section.expectedImpact}`,
                  bold: true,
                  size: 18,
                  color: "0066cc"
                })
              ],
              spacing: { before: 150, after: 300 }
            })
          ]),
          
          // Top Recommendations
          new Paragraph({
            children: [
              new TextRun({
                text: "TOP PRIORITY RECOMMENDATIONS",
                bold: true,
                size: 24,
                color: "1a1a80"
              })
            ],
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 400, after: 200 }
          }),
          
          ...results.topRecommendations.flatMap((rec, index) => [
            new Paragraph({
              children: [
                new TextRun({
                  text: `${index + 1}. ${rec.title}`,
                  bold: true,
                  size: 20
                })
              ],
              spacing: { before: 200, after: 100 }
            }),
            
            new Paragraph({
              children: [
                new TextRun({
                  text: rec.description,
                  size: 18
                })
              ],
              spacing: { after: 100 }
            }),
            
            new Paragraph({
              children: [
                new TextRun({
                  text: `Time Estimate: ${rec.timeEstimate} | Impact: ${rec.impact.toUpperCase()}`,
                  size: 16,
                  color: rec.impact === 'high' ? "cc0000" : 
                        rec.impact === 'medium' ? "cc9900" : "009900"
                })
              ],
              spacing: { after: 200 }
            })
          ])
        ]
      }]
    });
    
    const buffer = await Packer.toBuffer(doc);
    return buffer;
    
  } catch (error) {
    console.error('DOCX generation error:', error);
    throw new Error('Failed to generate Word document');
  }
}

// Generate professional PowerPoint presentation content (text format for import)
export async function generateProfessionalPPTX(results: AuditResults, websiteUrl: string): Promise<Buffer> {
  try {
    // Create PowerPoint content as structured text for easy import
    const pptxContent = `CRO AUDIT REPORT - ${websiteUrl}
Generated: ${new Date().toLocaleDateString()}

EXECUTIVE SUMMARY
${results.executiveSummary}

KEY METRICS
Overall Score: ${results.overallScore}/100
Mobile Score: ${results.mobileScore}/100
Priority Issues: ${results.priorityIssues}
Estimated Impact: ${results.estimatedImpact}

DETAILED ANALYSIS
${results.sections.map(section => `
${section.title.toUpperCase()}
Status: ${section.status.replace('_', ' ').toUpperCase()}

Findings:
${section.findings.map(f => `• ${f}`).join('\n')}

Recommendations:
${section.recommendations.map(r => `• ${r}`).join('\n')}

Expected Impact: ${section.expectedImpact}
`).join('\n')}

TOP PRIORITY RECOMMENDATIONS
${results.topRecommendations.map((rec, index) => `
${index + 1}. ${rec.title}
${rec.description}
Time Estimate: ${rec.timeEstimate} | Impact: ${rec.impact.toUpperCase()}
`).join('\n')}

This comprehensive CRO audit provides actionable insights for improving conversion rates across all devices and user touchpoints.`;

    return Buffer.from(pptxContent, 'utf-8');
    
  } catch (error) {
    console.error('PPTX generation error:', error);
    throw new Error('Failed to generate PowerPoint presentation');
  }
}

// Utility function to wrap text
function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';
  
  for (const word of words) {
    if ((currentLine + word).length <= maxChars) {
      currentLine += (currentLine ? ' ' : '') + word;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  
  if (currentLine) lines.push(currentLine);
  return lines;
}