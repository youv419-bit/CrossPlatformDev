export type PageType = 'PDP' | 'HOMEPAGE' | 'COLLECTION' | 'OTHER';

export interface CriterionDefinition {
  id: string;
  name: string;
  description: string;
  weight: number;
  detectMethod?: string;
}

export function detectPageType(url: string): PageType {
  try {
    const parsedUrl = new URL(url);
    const pathname = parsedUrl.pathname.toLowerCase();
    const hostname = parsedUrl.hostname.toLowerCase();
    
    if (pathname === '/' || pathname === '' || pathname === '/index.html' || pathname === '/home') {
      return 'HOMEPAGE';
    }
    
    if (
      pathname.includes('/products/') ||
      pathname.includes('/product/') ||
      pathname.includes('/p/') ||
      pathname.includes('/item/') ||
      pathname.includes('/dp/') ||
      pathname.match(/\/[a-z0-9-]+\/[a-z0-9-]+-\d+/) ||
      pathname.match(/\/shop\/[^/]+\/[^/]+$/)
    ) {
      return 'PDP';
    }
    
    if (
      pathname.includes('/collections/') ||
      pathname.includes('/collection/') ||
      pathname.includes('/category/') ||
      pathname.includes('/categories/') ||
      pathname.includes('/c/') ||
      pathname.includes('/shop/') && !pathname.match(/\/shop\/[^/]+\/[^/]+$/) ||
      pathname.includes('/catalog/') ||
      pathname.includes('/browse/')
    ) {
      return 'COLLECTION';
    }
    
    return 'OTHER';
  } catch {
    return 'OTHER';
  }
}

export const PDP_CRITERIA: CriterionDefinition[] = [
  { id: 'clear-product-title', name: 'Clear product title', description: '<h1> exists, 25–70 chars, includes brand or key model/keyword.', weight: 6 },
  { id: 'visible-price', name: 'Visible price (and currency)', description: 'Price visible above the fold; currency symbol or ISO (€, $, GBP, USD).', weight: 6 },
  { id: 'savings-shown', name: 'Savings shown (compare-at)', description: 'Shows previous price and/or % off when discounted.', weight: 3 },
  { id: 'primary-cta', name: 'Primary CTA prominent and above the fold', description: 'One clear "Add to cart/Buy" button in viewport on load.', weight: 7 },
  { id: 'variant-selection', name: 'Variant selection (if variants exist)', description: 'Options (size/color/etc.) present, labeled, required before add.', weight: 4 },
  { id: 'media-gallery', name: 'High-quality media gallery', description: '≥4 images ≥1200px on longest side; zoom; optional video/360.', weight: 6 },
  { id: 'social-proof', name: 'Social proof (ratings + count)', description: 'Aggregate rating (≥3.5/5) and review count shown.', weight: 6 },
  { id: 'review-content', name: 'Review content block', description: 'At least 5 text reviews, filter/sort available.', weight: 3 },
  { id: 'shipping-info', name: 'Shipping cost & ETA near CTA', description: 'Plain-language promise (e.g., "Delivers Wed, Sep 10") and cost/free.', weight: 6 },
  { id: 'returns-guarantee', name: 'Returns/guarantee near CTA', description: 'Return policy, guarantee, or risk reversal near purchase button.', weight: 4 },
  { id: 'payment-methods', name: 'Payment methods', description: 'Show accepted payment icons/methods near CTA.', weight: 3 },
  { id: 'urgency-scarcity', name: 'Urgency & scarcity cues', description: 'Limited time/quantity indicators if genuine.', weight: 2 },
  { id: 'product-description', name: 'Product description & benefits', description: 'Clear benefit-focused copy, not just features.', weight: 5 },
  { id: 'specifications', name: 'Product specifications', description: 'Technical details, dimensions, material info.', weight: 3 },
  { id: 'related-products', name: 'Related/upsell products', description: 'Complementary items or upgrades shown.', weight: 2 },
  { id: 'mobile-optimization', name: 'Mobile-optimized experience', description: 'Touch-friendly buttons, readable text, proper scaling.', weight: 6 },
  { id: 'page-speed', name: 'Page load speed', description: 'Fast loading, optimized images, minimal blocking.', weight: 5 },
  { id: 'trust-badges', name: 'Trust badges & security', description: 'SSL indicators, company info, certifications.', weight: 4 },
  { id: 'breadcrumbs', name: 'Breadcrumb navigation', description: 'Clear path showing category > product location.', weight: 2 },
  { id: 'faq-section', name: 'FAQ or help section', description: 'Common questions answered on or near the page.', weight: 3 }
];

