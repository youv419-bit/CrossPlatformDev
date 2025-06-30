import puppeteer, { Browser, Page } from 'puppeteer';
import { Jimp } from 'jimp';
import * as fs from 'fs';
import * as path from 'path';

interface VisualIssue {
  type: string;
  description: string;
  severity: 'critical' | 'major' | 'minor';
  coordinates: { x: number; y: number; width: number; height: number };
  recommendation: string;
  score: number; // 0-10 score for this specific issue
}

interface DeviceAnalysis {
  device: string;
  width: number;
  height: number;
  screenshot: Buffer;
  annotatedScreenshot: Buffer;
  issues: VisualIssue[];
  scores: {
    mobileUX: number;
    ctaPlacement: number;
    visualHierarchy: number;
    readability: number;
    responsiveness: number;
    overallScore: number;
  };
}

interface ComprehensiveVisualAnalysis {
  websiteUrl: string;
  deviceAnalyses: DeviceAnalysis[];
  crossDeviceIssues: VisualIssue[];
  unifiedReport: {
    criticalIssues: number;
    overallScore: number;
    sectionScores: {
      mobileUX: number;
      desktopUX: number;
      tabletUX: number;
      ctaEffectiveness: number;
      visualConsistency: number;
      readability: number;
    };
  };
  annotatedScreenshots: Buffer[];
}

export class VisualAnalyzer {
  private browser: puppeteer.Browser | null = null;

