import fetch from 'node-fetch';
import { PDPAuditResults, PageAnalysis, PDPCriteria } from '@shared/schema';
import { pageDiscoveryService, DiscoveredPage } from './page-discovery-service';
import { multiAI } from './ai-providers';
import { PDPAuditEngine } from './pdp-audit-engine';
import { 
  PageType, 
  CriterionDefinition,
  getCriteriaForPageType, 
  getPageTypeLabel,
  calculateH1Score 
} from './page-type-criteria';

export class AIPDPAuditEngine {
  
  private technicalFallback = new PDPAuditEngine();

  /**
   * Performs AI-powered PDP audit with technical fallback
   */
  async auditWebsite(websiteUrl: string, businessContext?: string): Promise<PDPAuditResults> {
    console.log(`🤖 Starting AI-powered PDP audit for: ${websiteUrl}`);

    try {
      // 1. Discover pages
      const discoveredPages = await pageDiscoveryService.discoverPages(websiteUrl);
      console.log(`📄 Discovered ${discoveredPages.length} pages for analysis`);

      // 2. Analyze each page with AI
      const pageAnalyses: PageAnalysis[] = [];
      
      for (const page of discoveredPages) {
        try {
          const analysis = await this.analyzePageWithAI(page, businessContext);
          pageAnalyses.push(analysis);
        } catch (aiError) {
          console.log(`⚠️ AI analysis failed for ${page.url}, using technical fallback`);
          // Use technical fallback - run actual technical analysis
          const fallbackAnalysis = await this.createTechnicalFallbackAnalysis(page);
          pageAnalyses.push(fallbackAnalysis);
        }
      }

      // 3. Calculate overall scores
      const { overallScore, totalWeightedScore, maxPossibleScore } = this.calculateOverallScore(pageAnalyses);

      // 4. Generate executive summary and top issues
      const executiveSummary = this.generateExecutiveSummary(pageAnalyses, overallScore);
      const topIssues = this.extractTopIssues(pageAnalyses);

      const results: PDPAuditResults = {
        websiteUrl,
        businessContext,
        pages: pageAnalyses,
        overallScore,
        totalWeightedScore,
        maxPossibleScore,
        executiveSummary,
        topIssues,
        createdAt: new Date().toISOString()
      };

      console.log(`✅ AI-powered PDP audit completed with ${overallScore}% score`);
      return results;

    } catch (error) {
      console.log(`❌ AI audit failed completely, falling back to technical analysis`);
      // Complete fallback to technical engine
      return await this.technicalFallback.generatePDPAudit(websiteUrl, businessContext);
    }
  }

  /**
   * Analyze a single page using AI with page-type-specific prompt
   */
  private async analyzePageWithAI(page: DiscoveredPage, businessContext?: string): Promise<PageAnalysis> {
    const pageTypeLabel = getPageTypeLabel(page.type);
    console.log(`🔍 AI analyzing ${pageTypeLabel}: ${page.url}`);

    // Fetch page HTML for AI analysis
    const htmlContent = await this.fetchPageHTML(page.url);
    
    // Get criteria specific to this page type
    const pageCriteria = getCriteriaForPageType(page.type);
    
    // Build page-type-specific analysis prompt
    const prompt = this.buildPageTypeSpecificPrompt(page.url, htmlContent, page.type, pageCriteria, businessContext);
    
    // Use the custom prompt method for analysis with Claude
    const aiResponse = await multiAI.generateWithCustomPrompt(prompt);
    
    // Convert AI response to our criteria format using page-specific criteria
    const criteria = this.convertAIResponseToCriteria(aiResponse, pageCriteria);
    
    // Calculate page score
    const pageScore = this.calculatePageScore(criteria);

    return {
      pageType: pageTypeLabel,
      pageUrl: page.url,
      pageTitle: page.title,
      criteria,
      pageScore
    };
  }

