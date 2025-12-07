import { multiAI } from './ai-providers';
import { PDPAuditResults } from '@shared/schema';

const CRO_FIX_REPORT_PROMPT = `You are a Senior CRO, UX, SEO, and Performance Consultant.

Your task:
Convert the audit data I provide into a **CRO FIX REPORT** with clear, prioritized, actionable fixes.  
DO NOT perform a new audit.  
DO NOT guess missing data.  
Use ONLY the information in the audit input I give you.

-----------------------------------
OUTPUT FORMAT (Follow EXACTLY):

## 1. EXECUTIVE SUMMARY
- 1 short paragraph describing the overall problems.
- Top 5 issues hurting conversion the most.

-----------------------------------
## 2. PRIORITIZED FIX LIST
For each issue, create this structure:

ID: CRO-01 (increment numbers)
Area: CRO | SEO | UX | Performance | Accessibility | Tracking
Page/Section: e.g. Homepage hero, Product page, Checkout, Global
Severity: High | Medium | Low

Problem:
(2-3 lines describing what is wrong based ONLY on my audit input.)

Why it matters:
(Explain the impact on conversions, SEO, trust, or performance.)

Fix Steps:
1) Step-by-step instructions.
2) Include exact examples whenever possible.
3) If relevant, include copy, layout, or code examples.

Example block (if needed):
- CTA copy examples  
- Better H1  
- Layout improvements  
- JSON-LD schema example  
- CSS/HTML snippet  
- Performance optimization commands

-----------------------------------
## 3. QUICK WINS (Do These First)
List 3-7 highest-impact, easiest-to-implement fixes:
- Issue ID
- 1 sentence why it's important
- 2-3 bullet steps to implement

-----------------------------------
## 4. DEV TASKS vs CONTENT TASKS

### A) Developer Tasks (Checklist)
[ ] Issue ID - Short title  
[ ] Issue ID - Short title  
(Only fixes requiring code/theme changes.)

### B) Content/Marketing Tasks (Checklist)
[ ] Issue ID - Short title  
[ ] Issue ID - Short title  
(Only fixes involving text, images, offers, structure.)

-----------------------------------
## 5. READY-TO-USE SNIPPETS (AUTO-GENERATE IF INPUT ALLOWS)
Provide practical copy/paste snippets such as:
- Improved CTA variations  
- Improved product description (benefit-first format)  
- Improved H1/H2 structure  
- Meta title + meta description examples  
- JSON-LD Product schema template  
- CSS for sticky add-to-cart bar (mobile)  
- Responsive <img> example  
- Image compression commands  

If the audit did not mention something, mark it as:  
"Optional best-practice recommendation."

-----------------------------------
IMPORTANT RULES:
- Do NOT invent numbers (LCP, CLS, etc.) if not provided
- Do NOT add issues that weren't in the audit
- Focus on actionable, specific fixes
- Prioritize by conversion impact
- Keep language clear and professional`;

export interface CROFixReport {
  websiteUrl: string;
  generatedAt: string;
  executiveSummary: string;
  prioritizedFixes: Array<{
    id: string;
    area: string;
    pageSection: string;
    severity: 'High' | 'Medium' | 'Low';
    problem: string;
    whyItMatters: string;
    fixSteps: string[];
    examples?: string;
  }>;
  quickWins: Array<{
    issueId: string;
    importance: string;
    steps: string[];
  }>;
  devTasks: string[];
  contentTasks: string[];
  readyToUseSnippets: string;
  rawMarkdown: string;
}

