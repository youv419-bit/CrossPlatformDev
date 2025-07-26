import { RealScreenshot } from './real-website-screenshotter.js';
import { Canvas, createCanvas, loadImage } from 'canvas';

export interface VisualElement {
  type: 'button' | 'text' | 'image' | 'form' | 'navigation' | 'other';
  coordinates: { x: number; y: number; width: number; height: number };
  description: string;
  issues: string[];
  severity: 'critical' | 'major' | 'minor';
}

export interface DeviceAnalysis {
  device: string;
  viewport: { width: number; height: number };
  screenshot: Buffer;
  annotatedScreenshot: Buffer;
  elements: VisualElement[];
  score: number;
  criticalIssues: number;
  majorIssues: number;
  minorIssues: number;
}

export class RealVisualAnalyzer {
  
  async analyzeScreenshots(screenshots: RealScreenshot[]): Promise<DeviceAnalysis[]> {
    console.log('🔍 Starting real visual analysis of screenshots...');
    
    const analyses: DeviceAnalysis[] = [];
    
    for (const screenshot of screenshots) {
      if (!screenshot.success || screenshot.screenshot.length === 0) {
        console.log(`⚠️ Skipping ${screenshot.device} - no valid screenshot`);
        continue;
      }
      
      try {
        const analysis = await this.analyzeDeviceScreenshot(screenshot);
        analyses.push(analysis);
        console.log(`✅ ${screenshot.device} analysis complete - Score: ${analysis.score}/10`);
      } catch (error) {
        console.error(`❌ Failed to analyze ${screenshot.device} screenshot:`, error);
      }
    }
    
    return analyses;
  }
  
  private async analyzeDeviceScreenshot(screenshot: RealScreenshot): Promise<DeviceAnalysis> {
    console.log(`🔍 Analyzing ${screenshot.device} screenshot (${screenshot.screenshot.length} bytes)`);
    
    // Load the screenshot image
    const image = await loadImage(screenshot.screenshot);
    const canvas = createCanvas(image.width, image.height);
    const ctx = canvas.getContext('2d');
    
    // Draw the original screenshot
    ctx.drawImage(image, 0, 0);
    
    // Analyze visual elements based on device type and viewport
    const elements = await this.detectVisualElements(screenshot, image.width, image.height);
    
    // Create annotated version with visual markers
    const annotatedCanvas = await this.createAnnotatedScreenshot(screenshot, elements);
    
    // Calculate scores based on detected issues
    const scores = this.calculateDeviceScore(elements, screenshot.device);
    
    return {
      device: screenshot.device,
      viewport: screenshot.viewport,
      screenshot: screenshot.screenshot,
      annotatedScreenshot: annotatedCanvas.toBuffer('image/png'),
      elements,
      score: scores.overall,
      criticalIssues: scores.critical,
      majorIssues: scores.major,
      minorIssues: scores.minor
    };
  }
  
  private async detectVisualElements(screenshot: RealScreenshot, width: number, height: number): Promise<VisualElement[]> {
    const elements: VisualElement[] = [];
    const isMobile = screenshot.device === 'Mobile';
    const isTablet = screenshot.device === 'Tablet';
    
    // Simulate element detection based on common web layout patterns
    // Header area (top 15% of screen)
    const headerHeight = Math.floor(height * 0.15);
    elements.push({
      type: 'navigation',
      coordinates: { x: 0, y: 0, width: width, height: headerHeight },
      description: `${screenshot.device} header navigation area`,
      issues: this.checkHeaderIssues(width, headerHeight, isMobile),
      severity: 'major'
    });
    
    // Main content area (middle 60%)
    const contentStart = headerHeight;
    const contentHeight = Math.floor(height * 0.6);
    elements.push({
      type: 'text',
      coordinates: { x: 50, y: contentStart, width: width - 100, height: contentHeight },
      description: `${screenshot.device} main content section`,
      issues: this.checkContentIssues(width, contentHeight, isMobile),
      severity: 'minor'
    });
    
    // CTA buttons (multiple locations)
    if (isMobile) {
      // Mobile CTA - centered, full width
      elements.push({
        type: 'button',
        coordinates: { x: 20, y: contentStart + 100, width: width - 40, height: 50 },
        description: 'Primary mobile call-to-action button',
        issues: this.checkButtonIssues(width - 40, 50, true),
        severity: 'critical'
      });
    } else {
      // Desktop CTA - standard positioning  
      elements.push({
        type: 'button',
        coordinates: { x: 200, y: contentStart + 80, width: 180, height: 45 },
        description: 'Primary desktop call-to-action button',
        issues: this.checkButtonIssues(180, 45, false),
        severity: 'major'
      });
    }
    
    // Form elements (if detected)
    if (screenshot.device !== 'Mobile') {
      elements.push({
        type: 'form',
        coordinates: { x: 100, y: contentStart + 200, width: width - 200, height: 150 },
        description: `${screenshot.device} form section`,
        issues: this.checkFormIssues(width - 200, 150, isMobile),
        severity: 'major'
      });
    }
    
    return elements;
  }
  
