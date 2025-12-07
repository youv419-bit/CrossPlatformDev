import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { CROFixReport } from './cro-fix-report-generator';

function sanitizeText(text: string): string {
  if (!text) return '';
  return text
    .replace(/✓/g, '[PASS]')
    .replace(/✗/g, '[FAIL]')
    .replace(/✔/g, '[PASS]')
    .replace(/✘/g, '[FAIL]')
    .replace(/⚠/g, '[!]')
    .replace(/•/g, '-')
    .replace(/–/g, '-')
    .replace(/—/g, '-')
    .replace(/'/g, "'")
    .replace(/'/g, "'")
    .replace(/"/g, '"')
    .replace(/"/g, '"')
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/★/g, '*')
    .replace(/☆/g, '*')
    .replace(/©/g, '(c)')
    .replace(/®/g, '(R)')
    .replace(/™/g, '(TM)')
    .replace(/€/g, 'EUR ')
    .replace(/£/g, 'GBP ')
    .replace(/[^\x20-\x7E\n\r\t]/g, '');
}

export async function generateCROFixReportPDF(report: CROFixReport): Promise<Buffer> {
  console.log('Generating CRO Fix Report PDF...');
  
  const pdfDoc = await PDFDocument.create();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  
  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 50;
  const lineHeight = 14;
  const maxWidth = pageWidth - 2 * margin;
  
  let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
  let yPosition = pageHeight - margin;
  
  function addNewPage() {
    currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
    yPosition = pageHeight - margin;
  }
  
  function checkSpace(needed: number) {
    if (yPosition - needed < margin) {
      addNewPage();
    }
  }
  
  function drawText(text: string, options: { 
    fontSize?: number; 
    font?: any; 
    color?: any;
    indent?: number;
  } = {}) {
    const fontSize = options.fontSize || 10;
    const font = options.font || helvetica;
    const color = options.color || rgb(0, 0, 0);
    const indent = options.indent || 0;
    
    const safeText = sanitizeText(text);
    const words = safeText.split(' ');
    let line = '';
    const effectiveMaxWidth = maxWidth - indent;
    
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      const width = font.widthOfTextAtSize(testLine, fontSize);
      
      if (width > effectiveMaxWidth && line) {
        checkSpace(lineHeight);
        currentPage.drawText(line, {
          x: margin + indent,
          y: yPosition,
          size: fontSize,
          font,
          color,
        });
        yPosition -= lineHeight;
        line = word;
      } else {
        line = testLine;
      }
    }
    
    if (line) {
      checkSpace(lineHeight);
      currentPage.drawText(line, {
        x: margin + indent,
        y: yPosition,
        size: fontSize,
        font,
        color,
      });
      yPosition -= lineHeight;
    }
  }
  
  function drawSection(title: string) {
    checkSpace(40);
    yPosition -= 10;
    
    currentPage.drawRectangle({
      x: margin,
      y: yPosition - 5,
      width: maxWidth,
      height: 20,
      color: rgb(0.1, 0.3, 0.5),
    });
    
    currentPage.drawText(sanitizeText(title), {
      x: margin + 10,
      y: yPosition,
      size: 12,
      font: helveticaBold,
      color: rgb(1, 1, 1),
    });
    
    yPosition -= 25;
  }
  
  currentPage.drawText('CRO FIX REPORT', {
    x: margin,
    y: yPosition,
    size: 24,
    font: helveticaBold,
    color: rgb(0.1, 0.3, 0.5),
  });
  yPosition -= 30;
  
  drawText(`Website: ${report.websiteUrl}`, { fontSize: 12 });
  drawText(`Generated: ${new Date(report.generatedAt).toLocaleDateString()}`, { fontSize: 10, color: rgb(0.5, 0.5, 0.5) });
  yPosition -= 10;
  
  drawSection('1. EXECUTIVE SUMMARY');
  if (report.executiveSummary) {
    const lines = report.executiveSummary.split('\n');
    for (const line of lines) {
      if (line.trim()) {
        drawText(line.trim());
      }
    }
  }
  yPosition -= 10;
  
  drawSection('2. PRIORITIZED FIX LIST');
  for (const fix of report.prioritizedFixes) {
    checkSpace(100);
    
    const severityColor = fix.severity === 'High' ? rgb(0.8, 0.2, 0.2) :
                         fix.severity === 'Medium' ? rgb(0.9, 0.6, 0.1) :
                         rgb(0.2, 0.7, 0.2);
    
    currentPage.drawRectangle({
      x: margin,
      y: yPosition - 2,
      width: 60,
      height: 14,
      color: severityColor,
    });
    
    currentPage.drawText(fix.id, {
      x: margin + 5,
      y: yPosition,
      size: 10,
      font: helveticaBold,
      color: rgb(1, 1, 1),
    });
    
    drawText(`  ${fix.area} | ${fix.pageSection} | ${fix.severity}`, { 
      fontSize: 10, 
      font: helveticaBold,
      indent: 65
    });
    
    yPosition -= 5;
    drawText('Problem:', { fontSize: 9, font: helveticaBold });
    drawText(fix.problem, { fontSize: 9, indent: 10 });
    
    yPosition -= 3;
    drawText('Why it matters:', { fontSize: 9, font: helveticaBold });
    drawText(fix.whyItMatters, { fontSize: 9, indent: 10 });
    
    if (fix.fixSteps.length > 0) {
      yPosition -= 3;
      drawText('Fix Steps:', { fontSize: 9, font: helveticaBold });
      fix.fixSteps.forEach((step, i) => {
        drawText(`${i + 1}. ${step}`, { fontSize: 9, indent: 10 });
      });
    }
    
    yPosition -= 10;
  }
  
  drawSection('3. QUICK WINS');
  for (const win of report.quickWins) {
    checkSpace(50);
    drawText(`${win.issueId}: ${win.importance}`, { fontSize: 10, font: helveticaBold });
    win.steps.forEach(step => {
      drawText(`  - ${step}`, { fontSize: 9, indent: 10 });
    });
    yPosition -= 5;
  }
  
  drawSection('4. TASK CHECKLISTS');
  
  if (report.devTasks.length > 0) {
    drawText('Developer Tasks:', { fontSize: 10, font: helveticaBold });
    report.devTasks.forEach(task => {
      drawText(task, { fontSize: 9, indent: 10 });
    });
    yPosition -= 5;
  }
  
  if (report.contentTasks.length > 0) {
    drawText('Content/Marketing Tasks:', { fontSize: 10, font: helveticaBold });
    report.contentTasks.forEach(task => {
      drawText(task, { fontSize: 9, indent: 10 });
    });
  }
  
  if (report.readyToUseSnippets) {
    drawSection('5. READY-TO-USE SNIPPETS');
    const snippetLines = report.readyToUseSnippets.split('\n');
    for (const line of snippetLines.slice(0, 50)) {
      if (line.trim()) {
        drawText(line, { fontSize: 8 });
      }
    }
  }
  
  const pdfBytes = await pdfDoc.save();
  console.log(`CRO Fix Report PDF generated successfully (${Math.round(pdfBytes.length / 1024)}KB)`);
  
  return Buffer.from(pdfBytes);
}