function formatAuditDataForPrompt(auditResults: PDPAuditResults): string {
  let auditText = `## AUDIT DATA FOR: ${auditResults.websiteUrl || 'Unknown Website'}\n\n`;
  auditText += `Overall Score: ${auditResults.overallScore}%\n\n`;
  
  if (auditResults.executiveSummary) {
    auditText += `### Executive Summary:\n${auditResults.executiveSummary}\n\n`;
  }
  
  if (auditResults.topIssues && auditResults.topIssues.length > 0) {
    auditText += `### Top Issues:\n`;
    auditResults.topIssues.forEach((issue, i) => {
      if (typeof issue === 'string') {
        auditText += `${i + 1}. ${issue}\n`;
      } else if (typeof issue === 'object' && issue !== null) {
        const issueObj = issue as { criterion?: string; impact?: string; description?: string; recommendation?: string };
        auditText += `${i + 1}. [${issueObj.impact?.toUpperCase() || 'MEDIUM'}] ${issueObj.criterion || 'Issue'}\n`;
        if (issueObj.description) {
          auditText += `   Description: ${issueObj.description}\n`;
        }
        if (issueObj.recommendation) {
          auditText += `   Recommendation: ${issueObj.recommendation}\n`;
        }
      }
    });
    auditText += '\n';
  }
  
  if (auditResults.pages && auditResults.pages.length > 0) {
    auditResults.pages.forEach(page => {
      auditText += `### Page: ${page.pageUrl} (${page.pageType})\n`;
      auditText += `Page Score: ${page.pageScore}%\n\n`;
      
      if (page.criteria && page.criteria.length > 0) {
        auditText += `#### Criteria Analysis:\n`;
        page.criteria.forEach(criterion => {
          const statusIcon = criterion.status === 'pass' ? '[PASS]' : 
                            criterion.status === 'partial' ? '[PARTIAL]' : '[FAIL]';
          auditText += `\n**${criterion.name}** ${statusIcon} (Score: ${criterion.score}/100)\n`;
          
          if (criterion.findings && criterion.findings.length > 0) {
            auditText += `Findings:\n`;
            criterion.findings.forEach(finding => {
              auditText += `- ${finding}\n`;
            });
          }
          
          if (criterion.recommendations && criterion.recommendations.length > 0) {
            auditText += `Recommendations:\n`;
            criterion.recommendations.forEach(rec => {
              auditText += `- ${rec}\n`;
            });
          }
        });
      }
      auditText += '\n---\n\n';
    });
  }
  
  return auditText;
}