export const HOMEPAGE_CRITERIA: CriterionDefinition[] = [
  { id: 'value-proposition', name: 'Clear value proposition', description: 'Main headline clearly communicates what the business offers and why it matters.', weight: 7 },
  { id: 'hero-cta', name: 'Hero CTA prominent', description: 'Primary call-to-action button visible above the fold with clear action text.', weight: 7 },
  { id: 'navigation', name: 'Clear navigation structure', description: 'Main menu is easy to find, well-organized, and includes key categories.', weight: 5 },
  { id: 'trust-signals', name: 'Trust signals present', description: 'Customer testimonials, brand logos, certifications, or trust badges visible.', weight: 6 },
  { id: 'featured-products', name: 'Featured products/services', description: 'Key products or services showcased prominently on the page.', weight: 5 },
  { id: 'social-proof-home', name: 'Social proof elements', description: 'Customer reviews, ratings, testimonials, or user counts displayed.', weight: 5 },
  { id: 'search-functionality', name: 'Search functionality', description: 'Search bar is visible and easily accessible for product discovery.', weight: 4 },
  { id: 'mobile-optimization', name: 'Mobile-optimized experience', description: 'Touch-friendly buttons, readable text, proper scaling on mobile devices.', weight: 6 },
  { id: 'page-speed', name: 'Page load speed', description: 'Fast loading, optimized images, minimal blocking resources.', weight: 5 },
  { id: 'visual-hierarchy', name: 'Clear visual hierarchy', description: 'Content is organized with clear headings, sections, and scannable layout.', weight: 4 },
  { id: 'contact-info', name: 'Contact information visible', description: 'Contact details, chat widget, or support access easily found.', weight: 3 },
  { id: 'newsletter-signup', name: 'Newsletter/email capture', description: 'Email signup form present to capture leads.', weight: 2 },
  { id: 'brand-consistency', name: 'Brand consistency', description: 'Consistent colors, fonts, and visual style throughout the page.', weight: 3 },
  { id: 'loading-experience', name: 'Loading experience', description: 'No layout shifts, images load smoothly, content appears progressively.', weight: 4 }
];

export const COLLECTION_CRITERIA: CriterionDefinition[] = [
  { id: 'category-title', name: 'Clear category title', description: 'H1 clearly identifies the category/collection being viewed.', weight: 5 },
  { id: 'filtering-options', name: 'Filtering options', description: 'Faceted filters available for refining products (price, size, color, etc.).', weight: 6 },
  { id: 'sorting-options', name: 'Sorting options', description: 'Ability to sort by price, popularity, newest, rating, etc.', weight: 5 },
  { id: 'product-grid', name: 'Product grid layout', description: 'Products displayed in organized grid with consistent card sizes.', weight: 5 },
  { id: 'product-cards', name: 'Product card information', description: 'Each product card shows image, title, price, and rating/reviews.', weight: 6 },
  { id: 'pagination', name: 'Pagination or infinite scroll', description: 'Clear pagination or smooth infinite scroll for browsing more products.', weight: 4 },
  { id: 'product-count', name: 'Product count displayed', description: 'Shows total number of products in the category.', weight: 2 },
  { id: 'quick-view', name: 'Quick view option', description: 'Ability to preview product details without leaving the page.', weight: 3 },
  { id: 'add-to-cart-grid', name: 'Quick add to cart', description: 'Option to add products to cart directly from the grid.', weight: 4 },
  { id: 'breadcrumbs', name: 'Breadcrumb navigation', description: 'Clear path showing home > category hierarchy.', weight: 3 },
  { id: 'mobile-optimization', name: 'Mobile-optimized experience', description: 'Touch-friendly, proper scaling, usable filters on mobile.', weight: 6 },
  { id: 'page-speed', name: 'Page load speed', description: 'Fast loading, optimized product images, lazy loading.', weight: 5 },
  { id: 'category-description', name: 'Category description', description: 'SEO-friendly category description present.', weight: 2 },
  { id: 'no-results-handling', name: 'Empty state handling', description: 'Graceful handling when filters return no results.', weight: 2 }
];

