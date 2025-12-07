# CRO Audit Pro - Replit.md

## Overview
CRO Audit Pro is an AI-powered web application designed to perform Conversion Rate Optimization (CRO) audits for websites. It enables users to submit a website URL, optionally with business context and screenshots, to receive comprehensive analysis reports with actionable recommendations for improving conversion rates. The project aims to provide detailed, data-driven insights to enhance website performance and drive business growth.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **UI Framework**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack Query (React Query)
- **Routing**: Wouter
- **Form Handling**: React Hook Form with Zod validation

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API supporting multipart/form-data for file uploads
- **File Handling**: Multer for screenshot uploads
- **Development Server**: Custom Vite integration for hot reloading

### Database & Storage
- **ORM**: Drizzle ORM configured for PostgreSQL
- **Database**: PostgreSQL (currently using in-memory storage for development)
- **Schema**: Structured audit data with JSON fields

### Core Features
- **Website URL Input**: Users submit URLs for analysis.
- **Business Context**: Optional field for additional business information.
- **Screenshot Upload**: Optional screenshot analysis for visual insights, including multi-device capture (Desktop, Mobile, Tablet).
- **AI-Powered Analysis**: Integration with Claude AI (claude-sonnet-4-20250514) for high-accuracy PDP audits with specialized prompts.
- **Structured Results**: Detailed audit reports with 20 PDP criteria, recommendations, and weighted scoring.
- **File Analysis**: Support for PDF, Word, and PowerPoint file content analysis.
- **Subscription System**: Three pricing tiers (FREE, PRO, AGENCY) with Stripe integration.
- **Professional Export**: Generation of PDF, Word, and PowerPoint reports with embedded data and screenshots.

### PDP Analysis Criteria (20 Criteria)
1. Product Title & Branding
2. Pricing & Value Communication  
3. Primary CTA (Add to Cart/Buy Now)
4. Product Media Gallery
5. Product Description Quality
6. Social Proof & Reviews
7. Trust Signals & Badges
8. Shipping & Delivery Info
9. Return Policy Visibility
10. Size/Variant Selection
11. Stock/Availability Indicators
12. Cross-sell/Upsell Elements
13. Mobile Optimization
14. Page Load Performance
15. Above-the-fold Content
16. FAQ/Support Access
17. Wishlist/Save Features
18. Share/Social Features
19. Comparison Tools
20. Payment Options Display

### Data Flow
User input is validated, screenshots are processed, and Claude AI generates audit results using specialized PDP prompts with temperature 0.3 for consistency. Results are structured with 20 criteria evaluations (PASS/PARTIAL/FAIL), stored, and displayed interactively.

## External Dependencies

### AI & Machine Learning
- **Claude AI (Anthropic)**: Primary provider for high-accuracy PDP audits (claude-sonnet-4-20250514 model with temperature 0.3).
- **OpenAI API**: Fallback provider for text analysis (gpt-4o model).
- **Gemini AI**: Secondary fallback provider.

### Database & Infrastructure
- **Neon Database**: PostgreSQL serverless database provider.
- **Drizzle Kit**: For database schema management.

### Payment Processing
- **Stripe**: For subscription management, checkout sessions, and webhook handling.

### Development Tools
- **Replit Integration**: Custom plugins and tooling for the development environment.