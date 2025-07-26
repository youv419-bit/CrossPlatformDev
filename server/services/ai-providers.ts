// Multi-AI Provider System for CRO Audit
// Supports OpenAI, Anthropic Claude, and Google Gemini

import OpenAI from "openai";
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from "@google/genai";

// AI Provider Types
export type AIProvider = 'openai' | 'claude' | 'gemini';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
}

export class MultiAIService {
  private openai?: OpenAI;
  private anthropic?: Anthropic;
  private gemini?: GoogleGenAI;
  
  constructor() {
    // Initialize available providers
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
    
    if (process.env.ANTHROPIC_API_KEY) {
      this.anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    }
    
    if (process.env.GEMINI_API_KEY) {
      this.gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
  }

  // Get the best available AI provider
  public getBestProvider(): AIProvider | null {
    // Priority order: Claude (most reliable) -> Gemini -> OpenAI
    if (this.anthropic) return 'claude';
    if (this.gemini) return 'gemini';
    if (this.openai) return 'openai';
    return null;
  }

  // Generate CRO audit using the best available provider
  public async generateCROAudit(
    websiteUrl: string,
    businessContext?: string,
    screenshotAnalysis?: string
  ): Promise<any> {
    const provider = this.getBestProvider();
    
    if (!provider) {
      throw new Error('No AI provider available. Please configure OPENAI_API_KEY, ANTHROPIC_API_KEY, or GEMINI_API_KEY');
    }

    console.log(`🤖 Using ${provider.toUpperCase()} for CRO audit generation`);

    const prompt = this.buildCROPrompt(websiteUrl, businessContext, screenshotAnalysis);

    switch (provider) {
      case 'claude':
        return this.generateWithClaude(prompt);
      case 'gemini':
        return this.generateWithGemini(prompt);
      case 'openai':
        return this.generateWithOpenAI(prompt);
      default:
        throw new Error('Invalid AI provider');
    }
  }

  // Claude (Anthropic) - Most reliable and detailed
  private async generateWithClaude(prompt: string): Promise<any> {
    if (!this.anthropic) throw new Error('Claude not initialized');

    try {
      const response = await this.anthropic.messages.create({
        model: "claude-sonnet-4-20250514", // Latest Claude model
        max_tokens: 4000,
        temperature: 0.7,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      });

      const content = response.content[0];
      if (content.type === 'text') {
        return JSON.parse(content.text);
      }
      throw new Error('Invalid response format from Claude');
    } catch (error) {
      console.error('Claude error:', error);
      throw error;
    }
  }

  // Google Gemini - Fast and cost-effective
  private async generateWithGemini(prompt: string): Promise<any> {
    if (!this.gemini) throw new Error('Gemini not initialized');

    try {
      const response = await this.gemini.models.generateContent({
        model: "gemini-2.5-pro", // Latest Gemini model
        config: {
          responseMimeType: "application/json",
          temperature: 0.7,
          maxOutputTokens: 4000,
        },
        contents: prompt,
      });

      const result = response.text;
      if (!result) throw new Error('Empty response from Gemini');
      
      return JSON.parse(result);
    } catch (error) {
      console.error('Gemini error:', error);
      throw error;
    }
  }

  // OpenAI - Fallback option
  private async generateWithOpenAI(prompt: string): Promise<any> {
    if (!this.openai) throw new Error('OpenAI not initialized');

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o", // Latest OpenAI model
        messages: [
          {
            role: "system",
            content: "You are a world-class CRO expert. Analyze websites and provide detailed conversion optimization audits in JSON format."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
        max_tokens: 4000,
      });

      const result = response.choices[0].message.content;
      if (!result) throw new Error('Empty response from OpenAI');
      
      return JSON.parse(result);
    } catch (error) {
      console.error('OpenAI error:', error);
      throw error;
    }
  }

  // Build comprehensive CRO audit prompt
  private buildCROPrompt(websiteUrl: string, businessContext?: string, screenshotAnalysis?: string): string {
    return `You are a world-class CRO (Conversion Rate Optimization) expert analyzing: ${websiteUrl}

${businessContext ? `BUSINESS CONTEXT: ${businessContext}` : ''}

${screenshotAnalysis ? `VISUAL ANALYSIS DATA: ${screenshotAnalysis}` : ''}

ANALYSIS REQUIREMENTS:
• Analyze the website's conversion potential across all devices
• Identify specific barriers preventing users from converting
• Provide actionable recommendations with clear implementation steps
• Focus on real, measurable improvements that impact revenue
• Consider mobile experience, loading speed, trust signals, and user journey

EVALUATION CRITERIA:
✅ User Experience & Navigation
✅ Mobile Responsiveness & Touch Targets  
✅ Value Proposition Clarity
✅ Trust Signals & Social Proof
✅ Call-to-Action Optimization
✅ Form Design & Conversion Funnels
✅ Page Loading Speed & Performance
✅ Content Hierarchy & Readability

SCORING METHODOLOGY:
• Overall Score: 0-100 (weighted average of all factors)
• Mobile Score: 0-100 (mobile-specific optimization level)
• Priority Issues: Count of critical problems requiring immediate attention
• Estimated Impact: Realistic conversion rate improvement percentage

Return your analysis as a JSON object with this exact structure:
{
  "sections": [
    {
      "title": "Section name (e.g., 'User Experience Analysis')",
      "status": "good|needs_attention|critical",
      "findings": ["Specific finding 1", "Specific finding 2", "Specific finding 3"],
      "recommendations": ["Actionable recommendation 1", "Actionable recommendation 2", "Actionable recommendation 3"],
      "expectedImpact": "Clear description of expected improvement"
    }
  ],
  "topRecommendations": [
    {
      "title": "High-impact recommendation title",
      "description": "Detailed implementation description",
      "timeEstimate": "Realistic time estimate (e.g., '2-4 hours')",
      "impact": "high|medium|low"
    }
  ],
  "executiveSummary": "Professional 2-3 sentence summary of key findings and opportunities",
  "overallScore": 75,
  "priorityIssues": 5,
  "mobileScore": 85,
  "estimatedImpact": "+23%"
}

IMPORTANT: Provide genuine analysis based on the website URL. Be specific, actionable, and professional.`;
  }

  // Check which providers are available
  public getAvailableProviders(): AIProvider[] {
    const available: AIProvider[] = [];
    if (this.openai) available.push('openai');
    if (this.anthropic) available.push('claude');
    if (this.gemini) available.push('gemini');
    return available;
  }
}

// Export singleton instance
export const multiAI = new MultiAIService();