import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { ComprehensiveAuditResult } from './new-comprehensive-audit.js';

export async function generateNewPDFReport(audit: ComprehensiveAuditResult): Promise<Buffer> {
  console.log('🎯 Generating PDF report with REAL screenshots...');
  
  const pdfDoc = await PDFDocument.create();
  const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  
  // Page 1: Executive Summary
  const page1 = pdfDoc.addPage([612, 792]);
  let yPosition = 750;
  
  // Title
  page1.drawText('CRO Audit Report', {
    x: 50,
    y: yPosition,
    size: 24,
    font: helveticaBold,
    color: rgb(0.2, 0.2, 0.2)
  });
  
  yPosition -= 30;
  page1.drawText(`Website: ${audit.websiteUrl}`, {
    x: 50,
    y: yPosition,
    size: 12,
    font: helveticaFont,
    color: rgb(0.4, 0.4, 0.4)
  });
  
  yPosition -= 40;
  
  // Scores Section
  page1.drawText('Performance Scores:', {
    x: 50,
    y: yPosition,
    size: 16,
    font: helveticaBold
  });
  
  yPosition -= 25;
  page1.drawText(`Overall Score: ${audit.overallScore}/10`, {
    x: 70,
    y: yPosition,
    size: 12,
    font: helveticaFont
  });
  
  yPosition -= 20;
  page1.drawText(`Mobile Score: ${audit.mobileScore}/10`, {
    x: 70,
    y: yPosition,
    size: 12,
    font: helveticaFont
  });
  
  yPosition -= 20;
  page1.drawText(`Desktop Score: ${audit.desktopScore}/10`, {
    x: 70,
    y: yPosition,
    size: 12,
    font: helveticaFont
  });
  
  yPosition -= 20;
  page1.drawText(`Tablet Score: ${audit.tabletScore}/10`, {
    x: 70,
    y: yPosition,
    size: 12,
    font: helveticaFont
  });
  
  yPosition -= 40;
  
  // Device Analysis Section
  page1.drawText('Real Screenshot Analysis:', {
    x: 50,
    y: yPosition,
    size: 16,
    font: helveticaBold
  });
  
  yPosition -= 25;
  page1.drawText(`Screenshots captured: ${audit.deviceAnalyses.length} devices`, {
    x: 70,
    y: yPosition,
    size: 12,
    font: helveticaFont
  });
  
  yPosition -= 20;
  page1.drawText(`Critical issues found: ${audit.priorityIssues}`, {
    x: 70,
    y: yPosition,
    size: 12,
    font: helveticaFont
  });
  
  yPosition -= 20;
  page1.drawText(`Estimated impact: ${audit.estimatedImpact}`, {
    x: 70,
    y: yPosition,
    size: 12,
    font: helveticaFont
  });
  
  yPosition -= 40;
  
  // Executive Summary
  page1.drawText('Executive Summary:', {
    x: 50,
    y: yPosition,
    size: 16,
    font: helveticaBold
  });
  
  yPosition -= 25;
  const summaryWords = audit.executiveSummary.split(' ');
  let currentLine = '';
  const maxLineWidth = 500;
  
  for (const word of summaryWords) {
    const testLine = currentLine + (currentLine ? ' ' : '') + word;
    const textWidth = helveticaFont.widthOfTextAtSize(testLine, 12);
    
    if (textWidth > maxLineWidth && currentLine) {
      page1.drawText(currentLine, {
        x: 70,
        y: yPosition,
        size: 12,
        font: helveticaFont
      });
      yPosition -= 18;
      currentLine = word;
      
      if (yPosition < 100) break; // Prevent overflow
    } else {
      currentLine = testLine;
    }
  }
  
  if (currentLine && yPosition > 100) {
    page1.drawText(currentLine, {
      x: 70,
      y: yPosition,
      size: 12,
      font: helveticaFont
    });
  }
  
  // Page 2: Device Screenshots
  if (audit.deviceAnalyses.length > 0) {
    const page2 = pdfDoc.addPage([612, 792]);
    let yPos = 750;
    
    page2.drawText('Device Screenshot Analysis', {
      x: 50,
      y: yPos,
      size: 20,
      font: helveticaBold
    });
    
    yPos -= 40;
    
    for (const deviceAnalysis of audit.deviceAnalyses) {
      if (yPos < 200) {
        // Create new page if needed
        const newPage = pdfDoc.addPage([612, 792]);
        yPos = 750;
      }
      
      page2.drawText(`${deviceAnalysis.device} (${deviceAnalysis.viewport.width}x${deviceAnalysis.viewport.height})`, {
        x: 50,
        y: yPos,
        size: 14,
        font: helveticaBold
      });
      
      yPos -= 25;
      page2.drawText(`Score: ${deviceAnalysis.score}/10`, {
        x: 70,
        y: yPos,
        size: 12,
        font: helveticaFont
      });
      
      yPos -= 20;
      page2.drawText(`Critical Issues: ${deviceAnalysis.criticalIssues}`, {
        x: 70,
        y: yPos,
        size: 12,
        font: helveticaFont
      });
      
      yPos -= 20;
      page2.drawText(`Major Issues: ${deviceAnalysis.majorIssues}`, {
        x: 70,
        y: yPos,
        size: 12,
        font: helveticaFont
      });
      
      yPos -= 20;
      page2.drawText(`Minor Issues: ${deviceAnalysis.minorIssues}`, {
        x: 70,
        y: yPos,
        size: 12,
        font: helveticaFont
      });
      
      // Try to embed screenshot if available
      if (deviceAnalysis.screenshot && deviceAnalysis.screenshot.length > 0) {
        try {
          console.log(`Embedding ${deviceAnalysis.device} screenshot (${deviceAnalysis.screenshot.length} bytes)`);
          const pngImage = await pdfDoc.embedPng(deviceAnalysis.screenshot);
          const scaledDims = pngImage.scale(0.2); // Scale down to fit page
          
          if (yPos - scaledDims.height > 50) {
            page2.drawImage(pngImage, {
              x: 70,
              y: yPos - scaledDims.height - 10,
              width: scaledDims.width,
              height: scaledDims.height,
            });
            yPos -= scaledDims.height + 20;
          }
        } catch (error) {
          console.log(`Failed to embed ${deviceAnalysis.device} screenshot: ${error.message}`);
          page2.drawText(`[Screenshot: ${deviceAnalysis.device} - ${deviceAnalysis.screenshot.length} bytes]`, {
            x: 70,
            y: yPos - 20,
            size: 10,
            font: helveticaFont,
            color: rgb(0.6, 0.6, 0.6)
          });
          yPos -= 40;
        }
      }
      
      yPos -= 30;
    }
  }
  
  // Page 3: Detailed Findings
  const page3 = pdfDoc.addPage([612, 792]);
  let yPos3 = 750;
  
  page3.drawText('Detailed Audit Findings', {
    x: 50,
    y: yPos3,
    size: 20,
    font: helveticaBold
  });
  
  yPos3 -= 40;
  
  for (const section of audit.sections.slice(0, 3)) { // Limit to first 3 sections
    if (yPos3 < 150) break;
    
    page3.drawText(section.title, {
      x: 50,
      y: yPos3,
      size: 14,
      font: helveticaBold
    });
    
    yPos3 -= 20;
    page3.drawText(`Status: ${section.status.replace('_', ' ').toUpperCase()}`, {
      x: 70,
      y: yPos3,
      size: 10,
      font: helveticaFont
    });
    
    yPos3 -= 25;
    page3.drawText('Key Findings:', {
      x: 70,
      y: yPos3,
      size: 12,
      font: helveticaBold
    });
    
    yPos3 -= 15;
    for (const finding of section.findings.slice(0, 2)) {
      if (yPos3 < 100) break;
      const truncatedFinding = finding.length > 80 ? finding.substring(0, 80) + '...' : finding;
      page3.drawText(`• ${truncatedFinding}`, {
        x: 90,
        y: yPos3,
        size: 10,
        font: helveticaFont
      });
      yPos3 -= 15;
    }
    
    yPos3 -= 10;
    page3.drawText('Recommendations:', {
      x: 70,
      y: yPos3,
      size: 12,
      font: helveticaBold
    });
    
    yPos3 -= 15;
    for (const rec of section.recommendations.slice(0, 2)) {
      if (yPos3 < 100) break;
      const truncatedRec = rec.length > 80 ? rec.substring(0, 80) + '...' : rec;
      page3.drawText(`• ${truncatedRec}`, {
        x: 90,
        y: yPos3,
        size: 10,
        font: helveticaFont
      });
      yPos3 -= 15;
    }
    
    yPos3 -= 25;
  }
  
  const pdfBytes = await pdfDoc.save();
  console.log(`✅ PDF report generated: ${pdfBytes.length} bytes with real screenshot data`);
  
  return Buffer.from(pdfBytes);
}