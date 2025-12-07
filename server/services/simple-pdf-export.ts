import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { PDPAuditResults } from '@shared/schema';

function sanitizeTextForPDF(text: string): string {
  if (!text) return '';
  return text
    .replace(/✓/g, '[PASS]')
    .replace(/✗/g, '[FAIL]')
    .replace(/✔/g, '[PASS]')
    .replace(/✘/g, '[FAIL]')
    .replace(/⚠/g, '[!]')
    .replace(/⚡/g, '[!]')
    .replace(/•/g, '-')
    .replace(/◦/g, '-')
    .replace(/●/g, '-')
    .replace(/○/g, '-')
    .replace(/▪/g, '-')
    .replace(/▸/g, '->')
    .replace(/►/g, '->')
    .replace(/▹/g, '->')
    .replace(/–/g, '-')
    .replace(/—/g, '-')
    .replace(/―/g, '-')
    .replace(/‐/g, '-')
    .replace(/'/g, "'")
    .replace(/'/g, "'")
    .replace(/‚/g, ",")
    .replace(/"/g, '"')
    .replace(/"/g, '"')
    .replace(/„/g, '"')
    .replace(/«/g, '"')
    .replace(/»/g, '"')
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/↑/g, '^')
    .replace(/↓/g, 'v')
    .replace(/↔/g, '<->')
    .replace(/★/g, '*')
    .replace(/☆/g, '*')
    .replace(/✦/g, '*')
    .replace(/✧/g, '*')
    .replace(/©/g, '(c)')
    .replace(/®/g, '(R)')
    .replace(/™/g, '(TM)')
    .replace(/°/g, ' deg')
    .replace(/±/g, '+/-')
    .replace(/×/g, 'x')
    .replace(/÷/g, '/')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/≈/g, '~=')
    .replace(/€/g, 'EUR ')
    .replace(/£/g, 'GBP ')
    .replace(/¥/g, 'JPY ')
    .replace(/¢/g, 'c')
    .replace(/₹/g, 'INR ')
    .replace(/½/g, '1/2')
    .replace(/¼/g, '1/4')
    .replace(/¾/g, '3/4')
    .replace(/‰/g, ' per mille')
    .replace(/№/g, 'No.')
    .replace(/§/g, 'Section ')
    .replace(/¶/g, 'P')
    .replace(/†/g, '+')
    .replace(/‡/g, '++')
    .replace(/[^\x20-\x7E\n\r\t]/g, '');
}

export async function generateSimplePDPReport(auditResults: PDPAuditResults): Promise<Buffer> {
  console.log('Generating simple PDP audit PDF report...');
  
  try {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    // Page setup
    let page = pdfDoc.addPage([612, 792]); // US Letter size
    const { width, height } = page.getSize();
    let yPosition = height - 50;
    
    const addText = (text: string, x: number, size: number, font: any, color = rgb(0, 0, 0)) => {
      const safeText = sanitizeTextForPDF(text);
      if (safeText.trim()) {
        page.drawText(safeText, {
          x,
          y: yPosition,
          size,
          font,
          color
        });
      }
      yPosition -= size + 5;
    };
    
    const checkNewPage = () => {
      if (yPosition < 100) {
        page = pdfDoc.addPage([612, 792]);
        yPosition = height - 50;
      }
    };
    
    // Title
    addText('Product Detail Page (PDP) Audit Report', 50, 20, boldFont, rgb(0.2, 0.4, 0.8));
    yPosition -= 10;
    
    // Website and overall score
    addText(`Website: ${auditResults.websiteUrl}`, 50, 12, font);
    addText(`Overall Score: ${auditResults.overallScore}%`, 50, 12, boldFont, rgb(0.2, 0.6, 0.2));
    addText(`Audit Date: ${new Date(auditResults.createdAt).toLocaleDateString()}`, 50, 10, font, rgb(0.5, 0.5, 0.5));
    yPosition -= 15;
    
    // Business context if provided
    if (auditResults.businessContext) {
      addText('Business Context:', 50, 12, boldFont);
      const contextLines = auditResults.businessContext.match(/.{1,80}/g) || [];
      contextLines.forEach(line => {
        addText(line, 70, 10, font);
      });
      yPosition -= 10;
    }
    
    // Executive Summary
    addText('Executive Summary', 50, 14, boldFont, rgb(0.2, 0.4, 0.8));
    yPosition -= 5;
    const cleanSummary = auditResults.executiveSummary?.trim() || 'Audit completed successfully.';
    const summaryLines = cleanSummary.match(/.{1,85}/g) || [];
    summaryLines.forEach(line => {
      checkNewPage();
      addText(line.trim(), 50, 10, font);
    });
    yPosition -= 15;
    
    // Top Issues
    if (auditResults.topIssues && auditResults.topIssues.length > 0) {
      addText('Top Priority Issues', 50, 14, boldFont, rgb(0.8, 0.2, 0.2));
      yPosition -= 5;
      
      auditResults.topIssues.forEach((issue, index) => {
        checkNewPage();
        const impactColor = issue.impact === 'high' ? rgb(0.8, 0.2, 0.2) : 
                           issue.impact === 'medium' ? rgb(0.8, 0.6, 0.2) : rgb(0.5, 0.5, 0.5);
        
        const criterion = issue.criterion?.trim() || 'Unknown Criterion';
        addText(`${index + 1}. ${criterion} (${issue.impact.toUpperCase()} IMPACT)`, 50, 11, boldFont, impactColor);
        yPosition -= 3;
        
        const cleanDesc = issue.description?.trim() || 'No description available.';
        const descLines = cleanDesc.match(/.{1,75}/g) || [];
        descLines.forEach(line => {
          checkNewPage();
          addText(`   ${line.trim()}`, 70, 9, font);
        });
        yPosition -= 3;
        
        const cleanRec = issue.recommendation?.trim() || 'Review best practices.';
        addText('   Recommendation:', 70, 9, boldFont, rgb(0.2, 0.6, 0.2));
        const recLines = cleanRec.match(/.{1,75}/g) || [];
        recLines.forEach(line => {
          checkNewPage();
          addText(`   [+] ${line.trim()}`, 70, 9, font, rgb(0.2, 0.5, 0.2));
        });
        yPosition -= 8;
      });
      yPosition -= 10;
    }
    
    // Page Analysis Details
    auditResults.pages.forEach((pageAnalysis, pageIndex) => {
      checkNewPage();
      
      // Page header
      addText(`${pageAnalysis.pageType.toUpperCase()} PAGE ANALYSIS`, 50, 14, boldFont, rgb(0.2, 0.4, 0.8));
      addText(`Page: ${pageAnalysis.pageUrl}`, 50, 10, font, rgb(0.5, 0.5, 0.5));
      addText(`Score: ${pageAnalysis.pageScore}%`, 50, 12, boldFont, 
        pageAnalysis.pageScore >= 80 ? rgb(0.2, 0.6, 0.2) :
        pageAnalysis.pageScore >= 60 ? rgb(0.8, 0.6, 0.2) : rgb(0.8, 0.2, 0.2));
      yPosition -= 15;
      
      // Criteria results
      addText('PDP Criteria Results:', 50, 12, boldFont);
      yPosition -= 5;
      
      pageAnalysis.criteria.forEach((criterion) => {
        checkNewPage();
        
        // Criterion name and status
        const statusColor = criterion.status === 'pass' ? rgb(0.2, 0.6, 0.2) :
                           criterion.status === 'partial' ? rgb(0.8, 0.6, 0.2) : rgb(0.8, 0.2, 0.2);
        
        const statusText = criterion.status === 'pass' ? '[PASS]' :
                          criterion.status === 'partial' ? '[PARTIAL]' : '[FAIL]';
        
        addText(`${criterion.name} (Weight: ${criterion.weight}) - ${statusText}`, 50, 10, boldFont, statusColor);
        addText(`Score: ${criterion.score}%`, 70, 9, font);
        yPosition -= 5;
        
        // Findings - filter out empty/invalid entries
        const validFindings = criterion.findings.filter(f => f && f.trim().length > 3);
        if (validFindings.length > 0) {
          addText('Findings:', 70, 9, boldFont);
          validFindings.forEach(finding => {
            const cleanFinding = finding.trim();
            const findingLines = cleanFinding.match(/.{1,70}/g) || [];
            findingLines.forEach((line, idx) => {
              checkNewPage();
              addText(idx === 0 ? `  - ${line}` : `    ${line}`, 70, 8, font);
            });
          });
          yPosition -= 3;
        }
        
        // Recommendations - filter out empty/invalid entries
        const validRecs = criterion.recommendations.filter(r => r && r.trim().length > 3);
        if (validRecs.length > 0) {
          addText('Recommendations:', 70, 9, boldFont, rgb(0.2, 0.6, 0.2));
          validRecs.forEach(rec => {
            const cleanRec = rec.trim();
            const recLines = cleanRec.match(/.{1,70}/g) || [];
            recLines.forEach((line, idx) => {
              checkNewPage();
              addText(idx === 0 ? `  [+] ${line}` : `    ${line}`, 70, 8, font, rgb(0.2, 0.5, 0.2));
            });
          });
          yPosition -= 3;
        }
        
        yPosition -= 10;
      });
      
      // Add page break between page analyses
      if (pageIndex < auditResults.pages.length - 1) {
        page = pdfDoc.addPage([612, 792]);
        yPosition = height - 50;
      }
    });
    
    // Final summary on last page
    checkNewPage();
    yPosition -= 20;
    addText('Audit Summary', 50, 14, boldFont, rgb(0.2, 0.4, 0.8));
    addText(`Total Pages Analyzed: ${auditResults.pages.length}`, 50, 10, font);
    addText(`Weighted Score: ${auditResults.totalWeightedScore} / ${auditResults.maxPossibleScore}`, 50, 10, font);
    addText(`Overall Performance: ${auditResults.overallScore}%`, 50, 12, boldFont,
      auditResults.overallScore >= 80 ? rgb(0.2, 0.6, 0.2) :
      auditResults.overallScore >= 60 ? rgb(0.8, 0.6, 0.2) : rgb(0.8, 0.2, 0.2));
    
    // Generate PDF buffer
    const pdfBytes = await pdfDoc.save();
    const buffer = Buffer.from(pdfBytes);
    
    console.log(`PDP audit PDF generated successfully (${Math.round(buffer.length / 1024)}KB)`);
    return buffer;
    
  } catch (error) {
    console.error('Failed to generate PDP audit PDF:', error);
    throw new Error(`PDF generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}