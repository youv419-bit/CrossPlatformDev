import fetch from 'node-fetch';
import * as htmlParser from 'node-html-parser';
import { PDPCriteria, PageAnalysis, PDPAuditResults } from '@shared/schema';
import { pageDiscoveryService, DiscoveredPage } from './page-discovery-service';
import { 
  PageType,
  CriterionDefinition,
  getCriteriaForPageType, 
  getPageTypeLabel,
  calculateH1Score,
  PDP_CRITERIA as TYPE_SPECIFIC_PDP_CRITERIA,
  HOMEPAGE_CRITERIA,
  COLLECTION_CRITERIA,
  OTHER_PAGE_CRITERIA
} from './page-type-criteria';

export class PDPAuditEngine {
  
  // Define the 20 PDP criteria based on the provided specification
  private readonly PDP_CRITERIA = [
    {
      id: 'clear-product-title',
      name: 'Clear product title',
      description: '<h1> exists, 25–70 chars, includes brand or key model/keyword.',
      detectMethod: "document.querySelector('h1')?.innerText.length",
      weight: 6
    },
    {
      id: 'visible-price',
      name: 'Visible price (and currency)',
      description: 'Price visible above the fold; currency symbol or ISO (€, $, GBP, USD).',
      detectMethod: "[itemprop=\"price\"], [data-price], .price, .product-price innerText matches /\\p{Sc}|USD|EUR|GBP/i",
      weight: 6
    },
    {
      id: 'savings-shown',
      name: 'Savings shown (compare-at)',
      description: 'Shows previous price and/or % off when discounted.',
      detectMethod: 'presence of compare-at text or two prices; compute % from numbers.',
      weight: 3
    },
    {
      id: 'primary-cta',
      name: 'Primary CTA prominent and above the fold',
      description: 'One clear "Add to cart/Buy" button in viewport on load.',
      detectMethod: 'button:contains("Add to cart"), [name="add"], getBoundingClientRect().top <= window.innerHeight',
      weight: 7
    },
    {
      id: 'variant-selection',
      name: 'Variant selection (if variants exist)',
      description: 'Options (size/color/etc.) present, labeled, required before add.',
      detectMethod: '.variant, select[name*="variant"], [data-variant] && not hidden.',
      weight: 4
    },
    {
      id: 'media-gallery',
      name: 'High-quality media gallery',
      description: '≥4 images ≥1200px on longest side; zoom; optional video/360.',
      detectMethod: 'count images in gallery; check naturalWidth via JS; look for <video> or "360".',
      weight: 6
    },
    {
      id: 'social-proof',
      name: 'Social proof (ratings + count)',
      description: 'Aggregate rating (≥3.5/5) and review count shown.',
      detectMethod: 'JSON-LD aggregateRating or visible stars + number (reviews?|ratings?) \\d+.',
      weight: 6
    },
    {
      id: 'review-content',
      name: 'Review content block',
      description: 'At least 5 text reviews, filter/sort available.',
      detectMethod: '.review nodes with text length > 100 chars; filter controls present.',
      weight: 3
    },
    {
      id: 'shipping-info',
      name: 'Shipping cost & ETA near CTA',
      description: 'Plain-language promise (e.g., "Delivers Wed, Sep 10") and cost/free.',
      detectMethod: 'keywords ship, delivery, Arrives, ETA near CTA container.',
      weight: 6
    },
    {
      id: 'returns-guarantee',
      name: 'Returns/guarantee near CTA',
      description: '"Free returns 30–90 days" or guarantee shown above the fold or near CTA.',
      detectMethod: 'regex for return|guarantee|warranty within 600px of CTA.',
      weight: 5
    },
    {
      id: 'payment-trust',
      name: 'Payment trust (icons/BNPL)',
      description: 'Shows cards/PayPal/Apple/Google Pay; BNPL if available.',
      detectMethod: 'find logos or text PayPal|Apple Pay|Klarna|Afterpay|Affirm.',
      weight: 3
    },
    {
      id: 'benefits-bullets',
      name: 'Benefits bullets (not just features)',
      description: '3–7 bullets mapping features → outcomes ("so you can…").',
      detectMethod: 'bullet list near top with verbs like "improves, helps, reduces".',
      weight: 4
    },
    {
      id: 'detailed-specs',
      name: 'Detailed specs/description depth',
      description: '≥200 words of descriptive copy or specs table/accordion.',
      detectMethod: 'word count of .product-description or presence of table/accordion.',
      weight: 4
    },
    {
      id: 'size-guide',
      name: 'Fit/size guide or dimensions (contextual)',
      description: 'Apparel → size guide link; Hard goods → dimensions/weight.',
      detectMethod: 'Size Guide|Sizing|Dimensions|cm|inch link/table.',
      weight: 3
    },
    {
      id: 'faqs-block',
      name: 'FAQs block',
      description: '≥5 FAQ items with collapsible answers.',
      detectMethod: 'details/summary or .faq-item count ≥5.',
      weight: 3
    },
    {
      id: 'sticky-cta',
      name: 'Sticky Add-to-Cart on scroll (esp. mobile)',
      description: 'Sticky bar or floating CTA appears after scroll.',
      detectMethod: 'element with position: sticky/fixed and CTA inside when scrollY>300.',
      weight: 3
    },
    {
      id: 'cross-sell',
      name: 'Cross-sell/upsell widgets',
      description: '"Frequently bought together" / "Complete the set" / bundles.',
      detectMethod: 'sections with those headings; product cards with add buttons.',
      weight: 2
    },
    {
      id: 'structured-data',
      name: 'Structured data (Product)',
      description: 'Valid JSON-LD Product with name, image, offers.price, availability, and aggregateRating if reviews exist.',
      detectMethod: 'parse <script type="application/ld+json"> for @type:"Product".',
      weight: 5
    },
    {
      id: 'performance',
      name: 'Performance basics (Core Web Vitals)',
      description: 'LCP < 2.5s, CLS < 0.1, TBT < 300ms (lab).',
      detectMethod: 'run Lighthouse/PSI API or local Lighthouse; store metrics.',
      weight: 6
    },
    {
      id: 'accessibility',
      name: 'Accessibility basics',
      description: 'Alt text on main images; CTA has accessible name; color contrast ≥ 4.5:1 for text.',
      detectMethod: 'img[alt=""] count; aria-label/innerText on CTA; contrast via computed colors.',
      weight: 4
    }
  ];