  async initialize(): Promise<void> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
        defaultViewport: null
      });
    }
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async captureAndAnalyzeWebsite(url: string): Promise<ComprehensiveVisualAnalysis> {
    await this.initialize();

    const deviceConfigs = [
      { name: 'Desktop', width: 1920, height: 1080 },
      { name: 'Tablet', width: 768, height: 1024 },
      { name: 'Mobile', width: 375, height: 812 }
    ];

    const deviceAnalyses: DeviceAnalysis[] = [];
    const allIssues: VisualIssue[] = [];

    for (const config of deviceConfigs) {
      try {
        const analysis = await this.analyzeDeviceView(url, config);
        deviceAnalyses.push(analysis);
        allIssues.push(...analysis.issues);
      } catch (error) {
        console.error(`Error analyzing ${config.name}:`, error);
        // Create fallback analysis
        deviceAnalyses.push(await this.createFallbackAnalysis(config));
      }
    }

    // Analyze cross-device consistency issues
    const crossDeviceIssues = this.analyzeCrossDeviceIssues(deviceAnalyses);

    // Generate unified scores
    const unifiedReport = this.generateUnifiedReport(deviceAnalyses, crossDeviceIssues);

    // Create annotated screenshots with visual highlights
    const annotatedScreenshots = await this.createAnnotatedScreenshots(deviceAnalyses);

    return {
      websiteUrl: url,
      deviceAnalyses,
      crossDeviceIssues,
      unifiedReport,
      annotatedScreenshots
    };
  }

  private async analyzeDeviceView(url: string, config: { name: string; width: number; height: number }): Promise<DeviceAnalysis> {
    const page = await this.browser!.newPage();
    
    try {
      await page.setViewport({ width: config.width, height: config.height });
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

      // Capture full-page screenshot
      const screenshot = await page.screenshot({ 
        fullPage: true, 
        type: 'png' 
      }) as Buffer;

      // Analyze page elements for pixel-perfect issues
      const issues = await this.analyzePageElements(page, config);

      // Calculate device-specific scores
      const scores = this.calculateDeviceScores(issues, config);

      // Create annotated screenshot with red boxes and labels
      const annotatedScreenshot = await this.annotateScreenshot(screenshot, issues);

      return {
        device: config.name,
        width: config.width,
        height: config.height,
        screenshot,
        annotatedScreenshot,
        issues,
        scores
      };
    } finally {
      await page.close();
    }
  }

  private async analyzePageElements(page: puppeteer.Page, config: { name: string; width: number; height: number }): Promise<VisualIssue[]> {
    const issues: VisualIssue[] = [];

    try {
      // Analyze CTA buttons with pixel-perfect measurements
      const buttons = await page.$$('button, [role="button"], .btn, .button, input[type="submit"], a[href*="buy"], a[href*="sign"], a[href*="contact"]');
      
      for (const button of buttons) {
        const box = await button.boundingBox();
        if (box) {
          const styles = await page.evaluate((el) => {
            const computed = window.getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            return {
              fontSize: parseFloat(computed.fontSize),
              padding: computed.padding,
              backgroundColor: computed.backgroundColor,
              color: computed.color,
              fontWeight: computed.fontWeight,
              borderRadius: computed.borderRadius,
              display: computed.display,
              width: rect.width,
              height: rect.height
            };
          }, button);

          // Critical: Mobile touch target analysis
          if (config.name === 'Mobile' && (box.width < 44 || box.height < 44)) {
            issues.push({
              type: 'touch_target_too_small',
              description: `CTA button only ${Math.round(box.width)}x${Math.round(box.height)}px - below 44px minimum`,
              severity: 'critical',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: `Increase button size to minimum 44x44px for mobile touch accessibility`,
              score: 2 // Poor score for critical touch target issue
            });
          }

          // Font size analysis
          if (styles.fontSize < 16 && config.name === 'Mobile') {
            issues.push({
              type: 'font_too_small',
              description: `Button text ${styles.fontSize}px - below 16px mobile minimum`,
              severity: 'major',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: `Increase font size to 16px minimum for mobile readability`,
              score: 4
            });
          }

          // Contrast analysis (simplified)
          if (this.hasLowContrast(styles.backgroundColor, styles.color)) {
            issues.push({
              type: 'poor_contrast',
              description: `Button has insufficient color contrast for accessibility`,
              severity: 'major',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: `Improve contrast ratio to meet WCAG AA standards (4.5:1 minimum)`,
              score: 3
            });
          }
        }
      }

      // Analyze form elements
      const formElements = await page.$$('input, textarea, select');
      for (const element of formElements) {
        const box = await element.boundingBox();
        if (box) {
          const styles = await page.evaluate((el) => {
            const computed = window.getComputedStyle(el);
            return {
              fontSize: parseFloat(computed.fontSize),
              height: el.getBoundingClientRect().height,
              padding: computed.padding
            };
          }, element);

          if (config.name === 'Mobile' && styles.height < 44) {
            issues.push({
              type: 'form_input_too_small',
              description: `Form input ${Math.round(styles.height)}px high - below 44px touch minimum`,
              severity: 'major',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: `Increase input height to 44px minimum for mobile usability`,
              score: 4
            });
          }
        }
      }

      // Check for horizontal scrolling
      const hasHorizontalScroll = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });

      if (hasHorizontalScroll && config.name !== 'Desktop') {
        issues.push({
          type: 'horizontal_scroll',
          description: `Horizontal scrolling detected on ${config.name} viewport`,
          severity: 'critical',
          coordinates: { x: 0, y: 0, width: config.width, height: 100 },
          recommendation: `Fix responsive design to eliminate horizontal scrolling`,
          score: 1 // Very poor score for horizontal scroll
        });
      }

      // Analyze text readability
      const textElements = await page.$$('p, h1, h2, h3, h4, h5, h6, span');
      for (const element of textElements.slice(0, 10)) { // Sample first 10 for performance
        const box = await element.boundingBox();
        if (box && box.width > 50) { // Only analyze visible text elements
          const styles = await page.evaluate((el) => {
            const computed = window.getComputedStyle(el);
            return {
              fontSize: parseFloat(computed.fontSize),
              lineHeight: computed.lineHeight,
              color: computed.color
            };
          }, element);

          if (config.name === 'Mobile' && styles.fontSize < 14) {
            issues.push({
              type: 'text_too_small',
              description: `Body text ${styles.fontSize}px - below 14px mobile minimum`,
              severity: 'minor',
              coordinates: { x: box.x, y: box.y, width: box.width, height: box.height },
              recommendation: `Increase text size to 14px minimum for mobile readability`,
              score: 5
            });
          }
        }
      }

      // Analyze spacing and layout consistency
      await this.analyzeLayoutSpacing(page, issues, config);

    } catch (error) {
      console.error('Error analyzing page elements:', error);
    }

    return issues;
  }

  private async analyzeLayoutSpacing(page: puppeteer.Page, issues: VisualIssue[], config: { name: string; width: number; height: number }): Promise<void> {
    try {
      const spacingAnalysis = await page.evaluate(() => {
        const sections = Array.from(document.querySelectorAll('section, .section, div[class*="section"]'));
        const spacings: number[] = [];
        
        for (let i = 0; i < sections.length - 1; i++) {
          const current = sections[i].getBoundingClientRect();
          const next = sections[i + 1].getBoundingClientRect();
          const gap = next.top - current.bottom;
          if (gap > 0) spacings.push(gap);
        }
        
        return spacings;
      });

      // Check for inconsistent spacing
      if (spacingAnalysis.length > 1) {
        const avgSpacing = spacingAnalysis.reduce((a, b) => a + b, 0) / spacingAnalysis.length;
        const inconsistentSpacing = spacingAnalysis.some(spacing => Math.abs(spacing - avgSpacing) > 20);
        
        if (inconsistentSpacing) {
          issues.push({
            type: 'inconsistent_spacing',
            description: `Inconsistent section spacing detected (varies by ${Math.max(...spacingAnalysis) - Math.min(...spacingAnalysis)}px)`,
            severity: 'minor',
            coordinates: { x: 0, y: 0, width: config.width, height: 200 },
            recommendation: `Standardize vertical spacing between sections to ${Math.round(avgSpacing)}px`,
            score: 6
          });
        }
      }
    } catch (error) {
      console.error('Error analyzing layout spacing:', error);
    }
  }

  private calculateDeviceScores(issues: VisualIssue[], config: { name: string; width: number; height: number }): DeviceAnalysis['scores'] {
    let mobileUX = 10;
    let ctaPlacement = 10;
    let visualHierarchy = 10;
    let readability = 10;
    let responsiveness = 10;

    issues.forEach(issue => {
      const impact = issue.severity === 'critical' ? 3 : issue.severity === 'major' ? 2 : 1;
      
      switch (issue.type) {
        case 'touch_target_too_small':
        case 'form_input_too_small':
          mobileUX = Math.max(0, mobileUX - impact);
          break;
        case 'poor_contrast':
        case 'font_too_small':
          ctaPlacement = Math.max(0, ctaPlacement - impact);
          break;
        case 'horizontal_scroll':
          responsiveness = Math.max(0, responsiveness - impact * 2);
          break;
        case 'text_too_small':
          readability = Math.max(0, readability - impact);
          break;
        case 'inconsistent_spacing':
          visualHierarchy = Math.max(0, visualHierarchy - impact);
          break;
      }
    });

    const overallScore = Math.round((mobileUX + ctaPlacement + visualHierarchy + readability + responsiveness) / 5);

    return {
      mobileUX,
      ctaPlacement,
      visualHierarchy,
      readability,
      responsiveness,
      overallScore
    };
  }

  private async annotateScreenshot(screenshot: Buffer, issues: VisualIssue[]): Promise<Buffer> {
    try {
      const image = await Jimp.read(screenshot);
      
      // Add red boxes and labels for each issue
      for (const issue of issues) {
        const { x, y, width, height } = issue.coordinates;
        const color = issue.severity === 'critical' ? 0xFF0000FF : 
                      issue.severity === 'major' ? 0xFF8800FF : 0xFFCC00FF;
        
        // Draw rectangle outline
        for (let i = 0; i < 3; i++) { // 3px thick border
          image.scan(Math.max(0, x - i), Math.max(0, y - i), width + 2*i, height + 2*i, function (x, y, idx) {
            if (x === Math.max(0, issue.coordinates.x - i) || 
                x === Math.min(image.bitmap.width - 1, issue.coordinates.x + width + i) ||
                y === Math.max(0, issue.coordinates.y - i) || 
                y === Math.min(image.bitmap.height - 1, issue.coordinates.y + height + i)) {
              this.bitmap.data[idx + 0] = (color >> 24) & 0xFF; // R
              this.bitmap.data[idx + 1] = (color >> 16) & 0xFF; // G
              this.bitmap.data[idx + 2] = (color >> 8) & 0xFF;  // B
              this.bitmap.data[idx + 3] = color & 0xFF;         // A
            }
          });
        }
        
        // Add label background and text (simplified - in production would use proper text rendering)
        const labelY = Math.max(20, y - 25);
        image.scan(x, labelY, Math.min(200, width), 20, function (x, y, idx) {
          this.bitmap.data[idx + 0] = 0; // Black background
          this.bitmap.data[idx + 1] = 0;
          this.bitmap.data[idx + 2] = 0;
          this.bitmap.data[idx + 3] = 180; // Semi-transparent
        });
      }
      
      return await image.getBufferAsync(Jimp.MIME_PNG);
    } catch (error) {
      console.error('Error annotating screenshot:', error);
      return screenshot; // Return original if annotation fails
    }
  }

  private analyzeCrossDeviceIssues(deviceAnalyses: DeviceAnalysis[]): VisualIssue[] {
    const crossDeviceIssues: VisualIssue[] = [];
    
    // Compare CTA sizes across devices
    const ctaSizes = deviceAnalyses.map(analysis => 
      analysis.issues.filter(issue => issue.type.includes('touch_target') || issue.type.includes('button'))
    );

    // Check for major mobile vs desktop inconsistencies
    const mobileAnalysis = deviceAnalyses.find(a => a.device === 'Mobile');
    const desktopAnalysis = deviceAnalyses.find(a => a.device === 'Desktop');

    if (mobileAnalysis && desktopAnalysis) {
      const mobileCritical = mobileAnalysis.issues.filter(i => i.severity === 'critical').length;
      const desktopCritical = desktopAnalysis.issues.filter(i => i.severity === 'critical').length;

      if (mobileCritical > desktopCritical + 2) {
        crossDeviceIssues.push({
          type: 'mobile_desktop_inconsistency',
          description: `Mobile experience significantly worse than desktop (${mobileCritical} vs ${desktopCritical} critical issues)`,
          severity: 'critical',
          coordinates: { x: 0, y: 0, width: 375, height: 100 },
          recommendation: 'Prioritize mobile-first design approach to ensure consistent UX across devices',
          score: 2
        });
      }
    }

    return crossDeviceIssues;
  }

  private generateUnifiedReport(deviceAnalyses: DeviceAnalysis[], crossDeviceIssues: VisualIssue[]): ComprehensiveVisualAnalysis['unifiedReport'] {
    const allIssues = [...deviceAnalyses.flatMap(d => d.issues), ...crossDeviceIssues];
    const criticalIssues = allIssues.filter(i => i.severity === 'critical').length;
    
    const mobileAnalysis = deviceAnalyses.find(d => d.device === 'Mobile');
    const desktopAnalysis = deviceAnalyses.find(d => d.device === 'Desktop');
    const tabletAnalysis = deviceAnalyses.find(d => d.device === 'Tablet');

    const avgScore = deviceAnalyses.reduce((sum, analysis) => sum + analysis.scores.overallScore, 0) / deviceAnalyses.length;

    return {
      criticalIssues,
      overallScore: Math.round(avgScore),
      sectionScores: {
        mobileUX: mobileAnalysis?.scores.mobileUX || 5,
        desktopUX: desktopAnalysis?.scores.overallScore || 5,
        tabletUX: tabletAnalysis?.scores.overallScore || 5,
        ctaEffectiveness: Math.round(deviceAnalyses.reduce((sum, d) => sum + d.scores.ctaPlacement, 0) / deviceAnalyses.length),
        visualConsistency: Math.round(deviceAnalyses.reduce((sum, d) => sum + d.scores.visualHierarchy, 0) / deviceAnalyses.length),
        readability: Math.round(deviceAnalyses.reduce((sum, d) => sum + d.scores.readability, 0) / deviceAnalyses.length)
      }
    };
  }

  private async createAnnotatedScreenshots(deviceAnalyses: DeviceAnalysis[]): Promise<Buffer[]> {
    return deviceAnalyses.map(analysis => analysis.annotatedScreenshot);
  }

  private async createFallbackAnalysis(config: { name: string; width: number; height: number }): Promise<DeviceAnalysis> {
    // Create a simple colored placeholder image for fallback
    const image = new Jimp(config.width, Math.min(config.height, 800), 0xF0F0F0FF);
    const screenshot = await image.getBufferAsync(Jimp.MIME_PNG);
    
    return {
      device: config.name,
      width: config.width,
      height: config.height,
      screenshot,
      annotatedScreenshot: screenshot,
      issues: [{
        type: 'capture_error',
        description: `Unable to capture ${config.name} screenshot`,
        severity: 'major',
        coordinates: { x: 0, y: 0, width: config.width, height: 200 },
        recommendation: 'Verify website accessibility and try screenshot capture again',
        score: 5
      }],
      scores: {
        mobileUX: 5,
        ctaPlacement: 5,
        visualHierarchy: 5,
        readability: 5,
        responsiveness: 5,
        overallScore: 5
      }
    };
  }

  private hasLowContrast(backgroundColor: string, textColor: string): boolean {
    // Simplified contrast check - in production would calculate proper contrast ratios
    if (backgroundColor === textColor) return true;
    
    // Check for common low-contrast combinations
    const lowContrastCombos = [
      { bg: 'rgb(255, 255, 255)', text: 'rgb(204, 204, 204)' },
      { bg: 'rgb(0, 0, 0)', text: 'rgb(51, 51, 51)' },
      { bg: 'transparent', text: 'rgb(255, 255, 255)' }
    ];
    
    return lowContrastCombos.some(combo => 
      backgroundColor.includes('255, 255, 255') && textColor.includes('204') ||
      backgroundColor.includes('0, 0, 0') && textColor.includes('51')
    );
  }
}

export const visualAnalyzer = new VisualAnalyzer();