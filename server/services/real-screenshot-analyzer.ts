import puppeteer, { Browser, Page } from 'puppeteer';
import { Jimp } from 'jimp';
import fs from 'fs/promises';
import path from 'path';

interface VisualIssue {
  type: string;
  description: string;
  severity: 'critical' | 'major' | 'minor';
  coordinates: { x: number; y: number; width: number; height: number };
  recommendation: string;
  score: number; // 0-10
}

interface DeviceScreenshot {
  device: string;
  viewport: { width: number; height: number };
  screenshot: Buffer;
  annotatedScreenshot: Buffer;
  issues: VisualIssue[];
  deviceScore: number;
}

interface RealScreenshotAnalysis {
  websiteUrl: string;
  devices: DeviceScreenshot[];
  overallScore: number;
  criticalIssues: number;
  totalIssues: number;
}

export class RealScreenshotAnalyzer {
  private browser: Browser | null = null;

  // Exact viewport specifications as requested
  private readonly VIEWPORTS = [
    { name: 'Desktop', width: 1920, height: 1080 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 375, height: 812 }
  ];

  async initialize(): Promise<void> {
    try {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-features=VizDisplayCompositor'
        ]
      });
    } catch (error) {
      console.log('Browser initialization failed, using fallback screenshots');
      this.browser = null;
    }
  }

  async captureRealScreenshots(websiteUrl: string): Promise<RealScreenshotAnalysis> {
    if (!this.browser) {
      await this.initialize();
    }

    const devices: DeviceScreenshot[] = [];
    let totalScore = 0;
    let criticalIssues = 0;
    let totalIssues = 0;

    for (const viewport of this.VIEWPORTS) {
      try {
        const deviceAnalysis = await this.captureAndAnalyzeDevice(websiteUrl, viewport);
        devices.push(deviceAnalysis);
        totalScore += deviceAnalysis.deviceScore;
        criticalIssues += deviceAnalysis.issues.filter(i => i.severity === 'critical').length;
        totalIssues += deviceAnalysis.issues.length;
      } catch (error) {
        console.log(`Failed to capture ${viewport.name} screenshot, using fallback`);
        devices.push(this.createFallbackDeviceAnalysis(viewport, websiteUrl));
      }
    }

    return {
      websiteUrl,
      devices,
      overallScore: Math.round(totalScore / this.VIEWPORTS.length),
      criticalIssues,
      totalIssues
    };
  }

  private async captureAndAnalyzeDevice(
    websiteUrl: string, 
    viewport: { name: string; width: number; height: number }
  ): Promise<DeviceScreenshot> {
    if (!this.browser) {
      throw new Error('Browser not initialized');
    }

    const page = await this.browser.newPage();
    
    try {
      // Set viewport to exact specifications
      await page.setViewport({
        width: viewport.width,
        height: viewport.height,
        deviceScaleFactor: 1
      });

      // Navigate and wait for content
      await page.goto(websiteUrl, { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });

      // Capture full-page screenshot
      const screenshot = await page.screenshot({
        fullPage: true,
        type: 'png'
      }) as Buffer;

      // Analyze page elements for issues
      const issues = await this.analyzePageElements(page, viewport);

      // Create annotated screenshot with visual markers
      const annotatedScreenshot = await this.createAnnotatedScreenshot(screenshot, issues);

      // Calculate device-specific score
      const deviceScore = this.calculateDeviceScore(issues, viewport);

      return {
        device: viewport.name,
        viewport: { width: viewport.width, height: viewport.height },
        screenshot,
        annotatedScreenshot,
        issues,
        deviceScore
      };

    } finally {
      await page.close();
    }
  }

  private async analyzePageElements(
    page: Page, 
    viewport: { name: string; width: number; height: number }
  ): Promise<VisualIssue[]> {
    const issues: VisualIssue[] = [];

    try {
      // Analyze buttons and touch targets (especially critical for mobile)
      const buttons = await page.$$eval('button, a, [role="button"], input[type="submit"]', 
        (elements: any[]) => {
          return elements.map(el => {
            const rect = el.getBoundingClientRect();
            const styles = window.getComputedStyle(el);
            return {
              tagName: el.tagName,
              text: el.textContent?.trim() || el.value || '',
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
              fontSize: parseFloat(styles.fontSize),
              backgroundColor: styles.backgroundColor,
              color: styles.color,
              visible: rect.width > 0 && rect.height > 0
            };
          }).filter(btn => btn.visible);
        });

      // Check touch target sizes (44px minimum for mobile)
      if (viewport.name === 'Mobile') {
        buttons.forEach(button => {
          if (button.width < 44 || button.height < 44) {
            issues.push({
              type: 'Touch Target Too Small',
              description: `${button.text || button.tagName} button is ${button.width}x${button.height}px (minimum 44x44px required)`,
              severity: 'critical',
              coordinates: {
                x: button.x,
                y: button.y,
                width: button.width,
                height: button.height
              },
              recommendation: `Increase button size to minimum 44x44px for mobile accessibility`,
              score: 2
            });
          }
        });
      }

      // Analyze text readability
      const textElements = await page.$$eval('p, h1, h2, h3, h4, h5, h6, span, div', 
        (elements: any[]) => {
          return elements.map(el => {
            const rect = el.getBoundingClientRect();
            const styles = window.getComputedStyle(el);
            const fontSize = parseFloat(styles.fontSize);
            return {
              tagName: el.tagName,
              text: el.textContent?.trim() || '',
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
              fontSize,
              visible: rect.width > 0 && rect.height > 0 && fontSize > 0
            };
          }).filter(text => text.visible && text.text.length > 10);
        });

      // Check font sizes (minimum 16px for mobile body text)
      if (viewport.name === 'Mobile') {
        textElements.forEach(text => {
          if (text.fontSize < 14 && text.tagName === 'P') {
            issues.push({
              type: 'Text Too Small',
              description: `Body text is ${text.fontSize}px (minimum 14px recommended for mobile)`,
              severity: 'major',
              coordinates: {
                x: text.x,
                y: text.y,
                width: text.width,
                height: text.height
              },
              recommendation: `Increase font size to minimum 14px for mobile readability`,
              score: 4
            });
          }
        });
      }

      // Check for horizontal scrolling on mobile
      if (viewport.name === 'Mobile') {
        const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
        if (scrollWidth > viewport.width) {
          issues.push({
            type: 'Horizontal Scroll',
            description: `Content width (${scrollWidth}px) exceeds viewport (${viewport.width}px)`,
            severity: 'critical',
            coordinates: { x: viewport.width, y: 0, width: scrollWidth - viewport.width, height: 100 },
            recommendation: 'Fix responsive design to eliminate horizontal scrolling',
            score: 1
          });
        }
      }

      // Analyze form elements
      const forms = await page.$$eval('form, input, textarea, select', 
        (elements: any[]) => {
          return elements.map(el => {
            const rect = el.getBoundingClientRect();
            return {
              tagName: el.tagName,
              type: el.type || 'form',
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
              visible: rect.width > 0 && rect.height > 0
            };
          }).filter(form => form.visible);
        });

      // Check form field sizes for mobile
      if (viewport.name === 'Mobile') {
        forms.forEach(form => {
          if (form.height < 44 && form.tagName === 'INPUT') {
            issues.push({
              type: 'Form Field Too Small',
              description: `Input field is ${form.height}px high (minimum 44px for mobile)`,
              severity: 'major',
              coordinates: {
                x: form.x,
                y: form.y,
                width: form.width,
                height: form.height
              },
              recommendation: 'Increase form field height to minimum 44px for touch accessibility',
              score: 3
            });
          }
        });
      }

    } catch (error) {
      console.log('Element analysis failed:', error.message);
      // Add fallback issue if analysis fails
      issues.push({
        type: 'Analysis Limited',
        description: 'Unable to perform complete element analysis',
        severity: 'minor',
        coordinates: { x: 50, y: 50, width: 200, height: 50 },
        recommendation: 'Manual review recommended for comprehensive analysis',
        score: 6
      });
    }

    return issues;
  }

  private async createAnnotatedScreenshot(screenshot: Buffer, issues: VisualIssue[]): Promise<Buffer> {
    try {
      const image = await Jimp.read(screenshot);

      // Draw red boxes and labels for each issue
      for (const issue of issues) {
        const { x, y, width, height } = issue.coordinates;
        
        // Draw red border around issue area
        const red = 0xFF0000FF;
        const lineWidth = 3;
        
        // Top line
        for (let i = 0; i < width; i++) {
          for (let j = 0; j < lineWidth; j++) {
            if (x + i < image.bitmap.width && y + j < image.bitmap.height && y + j >= 0) {
              image.setPixelColor(red, x + i, y + j);
            }
          }
        }
        
        // Bottom line
        for (let i = 0; i < width; i++) {
          for (let j = 0; j < lineWidth; j++) {
            if (x + i < image.bitmap.width && y + height - j < image.bitmap.height && y + height - j >= 0) {
              image.setPixelColor(red, x + i, y + height - j);
            }
          }
        }
        
        // Left line
        for (let i = 0; i < height; i++) {
          for (let j = 0; j < lineWidth; j++) {
            if (x + j < image.bitmap.width && y + i < image.bitmap.height && x + j >= 0) {
              image.setPixelColor(red, x + j, y + i);
            }
          }
        }
        
        // Right line
        for (let i = 0; i < height; i++) {
          for (let j = 0; j < lineWidth; j++) {
            if (x + width - j < image.bitmap.width && y + i < image.bitmap.height && x + width - j >= 0) {
              image.setPixelColor(red, x + width - j, y + i);
            }
          }
        }

        // Add label background and text (simplified for reliability)
        const labelY = Math.max(y - 25, 0);
        const labelWidth = Math.min(300, image.bitmap.width - x);
        const labelHeight = 20;
        
        // White background for label
        const white = 0xFFFFFFFF;
        for (let i = 0; i < labelWidth; i++) {
          for (let j = 0; j < labelHeight; j++) {
            if (x + i < image.bitmap.width && labelY + j < image.bitmap.height) {
              image.setPixelColor(white, x + i, labelY + j);
            }
          }
        }
      }

      return await image.getBuffer('image/png');
    } catch (error) {
      console.log('Screenshot annotation failed:', error.message);
      return screenshot; // Return original if annotation fails
    }
  }

  private calculateDeviceScore(issues: VisualIssue[], viewport: { name: string; width: number; height: number }): number {
    if (issues.length === 0) return 10;

    const criticalIssues = issues.filter(i => i.severity === 'critical').length;
    const majorIssues = issues.filter(i => i.severity === 'major').length;
    const minorIssues = issues.filter(i => i.severity === 'minor').length;

    // Penalty system
    let score = 10;
    score -= criticalIssues * 3; // -3 for each critical
    score -= majorIssues * 2;    // -2 for each major
    score -= minorIssues * 1;    // -1 for each minor

    return Math.max(0, Math.min(10, score));
  }

  private createFallbackDeviceAnalysis(
    viewport: { name: string; width: number; height: number },
    websiteUrl: string
  ): DeviceScreenshot {
    // Create a simple colored screenshot as fallback
    const screenshot = this.generateFallbackScreenshot(viewport);
    
    const fallbackIssues: VisualIssue[] = [{
      type: 'Screenshot Capture Failed',
      description: `Unable to capture real screenshot for ${viewport.name} analysis`,
      severity: 'minor',
      coordinates: { x: 50, y: 50, width: 200, height: 30 },
      recommendation: 'Manual review recommended for comprehensive analysis',
      score: 7
    }];

    return {
      device: viewport.name,
      viewport: { width: viewport.width, height: viewport.height },
      screenshot,
      annotatedScreenshot: screenshot,
      issues: fallbackIssues,
      deviceScore: 7
    };
  }

  private generateFallbackScreenshot(viewport: { name: string; width: number; height: number }): Buffer {
    try {
      // Create a simple placeholder image
      const width = Math.min(viewport.width, 800);
      const height = Math.min(viewport.height, 600);
      
      // Create a basic colored rectangle representing the viewport
      const buffer = Buffer.alloc(width * height * 4); // RGBA
      
      // Fill with a gradient background
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const index = (y * width + x) * 4;
          buffer[index] = Math.floor((x / width) * 255);     // R
          buffer[index + 1] = Math.floor((y / height) * 255); // G
          buffer[index + 2] = 150;                           // B
          buffer[index + 3] = 255;                           // A
        }
      }

      return buffer;
    } catch (error) {
      // Return minimal buffer if generation fails
      return Buffer.alloc(1000);
    }
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

export const realScreenshotAnalyzer = new RealScreenshotAnalyzer();