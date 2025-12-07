import fetch from 'node-fetch';
import * as htmlParser from 'node-html-parser';
import { detectPageType, PageType } from './page-type-criteria';

export interface DiscoveredPage {
  url: string;
  type: PageType;
  title: string;
  isAccessible: boolean;
}

export class PageDiscoveryService {
  
  private async fetchPageWithRedirects(url: string): Promise<{ html: string; finalUrl: string; status: number }> {
    console.log(`🔍 Fetching page: ${url}`);
    
    try {
      // Ensure URL has protocol
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1'
        },
        redirect: 'follow',
        timeout: 10000
      } as any);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const html = await response.text();
      return {
        html,
        finalUrl: response.url,
        status: response.status
      };
    } catch (error) {
      console.error(`❌ Failed to fetch ${url}:`, error);
      throw error;
    }
  }

  private extractProductLinks(html: string, baseUrl: string): string[] {
    const document = htmlParser.parse(html);
    const productLinks: string[] = [];

    // Common product page patterns
    const productSelectors = [
      'a[href*="/product"]',
      'a[href*="/products/"]', 
      'a[href*="/item"]',
      'a[href*="/shop/"]',
      'a[href*="/buy"]',
      'a[href*="/p/"]',
      'a[data-product-id]',
      '.product-card a',
      '.product-item a',
      '.product-link',
      '[class*="product"] a[href]'
    ];

    productSelectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(el => {
        const href = el.getAttribute('href');
        if (href) {
          let fullUrl = href;
          if (href.startsWith('/')) {
            const baseUrlObj = new URL(baseUrl);
            fullUrl = `${baseUrlObj.protocol}//${baseUrlObj.host}${href}`;
          } else if (!href.startsWith('http')) {
            const baseUrlObj = new URL(baseUrl);
            fullUrl = `${baseUrlObj.protocol}//${baseUrlObj.host}/${href}`;
          }
          
          // Avoid duplicates and ensure it looks like a product page
          if (!productLinks.includes(fullUrl) && this.looksLikeProductPage(href)) {
            productLinks.push(fullUrl);
          }
        }
      });
    });

    return productLinks.slice(0, 10); // Limit to first 10 found
  }

  private looksLikeProductPage(href: string): boolean {
    const productPatterns = [
      /\/product[\/-]/i,
      /\/products\/[^\/]+$/i,
      /\/item[\/-]/i,
      /\/p\/[^\/]+$/i,
      /\/shop\/[^\/]+$/i,
      /\/buy[\/-]/i
    ];

    return productPatterns.some(pattern => pattern.test(href));
  }

  private async findProductPageFromLinks(productLinks: string[]): Promise<DiscoveredPage | null> {
    console.log(`🔍 Testing ${productLinks.length} potential product pages...`);
    
    for (const link of productLinks) {
      try {
        const { html, finalUrl } = await this.fetchPageWithRedirects(link);
        const document = htmlParser.parse(html);
        
        // Check if this looks like a product page by looking for product-specific elements
        const productIndicators = [
          document.querySelector('h1'), // Should have a main heading
          document.querySelector('[data-price], .price, [itemprop="price"]'), // Should have price
          document.querySelector('button[name*="add"], [data-add-to-cart], .add-to-cart'), // Should have add to cart
          document.querySelector('[data-product], .product-details, #product') // Product-specific containers
        ];

        const productScore = productIndicators.filter(Boolean).length;
        
        if (productScore >= 2) { // At least 2 product indicators
          const title = document.querySelector('title')?.text?.trim() || 
                       document.querySelector('h1')?.text?.trim() || 
                       'Product Page';
          
          const detectedType = detectPageType(finalUrl);
          console.log(`✅ Found product page: ${finalUrl} (score: ${productScore}, type: ${detectedType})`);
          return {
            url: finalUrl,
            type: detectedType === 'HOMEPAGE' ? 'PDP' : detectedType,
            title,
            isAccessible: true
          };
        }
      } catch (error) {
        console.log(`❌ Failed to check product page: ${link}`);
        continue;
      }
    }

    return null;
  }

  async discoverPages(websiteUrl: string): Promise<DiscoveredPage[]> {
    console.log(`🚀 Starting page discovery for: ${websiteUrl}`);
    const discoveredPages: DiscoveredPage[] = [];

    try {
      // 1. Discover and analyze homepage
      const { html: homeHtml, finalUrl: homeUrl } = await this.fetchPageWithRedirects(websiteUrl);
      const homeDocument = htmlParser.parse(homeHtml);
      const homeTitle = homeDocument.querySelector('title')?.text?.trim() || 'Homepage';
      
      const homePageType = detectPageType(homeUrl);
      discoveredPages.push({
        url: homeUrl,
        type: homePageType,
        title: homeTitle,
        isAccessible: true
      });

      console.log(`✅ Homepage discovered: ${homeUrl}`);

      // 2. Find product links from homepage
      const productLinks = this.extractProductLinks(homeHtml, homeUrl);
      console.log(`🔍 Found ${productLinks.length} potential product links`);

      // 3. Test product links to find a valid product page
      const productPage = await this.findProductPageFromLinks(productLinks);
      
      if (productPage) {
        discoveredPages.push(productPage);
      } else {
        // If no product page found, create a placeholder indicating the issue
        discoveredPages.push({
          url: websiteUrl + '/products',
          type: 'PDP',
          title: 'No Product Page Found',
          isAccessible: false
        });
        console.log(`⚠️ No accessible product page found for ${websiteUrl}`);
      }

    } catch (error) {
      console.error(`❌ Page discovery failed for ${websiteUrl}:`, error);
      throw new Error(`Failed to discover pages: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    console.log(`✅ Page discovery complete. Found ${discoveredPages.length} pages`);
    return discoveredPages;
  }
}

export const pageDiscoveryService = new PageDiscoveryService();