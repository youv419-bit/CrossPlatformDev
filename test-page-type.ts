// Test page type detection
import { detectPageType, getCriteriaForPageType, getPageTypeLabel } from './server/services/page-type-criteria';

const testUrls = [
  { url: "https://example.com/", expected: "HOMEPAGE" },
  { url: "https://example.com/products/test-product", expected: "PDP" },
  { url: "https://example.com/collections/all", expected: "COLLECTION" },
  { url: "https://shop.com/product/item-123", expected: "PDP" },
  { url: "https://amazon.com/dp/B08N5WRWNW", expected: "PDP" },
  { url: "https://detectivedox.de/", expected: "HOMEPAGE" },
  { url: "https://detectivedox.de/products/ultimatebundle", expected: "PDP" }
];

console.log("=== PAGE TYPE DETECTION TEST ===\n");
let allPassed = true;

testUrls.forEach(({ url, expected }) => {
  const detected = detectPageType(url);
  const passed = detected === expected;
  if (!passed) allPassed = false;
  console.log("URL:", url);
  console.log("  Expected:", expected);
  console.log("  Detected:", detected);
  console.log("  Status:", passed ? "PASS" : "FAIL", "\n");
});

console.log("=== CRITERIA COUNTS BY PAGE TYPE ===\n");
const pageTypes: Array<'PDP' | 'HOMEPAGE' | 'COLLECTION' | 'OTHER'> = ['PDP', 'HOMEPAGE', 'COLLECTION', 'OTHER'];
pageTypes.forEach(pt => {
  const criteria = getCriteriaForPageType(pt);
  console.log(pt + ":", criteria.length, "criteria");
  console.log("  Label:", getPageTypeLabel(pt));
});

console.log("\n=== OVERALL RESULT:", allPassed ? "ALL TESTS PASSED" : "SOME TESTS FAILED", "===");