function parseMarkdownToReport(markdown: string, auditResults: PDPAuditResults): CROFixReport {
  const report: CROFixReport = {
    websiteUrl: auditResults.websiteUrl || '',
    generatedAt: new Date().toISOString(),
    executiveSummary: '',
    prioritizedFixes: [],
    quickWins: [],
    devTasks: [],
    contentTasks: [],
    readyToUseSnippets: '',
    rawMarkdown: markdown
  };
  
  const execSummaryMatch = markdown.match(/## 1\. EXECUTIVE SUMMARY\s*([\s\S]*?)(?=##|\n---)/i);
  if (execSummaryMatch) {
    report.executiveSummary = execSummaryMatch[1].trim();
  }
  
  const fixListMatch = markdown.match(/## 2\. PRIORITIZED FIX LIST\s*([\s\S]*?)(?=## 3\.)/i);
  if (fixListMatch) {
    const fixesText = fixListMatch[1];
    const fixBlocks = fixesText.split(/(?=ID:\s*CRO-\d+)/i);
    
    fixBlocks.forEach(block => {
      if (!block.trim()) return;
      
      const idMatch = block.match(/ID:\s*(CRO-\d+)/i);
      const areaMatch = block.match(/Area:\s*([^\n]+)/i);
      const pageMatch = block.match(/Page\/Section:\s*([^\n]+)/i);
      const severityMatch = block.match(/Severity:\s*(High|Medium|Low)/i);
      const problemMatch = block.match(/Problem:\s*([\s\S]*?)(?=Why it matters:|Fix Steps:|$)/i);
      const whyMatch = block.match(/Why it matters:\s*([\s\S]*?)(?=Fix Steps:|Example|$)/i);
      const stepsMatch = block.match(/Fix Steps:\s*([\s\S]*?)(?=Example|ID:|$)/i);
      
      if (idMatch) {
        report.prioritizedFixes.push({
          id: idMatch[1],
          area: areaMatch ? areaMatch[1].trim() : 'CRO',
          pageSection: pageMatch ? pageMatch[1].trim() : 'Global',
          severity: (severityMatch ? severityMatch[1] : 'Medium') as 'High' | 'Medium' | 'Low',
          problem: problemMatch ? problemMatch[1].trim() : '',
          whyItMatters: whyMatch ? whyMatch[1].trim() : '',
          fixSteps: stepsMatch ? stepsMatch[1].split(/\d+\)/).filter(s => s.trim()).map(s => s.trim()) : []
        });
      }
    });
  }
  
  const quickWinsMatch = markdown.match(/## 3\. QUICK WINS[\s\S]*?([\s\S]*?)(?=## 4\.)/i);
  if (quickWinsMatch) {
    const winsText = quickWinsMatch[1];
    const winLines = winsText.split(/[-•]\s+/).filter(l => l.trim());
    
    winLines.forEach(line => {
      const idMatch = line.match(/(CRO-\d+)/i);
      if (idMatch) {
        report.quickWins.push({
          issueId: idMatch[1],
          importance: line.replace(idMatch[0], '').trim().split('\n')[0],
          steps: line.split('\n').slice(1).filter(s => s.trim()).map(s => s.trim())
        });
      }
    });
  }
  
  const devTasksMatch = markdown.match(/### A\) Developer Tasks[\s\S]*?([\s\S]*?)(?=### B\)|## 5\.)/i);
  if (devTasksMatch) {
    report.devTasks = devTasksMatch[1].match(/\[\s*\]\s*[^\n]+/g) || [];
  }
  
  const contentTasksMatch = markdown.match(/### B\) Content\/Marketing Tasks[\s\S]*?([\s\S]*?)(?=## 5\.|$)/i);
  if (contentTasksMatch) {
    report.contentTasks = contentTasksMatch[1].match(/\[\s*\]\s*[^\n]+/g) || [];
  }
  
  const snippetsMatch = markdown.match(/## 5\. READY-TO-USE SNIPPETS[\s\S]*([\s\S]*?)$/i);
  if (snippetsMatch) {
    report.readyToUseSnippets = snippetsMatch[1].trim();
  }
  
  return report;
}

export async function generateCROFixReport(auditResults: PDPAuditResults): Promise<CROFixReport> {
  console.log('Generating CRO Fix Report...');
  
  const auditDataText = formatAuditDataForPrompt(auditResults);
  const fullPrompt = `${CRO_FIX_REPORT_PROMPT}\n\n-----------------------------------\nAUDIT INPUT:\n${auditDataText}`;
  
  try {
    const markdown = await multiAI.generateWithCustomPrompt(fullPrompt);
    console.log('CRO Fix Report generated successfully');
    return parseMarkdownToReport(markdown, auditResults);
  } catch (error) {
    console.error('Error generating CRO Fix Report with AI:', error);
    return generateFallbackReport(auditResults);
  }
}

function generateFallbackReport(auditResults: PDPAuditResults): CROFixReport {
  const fixes: CROFixReport['prioritizedFixes'] = [];
  let fixCounter = 1;
  
  if (auditResults.pages) {
    auditResults.pages.forEach(page => {
      if (page.criteria) {
        page.criteria
          .filter(c => c.status === 'fail' || c.status === 'partial')
          .sort((a, b) => a.score - b.score)
          .slice(0, 10)
          .forEach(criterion => {
            fixes.push({
              id: `CRO-${String(fixCounter++).padStart(2, '0')}`,
              area: getCriterionArea(criterion.name),
              pageSection: page.pageType || 'Global',
              severity: criterion.score < 30 ? 'High' : criterion.score < 60 ? 'Medium' : 'Low',
              problem: criterion.findings?.join(' ') || `Issues found with ${criterion.name}`,
              whyItMatters: `This affects your conversion rate and user experience. Score: ${criterion.score}/100`,
              fixSteps: criterion.recommendations || ['Review and improve this area based on best practices']
            });
          });
      }
    });
  }
  
  const quickWins = fixes
    .filter(f => f.severity === 'High')
    .slice(0, 5)
    .map(f => ({
      issueId: f.id,
      importance: f.problem.slice(0, 100),
      steps: f.fixSteps.slice(0, 3)
    }));
  
  const devTasks = fixes
    .filter(f => ['Performance', 'Accessibility', 'SEO'].includes(f.area))
    .map(f => `[ ] ${f.id} - ${f.pageSection}: ${f.problem.slice(0, 50)}`);
  
  const contentTasks = fixes
    .filter(f => ['CRO', 'UX'].includes(f.area))
    .map(f => `[ ] ${f.id} - ${f.pageSection}: ${f.problem.slice(0, 50)}`);
  
  return {
    websiteUrl: auditResults.websiteUrl || '',
    generatedAt: new Date().toISOString(),
    executiveSummary: auditResults.executiveSummary || `This audit identified ${fixes.length} issues that need attention. Overall score: ${auditResults.overallScore}%.`,
    prioritizedFixes: fixes,
    quickWins,
    devTasks,
    contentTasks,
    readyToUseSnippets: 'Review the prioritized fixes above for specific improvement recommendations.',
    rawMarkdown: ''
  };
}

function getCriterionArea(criterionName: string): string {
  const lowerName = criterionName.toLowerCase();
  if (lowerName.includes('seo') || lowerName.includes('meta') || lowerName.includes('schema')) return 'SEO';
  if (lowerName.includes('performance') || lowerName.includes('load') || lowerName.includes('speed')) return 'Performance';
  if (lowerName.includes('mobile') || lowerName.includes('responsive')) return 'UX';
  if (lowerName.includes('accessibility') || lowerName.includes('aria')) return 'Accessibility';
  if (lowerName.includes('tracking') || lowerName.includes('analytics')) return 'Tracking';
  return 'CRO';
}