  /**
   * Fetch HTML content for AI analysis with SSRF protection
   */
  private async fetchPageHTML(url: string): Promise<string> {
    try {
      // Basic URL validation
      const parsedUrl = new URL(url);
      
      // Only allow HTTP/HTTPS schemes
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Only HTTP and HTTPS URLs are allowed');
      }
      
      // Block common internal/private IP ranges (basic protection)
      const hostname = parsedUrl.hostname;
      if (
        hostname === 'localhost' ||
        hostname.startsWith('127.') ||
        hostname.startsWith('10.') ||
        hostname.startsWith('192.168.') ||
        hostname.match(/^172\.(1[6-9]|2[0-9]|3[01])\./) ||
        hostname.startsWith('169.254.') || // Link-local
        hostname.startsWith('::1') || // IPv6 localhost
        hostname.includes('metadata') // Common cloud metadata services
      ) {
        throw new Error('Access to private/internal addresses is not allowed');
      }

      // Create abort controller for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        signal: controller.signal,
        redirect: 'manual' // Don't follow redirects automatically
      });

      clearTimeout(timeoutId);

      // Check for redirects and validate redirect URLs
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (location) {
          // For simplicity, just reject redirects to avoid redirect chains
          throw new Error('Redirects are not allowed for security reasons');
        }
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const html = await response.text();
      
      // Limit response size (1MB max)
      if (html.length > 1024 * 1024) {
        throw new Error('Response too large (max 1MB allowed)');
      }
      
      // Truncate HTML to manageable size for AI (keep first 50KB)
      const truncatedHtml = html.length > 50000 ? html.substring(0, 50000) + '...[truncated]' : html;
      
      return truncatedHtml;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request timeout - page took too long to load');
      }
      console.error(`Error fetching ${url}:`, error);
      throw error;
    }
  }

  /**
   * Build page-type-specific prompt for analysis
   */
  private buildPageTypeSpecificPrompt(url: string, htmlContent: string, pageType: PageType, criteria: CriterionDefinition[], businessContext?: string): string {
    const pageTypeLabel = getPageTypeLabel(pageType);
    const criteriaIds = criteria.map(c => c.id).join(', ');
    
    return `You are an elite CRO (Conversion Rate Optimization) and e-commerce expert with 15+ years of experience. Your analysis must be precise, evidence-based, and actionable.

PAGE BEING ANALYZED: ${url}
PAGE TYPE: ${pageTypeLabel}
${businessContext ? `\nBUSINESS CONTEXT:\n${businessContext}` : ''}

HTML CONTENT:
${htmlContent}

YOUR TASK: Perform a thorough, accurate analysis of this ${pageTypeLabel.toLowerCase()} against the ${criteria.length} criteria specific to this page type.

IMPORTANT: Only evaluate criteria that are relevant to this ${pageTypeLabel.toLowerCase()}. The criteria below have been specifically selected for this page type.

EVALUATION METHODOLOGY:
- Carefully examine the HTML for evidence of each criterion
- Cite specific elements, classes, text content, or structural patterns you find
- If a criterion cannot be fully evaluated from HTML alone (e.g., page speed), note this and provide your best assessment
- Do NOT give "partial" scores for criteria that don't apply - only evaluate what's actually relevant

THE ${criteria.length} CRITERIA FOR ${pageTypeLabel}:
${criteria.map((c, i) => `${i + 1}. ${c.name} (Weight: ${c.weight}): ${c.description}`).join('\n')}

SCORING GUIDELINES:
- "pass" with score 80-100: Criterion fully implemented and well-optimized
- "partial" with score 40-79: Criterion exists but has room for improvement  
- "fail" with score 0-39: Criterion missing or poorly implemented

RETURN A VALID JSON OBJECT with this EXACT structure (no markdown, no extra text):
{
  "criteriaAnalysis": [
    {
      "id": "${criteria[0]?.id || 'example-id'}",
      "name": "${criteria[0]?.name || 'Example Name'}",
      "status": "pass",
      "score": 85,
      "findings": ["Specific evidence found in HTML", "Details about implementation"],
      "recommendations": ["Specific actionable improvement"]
    }
  ]
}

USE THESE EXACT CRITERION IDs IN ORDER:
${criteriaIds}

CRITICAL ACCURACY REQUIREMENTS:
1. Include ALL ${criteria.length} criteria in your response - do not skip any
2. Base findings on ACTUAL HTML evidence - cite specific elements when possible
3. Findings should be factual observations, not assumptions
4. Recommendations must be specific and implementable
5. Output ONLY the JSON - no introduction, no explanation, no markdown code blocks`;
  }

  /**
   * Convert AI response to criteria format using page-specific criteria
   */
  private convertAIResponseToCriteria(aiResponse: any, pageCriteria: CriterionDefinition[]): PDPCriteria[] {
    const criteria: PDPCriteria[] = [];

    // Helper function to clean and validate text array
    const cleanTextArray = (arr: any[]): string[] => {
      return arr
        .filter(item => item && typeof item === 'string' && item.trim().length > 5)
        .map(item => item.trim())
        .filter(item => !item.match(/^[•\-\*\s]+$/)); // Remove items that are just bullets/dashes
    };

    for (const criterion of pageCriteria) {
      // Find matching criterion in AI response
      const aiCriterion = aiResponse.criteriaAnalysis?.find((c: any) => c.id === criterion.id);
      
      if (aiCriterion) {
        // Clean and validate findings
        const rawFindings = Array.isArray(aiCriterion.findings) ? aiCriterion.findings : [];
        const cleanedFindings = cleanTextArray(rawFindings);
        const findings = cleanedFindings.length > 0 
          ? cleanedFindings 
          : [`${criterion.name}: Analysis complete - check score for details.`];
        
        // Clean and validate recommendations
        const rawRecs = Array.isArray(aiCriterion.recommendations) ? aiCriterion.recommendations : [];
        const cleanedRecs = cleanTextArray(rawRecs);
        const recommendations = cleanedRecs.length > 0 
          ? cleanedRecs 
          : [`Optimize ${criterion.name.toLowerCase()} according to best practices.`];

        criteria.push({
          id: criterion.id,
          name: criterion.name,
          description: criterion.description,
          weight: criterion.weight,
          status: aiCriterion.status || 'fail',
          score: Math.max(0, Math.min(100, aiCriterion.score || 0)),
          findings,
          recommendations,
          detectMethod: `AI analysis of ${criterion.name.toLowerCase()}`
        });
      } else {
        // Fallback for missing criteria
        criteria.push({
          id: criterion.id,
          name: criterion.name,
          description: criterion.description,
          weight: criterion.weight,
          status: 'fail',
          score: 0,
          findings: [`${criterion.name} was not analyzed in this audit.`],
          recommendations: [`Implement ${criterion.name.toLowerCase()} according to best practices.`],
          detectMethod: `AI analysis of ${criterion.name.toLowerCase()}`
        });
      }
    }

    return criteria;
  }

  /**
   * Calculate page score based on weighted criteria
   */
  private calculatePageScore(criteria: PDPCriteria[]): number {
    const totalWeightedScore = criteria.reduce((sum, criterion) => {
      return sum + (criterion.score * criterion.weight);
    }, 0);

    const maxPossibleScore = criteria.reduce((sum, criterion) => {
      return sum + (100 * criterion.weight);
    }, 0);

    return maxPossibleScore > 0 ? Math.round((totalWeightedScore / maxPossibleScore) * 100) : 0;
  }

  /**
   * Calculate overall score across all pages
   */
  private calculateOverallScore(pageAnalyses: PageAnalysis[]) {
    const totalWeightedScore = pageAnalyses.reduce((sum, page) => {
      return sum + page.criteria.reduce((pageSum, criterion) => {
        return pageSum + (criterion.score * criterion.weight);
      }, 0);
    }, 0);

    const maxPossibleScore = pageAnalyses.reduce((sum, page) => {
      return sum + page.criteria.reduce((pageSum, criterion) => {
        return pageSum + (100 * criterion.weight);
      }, 0);
    }, 0);

    const overallScore = maxPossibleScore > 0 ? Math.round((totalWeightedScore / maxPossibleScore) * 100) : 0;

    return { overallScore, totalWeightedScore, maxPossibleScore };
  }

  /**
   * Generate executive summary
   */
  private generateExecutiveSummary(pageAnalyses: PageAnalysis[], overallScore: number): string {
    const pageCount = pageAnalyses.length;
    const failingCriteria = pageAnalyses.flatMap(page => 
      page.criteria.filter(c => c.status === 'fail')
    );

    const topFailures = failingCriteria
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .map(c => c.name.toLowerCase())
      .join(', ');

    return `PDP audit completed for ${pageCount} page${pageCount > 1 ? 's' : ''} with an overall score of ${overallScore}%. ${
      topFailures ? `Key areas for improvement include ${topFailures}.` : ''
    } Focus on high-impact criteria to improve conversion rates.`;
  }

  /**
   * Create technical analysis when AI fails for a specific page
   */
  private async createTechnicalFallbackAnalysis(page: DiscoveredPage): Promise<PageAnalysis> {
    try {
      // Use the technical fallback engine to analyze this specific page
      const technicalResults = await this.technicalFallback.generatePDPAudit(page.url);
      
      // Find the analysis for this specific page
      const pageAnalysis = technicalResults.pages.find((analysis: any) => 
        analysis.pageUrl === page.url
      );
      
      if (pageAnalysis) {
        return pageAnalysis;
      } else {
        // If technical analysis didn't find this page, return basic fallback
        return this.createFallbackAnalysis(page);
      }
    } catch (error) {
      console.error(`Technical fallback also failed for ${page.url}:`, error);
      return this.createFallbackAnalysis(page);
    }
  }

  /**
   * Create a fallback analysis when AI fails
   */
  private createFallbackAnalysis(page: DiscoveredPage): PageAnalysis {
    const pageCriteria = getCriteriaForPageType(page.type);
    const pageTypeLabel = getPageTypeLabel(page.type);
    
    const criteria: PDPCriteria[] = pageCriteria.map(criterion => ({
      id: criterion.id,
      name: criterion.name,
      description: criterion.description,
      weight: criterion.weight,
      status: 'fail' as const,
      score: 0,
      findings: ['AI analysis unavailable - manual review needed'],
      recommendations: [`Implement ${criterion.name.toLowerCase()} according to best practices`],
      detectMethod: 'Fallback analysis - AI unavailable'
    }));

    return {
      pageType: pageTypeLabel,
      pageUrl: page.url,
      pageTitle: page.title,
      criteria,
      pageScore: 0
    };
  }

  /**
   * Extract top priority issues
   */
  private extractTopIssues(pageAnalyses: PageAnalysis[]) {
    const allIssues = pageAnalyses.flatMap(page => 
      page.criteria
        .filter(c => c.status === 'fail' || (c.status === 'partial' && c.score < 60))
        .map(c => ({
          criterion: c.name,
          impact: c.weight >= 6 ? 'high' as const : c.weight >= 4 ? 'medium' as const : 'low' as const,
          description: c.findings[0] || `${c.name} needs improvement`,
          recommendation: c.recommendations[0] || `Implement ${c.name.toLowerCase()} best practices`
        }))
    );

    // Return top 5 issues sorted by impact (weight)
    return allIssues
      .sort((a, b) => {
        const impactOrder = { high: 3, medium: 2, low: 1 };
        return impactOrder[b.impact] - impactOrder[a.impact];
      })
      .slice(0, 5);
  }
}

// Export singleton instance
export const aiPDPAuditEngine = new AIPDPAuditEngine();