export const OTHER_PAGE_CRITERIA: CriterionDefinition[] = [
  { id: 'page-title', name: 'Clear page title', description: 'H1 clearly identifies the page purpose.', weight: 5 },
  { id: 'content-hierarchy', name: 'Content hierarchy', description: 'Clear headings and organized content structure.', weight: 5 },
  { id: 'primary-cta', name: 'Primary call-to-action', description: 'Clear next step or action for the visitor.', weight: 6 },
  { id: 'navigation', name: 'Navigation access', description: 'Easy access to main navigation and site structure.', weight: 4 },
  { id: 'mobile-optimization', name: 'Mobile-optimized experience', description: 'Touch-friendly, readable text, proper scaling.', weight: 6 },
  { id: 'page-speed', name: 'Page load speed', description: 'Fast loading, optimized assets.', weight: 5 },
  { id: 'trust-elements', name: 'Trust elements', description: 'Contact info, about section, or credibility indicators.', weight: 4 },
  { id: 'readability', name: 'Content readability', description: 'Text is easy to read with appropriate font size and line spacing.', weight: 4 }
];

export function getCriteriaForPageType(pageType: PageType): CriterionDefinition[] {
  switch (pageType) {
    case 'PDP':
      return PDP_CRITERIA;
    case 'HOMEPAGE':
      return HOMEPAGE_CRITERIA;
    case 'COLLECTION':
      return COLLECTION_CRITERIA;
    case 'OTHER':
    default:
      return OTHER_PAGE_CRITERIA;
  }
}

export function getPageTypeLabel(pageType: PageType): string {
  switch (pageType) {
    case 'PDP':
      return 'PRODUCT PAGE ANALYSIS';
    case 'HOMEPAGE':
      return 'HOMEPAGE ANALYSIS';
    case 'COLLECTION':
      return 'COLLECTION PAGE ANALYSIS';
    case 'OTHER':
    default:
      return 'PAGE ANALYSIS';
  }
}

export function calculateH1Score(characterCount: number): { score: number; status: 'pass' | 'partial' | 'fail'; message: string } {
  if (characterCount >= 25 && characterCount <= 70) {
    return { score: 100, status: 'pass', message: `Optimal length (${characterCount} characters)` };
  }
  
  if (characterCount < 25) {
    const shortage = 25 - characterCount;
    const penalty = Math.min(shortage * 4, 60);
    const score = Math.max(40 - penalty, 10);
    return { 
      score, 
      status: score >= 40 ? 'partial' : 'fail',
      message: `Too short (${characterCount} characters) - needs ${shortage} more characters`
    };
  }
  
  if (characterCount > 70) {
    const excess = characterCount - 70;
    let score: number;
    let status: 'pass' | 'partial' | 'fail';
    
    if (excess <= 30) {
      score = 70 - excess;
      status = 'partial';
    } else if (excess <= 100) {
      score = 40 - Math.floor((excess - 30) * 0.3);
      status = 'partial';
    } else {
      score = Math.max(15 - Math.floor((excess - 100) * 0.05), 5);
      status = 'fail';
    }
    
    return { 
      score: Math.max(score, 5), 
      status,
      message: `Too long (${characterCount} characters) - ${excess} characters over limit`
    };
  }
  
  return { score: 50, status: 'partial', message: `${characterCount} characters` };
}
