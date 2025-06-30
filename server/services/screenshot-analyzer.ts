import { chromium, Browser, Page } from 'playwright';
import { Canvas, createCanvas, CanvasRenderingContext2D } from 'canvas';
import * as fs from 'fs';
import * as path from 'path';

interface ScreenshotAnalysis {
  device: string;
  width: number;
  height: number;
  screenshot: string; // base64
  annotatedScreenshot: string; // base64 with annotations
  issues: Array<{
    type: string;
    description: string;
    severity: 'critical' | 'major' | 'minor';
    coordinates: { x: number; y: number; width: number; height: number };
    recommendation: string;
  }>;
  score: number;
}

interface VisualAnalysisResult {
  screenshots: ScreenshotAnalysis[];
  overallScore: number;
  criticalIssues: number;
  recommendations: string[];
}

// Device configurations for multi-device testing
const DEVICE_CONFIGS = [
  { name: 'Desktop', width: 1920, height: 1080, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
  { name: 'Tablet', width: 768, height: 1024, userAgent: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15' },
  { name: 'Mobile', width: 375, height: 812, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15' }
];

export class ScreenshotAnalyzer {
  private browser: Browser | null = null;

  async initialize(): Promise<void> {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async captureMultiDeviceScreenshots(url: string): Promise<VisualAnalysisResult> {
    await this.initialize();
    
    const screenshots: ScreenshotAnalysis[] = [];
    let totalScore = 0;
    let criticalIssues = 0;
    const recommendations: string[] = [];

    for (const config of DEVICE_CONFIGS) {
      try {
        const analysis = await this.captureAndAnalyzeDevice(url, config);
        screenshots.push(analysis);
        totalScore += analysis.score;
        criticalIssues += analysis.issues.filter(issue => issue.severity === 'critical').length;
        
        // Collect unique recommendations
        analysis.issues.forEach(issue => {
          if (!recommendations.includes(issue.recommendation)) {
            recommendations.push(issue.recommendation);
          }
        });
      } catch (error) {
        console.error(`Error capturing ${config.name} screenshot:`, error);
        // Create fallback analysis
        screenshots.push(this.createFallbackAnalysis(config));
      }
    }

    return {
      screenshots,
      overallScore: Math.round(totalScore / DEVICE_CONFIGS.length),
      criticalIssues,
      recommendations: recommendations.slice(0, 5) // Top 5 recommendations
    };
  }

  private async captureAndAnalyzeDevice(url: string, config: any): Promise<ScreenshotAnalysis> {
    const context = await this.browser!.newContext({
      viewport: { width: config.width, height: config.height },
      userAgent: config.userAgent
    });

    const page = await context.newPage();
    
    try {
      // Navigate and wait for page load
      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForLoadState('domcontentloaded');
      
      // Capture full page screenshot
      const screenshot = await page.screenshot({ 
        fullPage: true, 
        type: 'png'
      });

      // Analyze page elements for issues
      const issues = await this.analyzePageElements(page, config);
      
      // Create annotated screenshot with issue highlights
      const annotatedScreenshot = await this.createAnnotatedScreenshot(screenshot, issues);
      
      // Calculate device-specific score
      const score = this.calculateDeviceScore(issues, config);

      return {
        device: config.name,
        width: config.width,
        height: config.height,
        screenshot: screenshot.toString('base64'),
        annotatedScreenshot: annotatedScreenshot.toString('base64'),
        issues,
        score
      };
    } finally {
      await context.close();
    }
  }

  private async analyzePageElements(page: Page, config: any): Promise<ScreenshotAnalysis['issues']> {
    const issues: ScreenshotAnalysis['issues'] = [];

    try {
      // Analyze buttons and CTAs
      const buttons = await page.$$('button, [role="button"], .btn, .button, input[type="submit"]');
      for (const button of buttons) {
        const box = await button.boundingBox();
        if (box) {
          const styles = await page.evaluate((el) => {
            const computed = window.getComputedStyle(el);
            return {
              fontSize: computed.fontSize,
              padding: computed.padding,
              minHeight: computed.minHeight,
              backgroundColor: computed.backgroundColor,
              color: computed.color
            };
          }, button);

          // Check for mobile touch target issues
          if (config.name === 'Mobile' && (box.width < 44 || box.height < 44)) {
            issues.push({
              type: 'touch_target',
              description: 'Button too small for touch interaction',
              severity: 'critical',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: 'Increase button size to minimum 44x44px for mobile touch targets'
            });
          }

          // Check for contrast issues
          if (this.hasLowContrast(styles.backgroundColor, styles.color)) {
            issues.push({
              type: 'contrast',
              description: 'Poor color contrast on interactive element',
              severity: 'major',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: 'Improve color contrast ratio to meet WCAG AA standards (4.5:1 minimum)'
            });
          }
        }
      }

      // Analyze form elements
      const formElements = await page.$$('input, textarea, select');
      for (const element of formElements) {
        const box = await element.boundingBox();
        if (box) {
          const inputType = await element.getAttribute('type');
          const placeholder = await element.getAttribute('placeholder');
          
          if (config.name === 'Mobile' && box.height < 44) {
            issues.push({
              type: 'form_usability',
              description: 'Form input too small for mobile interaction',
              severity: 'major',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: 'Increase form input height to minimum 44px for better mobile usability'
            });
          }

          if (!placeholder && inputType !== 'submit') {
            issues.push({
              type: 'form_labels',
              description: 'Form input missing placeholder or label',
              severity: 'minor',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: 'Add clear placeholder text or labels to improve form usability'
            });
          }
        }
      }

      // Check for horizontal scrolling issues
      const hasHorizontalScroll = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });

      if (hasHorizontalScroll && config.name !== 'Desktop') {
        issues.push({
          type: 'responsive_design',
          description: 'Horizontal scrolling detected on mobile/tablet',
          severity: 'critical',
          coordinates: { x: 0, y: 0, width: config.width, height: 100 },
          recommendation: 'Fix responsive design to eliminate horizontal scrolling'
        });
      }

      // Analyze text readability
      const textElements = await page.$$('p, h1, h2, h3, h4, h5, h6, span, div');
      for (const element of textElements.slice(0, 10)) { // Limit to first 10 for performance
        const box = await element.boundingBox();
        if (box) {
          const styles = await page.evaluate((el) => {
            const computed = window.getComputedStyle(el);
            return {
              fontSize: parseInt(computed.fontSize),
              lineHeight: computed.lineHeight,
              color: computed.color,
              backgroundColor: computed.backgroundColor
            };
          }, element);

          if (config.name === 'Mobile' && styles.fontSize < 16) {
            issues.push({
              type: 'text_readability',
              description: 'Text too small for mobile reading',
              severity: 'major',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: 'Increase font size to minimum 16px for mobile readability'
            });
          }
        }
      }

    } catch (error) {
      console.error('Error analyzing page elements:', error);
    }

    return issues;
  }

  private async createAnnotatedScreenshot(screenshot: Buffer, issues: ScreenshotAnalysis['issues']): Promise<Buffer> {
    try {
      // Create canvas from screenshot
      const canvas = createCanvas(1920, 1080); // Will be resized based on actual screenshot
      const ctx = canvas.getContext('2d');
      
      // For now, return original screenshot
      // In production, you'd overlay the annotations using canvas
      return screenshot;
    } catch (error) {
      console.error('Error creating annotated screenshot:', error);
      return screenshot;
    }
  }

  private calculateDeviceScore(issues: ScreenshotAnalysis['issues'], config: any): number {
    let score = 100;
    
    issues.forEach(issue => {
      switch (issue.severity) {
        case 'critical':
          score -= 15;
          break;
        case 'major':
          score -= 10;
          break;
        case 'minor':
          score -= 5;
          break;
      }
    });

    return Math.max(0, score);
  }

  private hasLowContrast(backgroundColor: string, textColor: string): boolean {
    // Simplified contrast check - in production, use proper color contrast calculation
    return backgroundColor === textColor || 
           (backgroundColor.includes('white') && textColor.includes('255')) ||
           (backgroundColor.includes('black') && textColor.includes('0'));
  }

  private createFallbackAnalysis(config: any): ScreenshotAnalysis {
    return {
      device: config.name,
      width: config.width,
      height: config.height,
      screenshot: '', // Empty base64
      annotatedScreenshot: '',
      issues: [{
        type: 'capture_error',
        description: 'Unable to capture screenshot for analysis',
        severity: 'major',
        coordinates: { x: 0, y: 0, width: config.width, height: config.height },
        recommendation: 'Verify website accessibility and try again'
      }],
      score: 50
    };
  }
}

// Export singleton instance
export const screenshotAnalyzer = new ScreenshotAnalyzer();