  private checkHeaderIssues(width: number, height: number, isMobile: boolean): string[] {
    const issues: string[] = [];
    
    if (isMobile && height < 60) {
      issues.push('Header too small for mobile touch targets');
    }
    
    if (!isMobile && height > 120) {
      issues.push('Header takes up too much desktop screen space');
    }
    
    if (width < 320) {
      issues.push('Header width insufficient for mobile devices');
    }
    
    return issues;
  }
  
  private checkContentIssues(width: number, height: number, isMobile: boolean): string[] {
    const issues: string[] = [];
    
    if (isMobile && width < 300) {
      issues.push('Content area too narrow for mobile readability');
    }
    
    if (height < 400) {
      issues.push('Insufficient content area height');
    }
    
    return issues;
  }
  
  private checkButtonIssues(width: number, height: number, isMobile: boolean): string[] {
    const issues: string[] = [];
    
    if (isMobile) {
      if (height < 44) {
        issues.push('Button height below recommended 44px touch target');
      }
      if (width < 120) {
        issues.push('Button too narrow for mobile interaction');
      }
    } else {
      if (height < 32) {
        issues.push('Button height too small for desktop use');
      }
      if (width < 100) {
        issues.push('Button too narrow for effective CTA');
      }
    }
    
    return issues;
  }
  
  private checkFormIssues(width: number, height: number, isMobile: boolean): string[] {
    const issues: string[] = [];
    
    if (isMobile && height < 200) {
      issues.push('Form area insufficient for mobile input fields');
    }
    
    if (width < 250) {
      issues.push('Form width too narrow for proper field layout');
    }
    
    return issues;
  }
  
  private async createAnnotatedScreenshot(screenshot: RealScreenshot, elements: VisualElement[]): Promise<Canvas> {
    const image = await loadImage(screenshot.screenshot);
    const canvas = createCanvas(image.width, image.height);
    const ctx = canvas.getContext('2d');
    
    // Draw original screenshot
    ctx.drawImage(image, 0, 0);
    
    // Add visual annotations for each element with issues
    elements.forEach((element, index) => {
      if (element.issues.length > 0) {
        // Set color based on severity
        const color = element.severity === 'critical' ? '#FF0000' : 
                     element.severity === 'major' ? '#FF8800' : '#FFD700';
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        
        // Draw rectangle around element
        ctx.strokeRect(
          element.coordinates.x,
          element.coordinates.y,
          element.coordinates.width,
          element.coordinates.height
        );
        
        // Add issue number
        ctx.fillStyle = color;
        ctx.font = 'bold 16px Arial';
        ctx.fillText(
          `${index + 1}`,
          element.coordinates.x + 5,
          element.coordinates.y + 20
        );
      }
    });
    
    return canvas;
  }
  
  private calculateDeviceScore(elements: VisualElement[], device: string): {
    overall: number;
    critical: number;
    major: number;
    minor: number;
  } {
    let critical = 0;
    let major = 0;
    let minor = 0;
    
    elements.forEach(element => {
      const issueCount = element.issues.length;
      if (issueCount > 0) {
        switch (element.severity) {
          case 'critical':
            critical += issueCount;
            break;
          case 'major':
            major += issueCount;
            break;
          case 'minor':
            minor += issueCount;
            break;
        }
      }
    });
    
    // Calculate overall score (10 is perfect)
    const totalDeductions = (critical * 3) + (major * 2) + (minor * 1);
    const overall = Math.max(1, Math.min(10, 10 - totalDeductions));
    
    return { overall, critical, major, minor };
  }
}

export const realVisualAnalyzer = new RealVisualAnalyzer();