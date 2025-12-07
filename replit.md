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
- **AI-Powered Analysis**: Integration with Claude AI (claude-sonnet-4-20250514) for high-accuracy audits with specialized prompts.
- **Page-Type-Specific Analysis**: Automatic detection of page types (PDP, HOMEPAGE, COLLECTION, OTHER) with appropriate criteria for each.
- **Structured Results**: Detailed audit reports with page-type-specific criteria, recommendations, and weighted scoring.
- **File Analysis**: Support for PDF, Word, and PowerPoint file content analysis.
- **Subscription System**: Three pricing tiers (FREE, PRO, AGENCY) with Stripe integration.
- **Professional Export**: Generation of PDF and Word reports with embedded data.

### Page Type Detection
The system automatically detects page types based on URL patterns:
- **PDP (Product Detail Page)**: URLs containing /products/, /product/, /p/, /item/, /dp/
- **HOMEPAGE**: Root domain URLs (/, /index.html, /home)
- **COLLECTION**: URLs containing /collections/, /category/, /catalog/, /browse/
- **OTHER**: Any other page types

### Page-Type-Specific Criteria

**PDP Criteria (20 Criteria)**:
Clear product title, Visible price, Savings shown, Primary CTA, Variant selection, Media gallery, Social proof, Review content, Shipping info, Returns/guarantee, Payment methods, Urgency/scarcity, Product description, Specifications, Related products, Mobile optimization, Page speed, Trust badges, Breadcrumbs, FAQ section

**HOMEPAGE Criteria (14 Criteria)**:
Value proposition, Hero CTA, Navigation, Trust signals, Featured products, Social proof, Search functionality, Mobile optimization, Page speed, Visual hierarchy, Contact info, Newsletter signup, Brand consistency, Loading experience

**COLLECTION Criteria (14 Criteria)**:
Category title, Filtering options, Sorting options, Product grid, Product cards, Pagination, Product count, Quick view, Quick add to cart, Breadcrumbs, Mobile optimization, Page speed, Category description, Empty state handling

### H1 Scoring Logic
Character count affects scoring for H1/title elements:
- **25-70 characters**: 100% score (optimal)
- **< 25 characters**: Score decreases based on how short (e.g., 15 chars = ~40%)
- **> 70 characters**: Score decreases based on excess (e.g., 316 chars = ~15-30%)

### Data Flow
User input is validated, page type is detected from URL, appropriate criteria are selected, and Claude AI (or technical fallback) generates audit results. Results are structured with page-type-specific criteria evaluations (PASS/PARTIAL/FAIL), stored, and displayed interactively with proper page type labels.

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