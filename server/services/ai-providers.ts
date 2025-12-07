// Multi-AI Provider System for CRO Audit
// Supports OpenAI, Anthropic Claude, and Google Gemini
// Claude is prioritized for highest accuracy analysis
// Using Anthropic blueprint - claude-sonnet-4-20250514 is the latest model

import OpenAI from "openai";
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from "@google/genai";

// AI Provider Types
export type AIProvider = 'openai' | 'claude' | 'gemini';

// <important_do_not_delete>
const DEFAULT_CLAUDE_MODEL = "claude-sonnet-4-20250514";
// </important_do_not_delete>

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
    // Initialize available providers - Claude is prioritized
    if (process.env.ANTHROPIC_API_KEY) {
      this.anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      console.log('✅ Claude AI initialized - primary provider for high-accuracy audits');
    }
    
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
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
    const prompt = this.buildCROPrompt(websiteUrl, businessContext, screenshotAnalysis);
    return this.generateWithCustomPrompt(prompt);
  }

  // Generate analysis using a custom prompt - for specialized analysis like PDP audits
  public async generateWithCustomPrompt(prompt: string): Promise<any> {
    const provider = this.getBestProvider();
    
    if (!provider) {
      throw new Error('No AI provider available. Please configure OPENAI_API_KEY, ANTHROPIC_API_KEY, or GEMINI_API_KEY');
    }

    console.log(`🤖 Using ${provider.toUpperCase()} for CRO audit generation`);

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

  // Claude (Anthropic) - Most reliable and detailed for CRO audits
  // Using claude-sonnet-4-20250514 - the latest Claude model
  private async generateWithClaude(prompt: string): Promise<any> {
    if (!this.anthropic) throw new Error('Claude not initialized');

    console.log('📤 Sending request to Claude API...');
    console.log(`   Model: ${DEFAULT_CLAUDE_MODEL}`);
    console.log(`   Prompt length: ${prompt.length} characters`);

    try {
      const response = await this.anthropic.messages.create({
        model: DEFAULT_CLAUDE_MODEL,
        max_tokens: 8192,
        temperature: 0.3, // Lower temperature for more consistent, accurate analysis
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      });

      console.log('📥 Received response from Claude API');
      console.log(`   Stop reason: ${response.stop_reason}`);
      console.log(`   Usage: ${response.usage?.input_tokens} input, ${response.usage?.output_tokens} output tokens`);

      const content = response.content[0];
      if (content.type === 'text') {
        // Extract JSON from response - Claude may include markdown
        let jsonText = content.text;
        
        // Try to extract JSON from markdown code blocks if present
        const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          jsonText = jsonMatch[1];
        }
        
        // Clean up the JSON text
        jsonText = jsonText.trim();
        
        const parsed = JSON.parse(jsonText);
        console.log('✅ Successfully parsed Claude response as JSON');
        return parsed;
      }
      throw new Error('Invalid response format from Claude');
    } catch (error: any) {
      // Enhanced error handling with specific error types
      if (error?.status === 429) {
        console.error('❌ Claude API rate limit exceeded (429)');
        throw new Error('Rate limit exceeded - please try again later');
      } else if (error?.status === 400) {
        console.error('❌ Claude API bad request (400):', error.message);
        throw new Error(`API error: ${error.message || 'Bad request'}`);
      } else if (error?.status === 401 || error?.status === 403) {
        console.error('❌ Claude API authentication error:', error.status);
        throw new Error('API authentication failed - check API key');
      } else if (error?.status === 500 || error?.status === 502 || error?.status === 503) {
        console.error('❌ Claude API server error:', error.status);
        throw new Error('Claude API is temporarily unavailable');
      } else if (error?.name === 'AbortError' || error?.code === 'ETIMEDOUT') {
        console.error('❌ Claude API timeout');
        throw new Error('Request timed out - please try again');
      } else if (error instanceof SyntaxError) {
        console.error('❌ Failed to parse Claude response as JSON:', error.message);
        throw new Error('Invalid JSON response from Claude');
      } else {
        console.error('❌ Claude error:', error?.message || error);
        throw error;
      }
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

  // Build comprehensive CRO/PDP audit prompt - optimized for Claude AI accuracy
  private buildCROPrompt(websiteUrl: string, businessContext?: string, pageHtmlContent?: string): string {
    return `You are an elite CRO (Conversion Rate Optimization) and e-commerce expert with 15+ years of experience analyzing Product Detail Pages and websites for major brands. Your task is to analyze the following website/page for conversion optimization.

WEBSITE URL: ${websiteUrl}
${businessContext ? `\nBUSINESS CONTEXT PROVIDED:\n${businessContext}` : ''}
${pageHtmlContent ? `\nHTML CONTENT TO ANALYZE:\n${pageHtmlContent.substring(0, 30000)}` : ''}

YOUR TASK: Analyze this page against the 20 standard PDP/CRO criteria below. For each criterion, provide:
1. A status of "pass" (fully meets), "partial" (partially meets), or "fail" (does not meet)
2. A score from 0-100 based on implementation quality
3. Specific, factual findings based on the actual HTML content
4. Actionable, prioritized recommendations

THE 20 PDP CRITERIA TO EVALUATE (with weights indicating conversion impact):

1. Clear product title (Weight: 6): The H1 heading should be 25-70 characters, include brand or key model name
2. Visible price and currency (Weight: 6): Price must be above the fold with clear currency symbol (EUR/GBP/USD/etc)
3. Savings shown/compare-at price (Weight: 3): Show original price, discounted price, and savings percentage when applicable
4. Primary CTA prominent above fold (Weight: 7): Clear "Add to Cart" or "Buy Now" button visible without scrolling
5. Variant selection (Weight: 4): Size/color/option selectors are present, labeled clearly, required before purchase
6. High-quality media gallery (Weight: 6): At least 4 images, zoomable, high resolution (1200px+), optional video/360
7. Social proof - ratings and count (Weight: 6): Star rating of 3.5+ visible with review count
8. Review content block (Weight: 3): At least 5 text reviews visible with filter/sort options
9. Shipping info near CTA (Weight: 6): Delivery date/estimate and shipping cost/free shipping displayed near buy button
10. Returns/guarantee near CTA (Weight: 4): Return policy or money-back guarantee visible near purchase area
11. Payment methods shown (Weight: 3): Payment icons (Visa, Mastercard, PayPal, etc.) displayed near CTA
12. Urgency and scarcity cues (Weight: 2): Stock levels, limited time offers shown (only if genuine)
13. Product description and benefits (Weight: 5): Clear benefit-focused copy, not just features
14. Product specifications (Weight: 3): Technical details, dimensions, materials, compatibility info
15. Related/upsell products (Weight: 2): Complementary items or upgrades shown
16. Mobile optimization (Weight: 6): Touch-friendly buttons (44px+), readable text, proper viewport scaling
17. Page load speed (Weight: 5): Optimized images, minimal blocking scripts, fast perceived load
18. Trust badges and security (Weight: 4): SSL lock, security badges, company info, certifications
19. Breadcrumb navigation (Weight: 2): Clear path showing category hierarchy
20. FAQ or help section (Weight: 3): Common questions answered on or near the page

SCORING GUIDELINES:
- "pass" = 80-100 score (criterion fully implemented and optimized)
- "partial" = 40-79 score (criterion exists but needs improvement)
- "fail" = 0-39 score (criterion missing or poorly implemented)

RETURN YOUR ANALYSIS AS A VALID JSON OBJECT with this EXACT structure:
{
  "criteriaAnalysis": [
    {
      "id": "clear-product-title",
      "name": "Clear product title",
      "status": "pass",
      "score": 85,
      "findings": ["The H1 tag contains 'Product Name - Brand' with 42 characters", "Title includes primary keyword"],
      "recommendations": ["Consider adding key benefit phrase to title for better click-through"]
    },
    {
      "id": "visible-price",
      "name": "Visible price (and currency)",
      "status": "fail",
      "score": 20,
      "findings": ["No price element found above the fold", "Currency symbol missing from visible price area"],
      "recommendations": ["Add prominent price display in the hero section", "Include EUR/GBP/USD symbol before price"]
    }
  ]
}

CRITICAL REQUIREMENTS:
1. Analyze ALL 20 criteria listed above - include each one in your response
2. Use these EXACT criterion IDs: clear-product-title, visible-price, savings-shown, primary-cta, variant-selection, media-gallery, social-proof, review-content, shipping-info, returns-guarantee, payment-methods, urgency-scarcity, product-description, specifications, related-products, mobile-optimization, page-speed, trust-badges, breadcrumbs, faq-section
3. Base your findings on ACTUAL evidence from the HTML content provided
4. Be specific - cite actual elements, text, or missing components
5. Provide actionable recommendations that can be implemented
6. Return ONLY the JSON object, no additional text or markdown

IMPORTANT: This is a professional CRO audit that will be used for business decisions. Accuracy is critical.`;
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