  private async fetchPageHTML(url: string): Promise<string> {
    console.log(`🔍 Fetching HTML for analysis: ${url}`);
    
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        },
        redirect: 'follow',
        timeout: 10000
      } as any);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.text();
    } catch (error) {
      console.error(`❌ Failed to fetch HTML for ${url}:`, error);
      throw error;
    }
  }

  private evaluateCriterion(document: any, criterion: any, pageType: 'homepage' | 'product'): PDPCriteria {
    const findings: string[] = [];
    const recommendations: string[] = [];
    let status: 'pass' | 'fail' | 'partial' = 'fail';
    let score = 0;

    try {
      switch (criterion.id) {
        case 'clear-product-title':
          const h1 = document.querySelector('h1');
          if (h1) {
            // Get text content properly - node-html-parser uses textContent or innerText
            const title = (h1.textContent || h1.innerText || h1.text || '').trim();
            const length = title.length;
            
            if (length >= 25 && length <= 70) {
              status = 'pass';
              score = 100;
              findings.push(`Product title found: "${title}" (${length} characters)`);
            } else if (h1) {
              status = 'partial';
              score = 50;
              findings.push(`H1 exists but length is ${length} characters (should be 25-70)`);
              recommendations.push('Adjust title length to be between 25-70 characters');
            }
          } else {
            findings.push('No H1 title found on page');
            recommendations.push('Add a clear H1 product title between 25-70 characters');
          }
          break;

        case 'visible-price':
          const priceSelectors = ['[itemprop="price"]', '[data-price]', '.price', '.product-price'];
          let priceFound = false;
          
          for (const selector of priceSelectors) {
            const priceEl = document.querySelector(selector);
            if (priceEl) {
              const priceText = priceEl.text || priceEl.getAttribute('content') || '';
              if (/[\$€£¥]|USD|EUR|GBP|JPY/i.test(priceText)) {
                status = 'pass';
                score = 100;
                findings.push(`Price found: "${priceText}"`);
                priceFound = true;
                break;
              }
            }
          }
          
          if (!priceFound) {
            findings.push('No clear price with currency symbol found');
            recommendations.push('Display price prominently with currency symbol (€, $, GBP, USD)');
          }
          break;

        case 'savings-shown':
          const compareAtSelectors = ['.compare-at', '.was-price', '.original-price', '.sale-price'];
          const discountSelectors = ['.discount', '.save', '.off'];
          
          let savingsFound = false;
          for (const selector of [...compareAtSelectors, ...discountSelectors]) {
            if (document.querySelector(selector)) {
              status = 'pass';
              score = 100;
              findings.push('Savings/discount information displayed');
              savingsFound = true;
              break;
            }
          }
          
          if (!savingsFound && pageType === 'product') {
            findings.push('No savings or discount information shown');
            recommendations.push('Show original price and discount percentage when product is on sale');
          } else if (pageType === 'homepage') {
            status = 'partial';
            score = 70;
            findings.push('Homepage - savings would be shown on product pages');
          }
          break;

        case 'primary-cta':
          const ctaSelectors = [
            'button[name*="add"]', 
            '[data-add-to-cart]', 
            '.add-to-cart', 
            'button:contains("Add to cart")',
            'button:contains("Buy")',
            'button:contains("Purchase")'
          ];
          
          let ctaFound = false;
          for (const selector of ctaSelectors) {
            const ctaEl = document.querySelector(selector);
            if (ctaEl) {
              status = 'pass';
              score = 100;
              findings.push('Primary CTA button found');
              ctaFound = true;
              break;
            }
          }
          
          if (!ctaFound) {
            findings.push('No clear "Add to cart" or "Buy" button found');
            recommendations.push('Add a prominent "Add to cart" or "Buy now" button above the fold');
          }
          break;

        case 'variant-selection':
          const variantSelectors = ['.variant', 'select[name*="variant"]', '[data-variant]', '.product-options'];
          
          let variantsFound = false;
          for (const selector of variantSelectors) {
            if (document.querySelector(selector)) {
              status = 'pass';
              score = 100;
              findings.push('Product variant options found');
              variantsFound = true;
              break;
            }
          }
          
          if (!variantsFound && pageType === 'product') {
            status = 'partial';
            score = 50;
            findings.push('No variant selection found - may not be needed for this product');
            recommendations.push('If product has variants (size, color), add selection options');
          } else if (pageType === 'homepage') {
            status = 'partial';
            score = 70;
            findings.push('Homepage - variant selection would be on product pages');
          }
          break;

        case 'media-gallery':
          const productImages = document.querySelectorAll('.product-image, .gallery img, [data-product-image], .product__media img, [data-media] img, .product-gallery img');
          
          if (productImages.length >= 4) {
            status = 'pass';
            score = 100;
            findings.push(`${productImages.length} product images found`);
          } else if (productImages.length >= 2) {
            status = 'partial';
            score = 60;
            findings.push(`${productImages.length} product images found (recommend 4+)`);
            recommendations.push('Add more product images (at least 4 high-quality images)');
          } else {
            // Don't report total page images, report actual product gallery count
            findings.push(`Only ${productImages.length} product gallery images found`);
            recommendations.push('Add a gallery with at least 4 high-quality product images');
          }
          break;

        case 'social-proof':
          const ratingSelectors = ['.rating', '.stars', '[data-rating]', '.review-rating', '[class*="star"]', '[class*="rating"]'];
          const reviewCountSelectors = ['.review-count', '.reviews-count', '[data-review-count]', '[class*="review"]'];
          
          let ratingFound = false;
          let reviewCountFound = false;
          
          // Check for rating elements
          for (const selector of ratingSelectors) {
            if (document.querySelector(selector)) {
              ratingFound = true;
              break;
            }
          }
          
          // Check for review count elements
          for (const selector of reviewCountSelectors) {
            if (document.querySelector(selector)) {
              reviewCountFound = true;
              break;
            }
          }
          
          // Also check page text for rating patterns (e.g., "4.5 stars", "5 Sterne", "★★★★★")
          const pageText = document.textContent || document.innerText || '';
          if (!ratingFound && (/\d+[.,]\d*\s*(stars?|stern[e]?|★)/i.test(pageText) || /★{3,5}/.test(pageText))) {
            ratingFound = true;
          }
          
          // Check for review count patterns (e.g., "1,234 reviews", "148.734 Bewertungen")
          if (!reviewCountFound && /[\d.,]+\s*(reviews?|bewertungen?|ratings?)/i.test(pageText)) {
            reviewCountFound = true;
          }
          
          if (ratingFound && reviewCountFound) {
            status = 'pass';
            score = 100;
            findings.push('Rating and review count displayed');
          } else if (ratingFound || reviewCountFound) {
            status = 'partial';
            score = 50;
            findings.push('Partial social proof found');
            recommendations.push('Display both star rating and review count for better social proof');
          } else {
            findings.push('No rating or review count found');
            recommendations.push('Add star ratings and review count to build trust');
          }
          break;

        case 'structured-data':
          const jsonLdScripts = document.querySelectorAll('script[type="application/ld+json"]');
          let productStructuredData = false;
          
          jsonLdScripts.forEach((script: any) => {
            try {
              const data = JSON.parse(script.innerHTML);
              if (data['@type'] === 'Product' || (Array.isArray(data) && data.some((item: any) => item['@type'] === 'Product'))) {
                productStructuredData = true;
              }
            } catch (e) {
              // Invalid JSON, skip
            }
          });
          
          if (productStructuredData) {
            status = 'pass';
            score = 100;
            findings.push('Product structured data (JSON-LD) found');
          } else {
            findings.push('No Product structured data found');
            recommendations.push('Add JSON-LD structured data for better search engine visibility');
          }
          break;

        default:
          // For criteria not yet implemented, provide basic status
          if (pageType === 'product') {
            status = 'partial';
            score = 50;
            findings.push(`${criterion.name} - Manual review needed`);
            recommendations.push(`Check ${criterion.description}`);
          } else {
            status = 'partial';
            score = 70;
            findings.push(`${criterion.name} - Would be evaluated on product page`);
          }
      }
    } catch (error) {
      console.error(`Error evaluating criterion ${criterion.id}:`, error);
      findings.push('Error during evaluation');
      recommendations.push('Manual review required');
    }

    return {
      id: criterion.id,
      name: criterion.name,
      description: criterion.description,
      weight: criterion.weight,
      status,
      score,
      findings,
      recommendations,
      detectMethod: criterion.detectMethod
    };
  }

  /**
   * Evaluate criteria based on page type - uses appropriate evaluation logic for each criterion
   */
  private evaluateCriterionByType(document: any, criterion: CriterionDefinition, pageType: PageType): PDPCriteria {
    const findings: string[] = [];
    const recommendations: string[] = [];
    let status: 'pass' | 'fail' | 'partial' = 'fail';
    let score = 0;

    try {
      switch (criterion.id) {
        // Common criteria across page types
        case 'clear-product-title':
        case 'page-title':
        case 'category-title':
        case 'value-proposition': {
          const h1 = document.querySelector('h1');
          if (h1) {
            const title = (h1.textContent || h1.innerText || h1.text || '').trim();
            const length = title.length;
            const h1Score = calculateH1Score(length);
            status = h1Score.status;
            score = h1Score.score;
            findings.push(`H1 found: "${title.substring(0, 50)}${title.length > 50 ? '...' : ''}" (${length} chars) - ${h1Score.message}`);
            if (status !== 'pass') {
              recommendations.push('Optimize H1 length to 25-70 characters for best results');
            }
          } else {
            findings.push('No H1 heading found on page');
            recommendations.push('Add a clear H1 heading between 25-70 characters');
          }
          break;
        }

        case 'visible-price': {
          const priceSelectors = ['[itemprop="price"]', '[data-price]', '.price', '.product-price', '.money'];
          let priceFound = false;
          for (const selector of priceSelectors) {
            const priceEl = document.querySelector(selector);
            if (priceEl) {
              const priceText = priceEl.text || priceEl.getAttribute('content') || '';
              if (/[\$€£¥]|USD|EUR|GBP|JPY/i.test(priceText)) {
                status = 'pass';
                score = 100;
                findings.push(`Price found: "${priceText.trim().substring(0, 30)}"`);
                priceFound = true;
                break;
              }
            }
          }
          if (!priceFound) {
            findings.push('No visible price with currency symbol found');
            recommendations.push('Display price prominently with currency symbol');
          }
          break;
        }

        case 'primary-cta':
        case 'hero-cta': {
          const ctaSelectors = [
            'button[type="submit"]',
            'button:contains("Add")',
            '.add-to-cart',
            '[data-add-to-cart]',
            'button.cta',
            '.cta-button',
            'a.btn-primary',
            'a.button--primary'
          ];
          let ctaFound = false;
          for (const selector of ctaSelectors) {
            try {
              const cta = document.querySelector(selector);
              if (cta) {
                const text = (cta.text || cta.getAttribute('aria-label') || '').trim();
                status = 'pass';
                score = 100;
                findings.push(`Primary CTA found: "${text.substring(0, 30)}"`);
                ctaFound = true;
                break;
              }
            } catch (e) {}
          }
          if (!ctaFound) {
            const allButtons = document.querySelectorAll('button, .btn, [class*="button"]');
            if (allButtons.length > 0) {
              status = 'partial';
              score = 50;
              findings.push(`Found ${allButtons.length} buttons, but no clear primary CTA identified`);
              recommendations.push('Make primary CTA more prominent with clear action text');
            } else {
              findings.push('No clear call-to-action button found');
              recommendations.push('Add a prominent CTA button above the fold');
            }
          }
          break;
        }

        case 'mobile-optimization': {
          const viewport = document.querySelector('meta[name="viewport"]');
          const hasViewport = !!viewport;
          const touchIcons = document.querySelectorAll('link[rel*="apple-touch-icon"]');
          
          if (hasViewport) {
            status = 'pass';
            score = 85;
            findings.push('Mobile viewport meta tag present');
            if (touchIcons.length > 0) {
              score = 100;
              findings.push('Apple touch icons configured');
            }
          } else {
            findings.push('No viewport meta tag found');
            recommendations.push('Add viewport meta tag for mobile optimization');
          }
          break;
        }

        case 'trust-signals':
        case 'trust-badges': {
          const trustKeywords = ['secure', 'trusted', 'guarantee', 'certified', 'verified', 'ssl', 'safe'];
          const pageText = document.text?.toLowerCase() || '';
          const trustMatches = trustKeywords.filter(kw => pageText.includes(kw));
          
          const trustSelectors = ['.trust-badge', '.trust-seal', '[class*="trust"]', '[class*="secure"]'];
          let trustElements = 0;
          for (const selector of trustSelectors) {
            trustElements += document.querySelectorAll(selector).length;
          }
          
          if (trustMatches.length >= 2 || trustElements > 0) {
            status = 'pass';
            score = 85;
            findings.push(`Trust signals found: ${trustMatches.join(', ')}`);
          } else if (trustMatches.length === 1) {
            status = 'partial';
            score = 50;
            findings.push('Limited trust signals found');
            recommendations.push('Add more trust badges, certifications, or security indicators');
          } else {
            findings.push('No clear trust signals found');
            recommendations.push('Add trust badges, security seals, or guarantee messaging');
          }
          break;
        }

        case 'social-proof':
        case 'social-proof-home': {
          const ratingSelectors = ['.rating', '[class*="star"]', '[class*="review"]', '[itemprop="ratingValue"]'];
          let socialProofFound = false;
          
          for (const selector of ratingSelectors) {
            if (document.querySelector(selector)) {
              status = 'pass';
              score = 85;
              findings.push('Rating/review elements found on page');
              socialProofFound = true;
              break;
            }
          }
          
          if (!socialProofFound) {
            const pageText = document.text?.toLowerCase() || '';
            if (pageText.includes('review') || pageText.includes('testimonial')) {
              status = 'partial';
              score = 50;
              findings.push('Some social proof text found');
            } else {
              findings.push('No ratings or reviews visible');
              recommendations.push('Add customer reviews, ratings, or testimonials');
            }
          }
          break;
        }

        case 'navigation': {
          const nav = document.querySelector('nav, [role="navigation"], .nav, .navigation, header');
          const menuLinks = document.querySelectorAll('nav a, .nav a, header a');
          
          if (nav && menuLinks.length >= 3) {
            status = 'pass';
            score = 100;
            findings.push(`Navigation found with ${menuLinks.length} links`);
          } else if (nav || menuLinks.length > 0) {
            status = 'partial';
            score = 60;
            findings.push('Basic navigation present');
            recommendations.push('Improve navigation with clear category structure');
          } else {
            findings.push('No clear navigation found');
            recommendations.push('Add a visible navigation menu');
          }
          break;
        }

        case 'search-functionality': {
          const searchSelectors = ['input[type="search"]', '[name="search"]', '[name="q"]', '.search-input', '#search'];
          let searchFound = false;
          
          for (const selector of searchSelectors) {
            if (document.querySelector(selector)) {
              status = 'pass';
              score = 100;
              findings.push('Search functionality found');
              searchFound = true;
              break;
            }
          }
          
          if (!searchFound) {
            findings.push('No search input found');
            recommendations.push('Add a visible search bar for product discovery');
          }
          break;
        }

        case 'page-speed':
        case 'loading-experience': {
          status = 'partial';
          score = 70;
          findings.push('Page speed requires runtime analysis (Lighthouse/WebPageTest)');
          recommendations.push('Run Lighthouse audit for detailed performance metrics');
          break;
        }

        default: {
          status = 'partial';
          score = 50;
          findings.push(`${criterion.name} - requires manual review or additional analysis`);
          recommendations.push(`Verify ${criterion.name.toLowerCase()} meets best practices`);
        }
      }
    } catch (error) {
      console.error(`Error evaluating criterion ${criterion.id}:`, error);
      findings.push('Error during evaluation');
      recommendations.push('Manual review required');
    }

    return {
      id: criterion.id,
      name: criterion.name,
      description: criterion.description,
      weight: criterion.weight,
      status,
      score,
      findings,
      recommendations,
      detectMethod: criterion.detectMethod || 'Technical analysis'
    };
  }

  private async analyzePage(page: DiscoveredPage): Promise<PageAnalysis> {
    const pageTypeLabel = getPageTypeLabel(page.type);
    const pageCriteria = getCriteriaForPageType(page.type);
    console.log(`🔍 Analyzing ${pageTypeLabel}: ${page.url} (${pageCriteria.length} criteria)`);
    
    if (!page.isAccessible) {
      // Create placeholder analysis for inaccessible pages using page-specific criteria
      const placeholderCriteria = pageCriteria.map(criterion => ({
        id: criterion.id,
        name: criterion.name,
        description: criterion.description,
        weight: criterion.weight,
        status: 'fail' as const,
        score: 0,
        findings: ['Page not accessible for analysis'],
        recommendations: ['Ensure page is accessible and functional'],
        detectMethod: criterion.detectMethod || 'Technical analysis'
      }));

      return {
        pageType: pageTypeLabel,
        pageUrl: page.url,
        pageTitle: page.title,
        criteria: placeholderCriteria,
        pageScore: 0
      };
    }

    try {
      const html = await this.fetchPageHTML(page.url);
      const document = htmlParser.parse(html);
      
      // Evaluate each criterion against this page using page-specific criteria
      const criteria = pageCriteria.map(criterion => 
        this.evaluateCriterionByType(document, criterion, page.type)
      );
      
      // Calculate weighted page score
      const totalWeightedScore = criteria.reduce((sum, criterion) => 
        sum + (criterion.score * criterion.weight), 0
      );
      const maxPossibleWeightedScore = criteria.reduce((sum, criterion) => 
        sum + (100 * criterion.weight), 0
      );
      const pageScore = Math.round((totalWeightedScore / maxPossibleWeightedScore) * 100);

      console.log(`✅ ${pageTypeLabel} analysis complete. Score: ${pageScore}%`);

      return {
        pageType: pageTypeLabel,
        pageUrl: page.url,
        pageTitle: page.title,
        criteria,
        pageScore
      };
    } catch (error) {
      console.error(`❌ Failed to analyze ${pageTypeLabel}:`, error);
      throw error;
    }
  }

  async generatePDPAudit(websiteUrl: string, businessContext?: string): Promise<PDPAuditResults> {
    console.log(`🚀 Starting PDP audit for: ${websiteUrl}`);
    
    try {
      // 1. Discover pages (homepage + product page)
      const discoveredPages = await pageDiscoveryService.discoverPages(websiteUrl);
      
      // 2. Analyze each discovered page
      const pageAnalyses: PageAnalysis[] = [];
      for (const page of discoveredPages) {
        const analysis = await this.analyzePage(page);
        pageAnalyses.push(analysis);
      }
      
      // 3. Calculate overall audit scores
      const totalWeightedScore = pageAnalyses.reduce((sum, page) => {
        return sum + page.criteria.reduce((pageSum, criterion) => 
          pageSum + (criterion.score * criterion.weight), 0
        );
      }, 0);
      
      const maxPossibleScore = pageAnalyses.reduce((sum, page) => {
        return sum + page.criteria.reduce((pageSum, criterion) => 
          pageSum + (100 * criterion.weight), 0
        );
      }, 0);
      
      const overallScore = Math.round((totalWeightedScore / maxPossibleScore) * 100);
      
      // 4. Identify top issues across all pages
      const allCriteria = pageAnalyses.flatMap(page => 
        page.criteria.map(criterion => ({ ...criterion, pageType: page.pageType, pageUrl: page.pageUrl }))
      );
      
      const failedCriteria = allCriteria
        .filter(criterion => criterion.status === 'fail')
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 5);
      
      const topIssues = failedCriteria.map(criterion => ({
        criterion: criterion.name,
        impact: criterion.weight >= 6 ? 'high' as const : criterion.weight >= 4 ? 'medium' as const : 'low' as const,
        description: `${criterion.pageType} page: ${criterion.findings[0] || 'Issue identified'}`,
        recommendation: criterion.recommendations[0] || 'Manual review needed'
      }));
      
      // 5. Generate executive summary
      const accessiblePages = pageAnalyses.filter(page => 
        page.criteria.some(criterion => criterion.status !== 'fail' || criterion.findings[0] !== 'Page not accessible for analysis')
      );
      
      const executiveSummary = `PDP audit completed for ${accessiblePages.length} pages with an overall score of ${overallScore}%. ` +
        `Key areas for improvement include ${topIssues.slice(0, 3).map(issue => issue.criterion.toLowerCase()).join(', ')}. ` +
        `Focus on high-impact criteria to improve conversion rates.`;

      console.log(`✅ PDP audit complete. Overall score: ${overallScore}%`);

      return {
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
      
    } catch (error) {
      console.error(`❌ PDP audit failed for ${websiteUrl}:`, error);
      throw new Error(`PDP audit failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export const pdpAuditEngine = new PDPAuditEngine();