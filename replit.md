# CRO Audit Pro - Replit.md

## Overview

CRO Audit Pro is a full-stack web application that performs AI-powered Conversion Rate Optimization (CRO) audits for websites. The application allows users to submit a website URL (optionally with business context and screenshots) and receive comprehensive analysis reports with actionable recommendations to improve conversion rates.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **UI Framework**: Tailwind CSS with shadcn/ui components for consistent, modern design
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with multipart/form-data support for file uploads
- **File Handling**: Multer middleware for screenshot uploads (up to 10MB)
- **Development Server**: Custom Vite integration for hot reloading

### Database & Storage
- **ORM**: Drizzle ORM configured for PostgreSQL
- **Database**: PostgreSQL (configured but currently using in-memory storage)
- **Current Storage**: In-memory storage implementation for development
- **Schema**: Structured audit data with JSON fields for flexible result storage

## Key Components

### Core Features
1. **Website URL Input**: Users can submit any valid website URL for analysis
2. **Business Context**: Optional field for additional context about the business
3. **Screenshot Upload**: Optional screenshot analysis for visual insights
4. **AI-Powered Analysis**: OpenAI GPT-4 integration for comprehensive CRO audits
5. **Structured Results**: Detailed audit reports with sections, recommendations, and scores

### Frontend Components
- **AuditForm**: Main form component with URL validation, file upload, and context input
- **AuditResults**: Comprehensive results display with collapsible sections and status indicators
- **LoadingState**: Animated loading component during audit processing
- **UI Components**: Complete shadcn/ui component library for consistent design

### Backend Services
- **OpenAI Service**: Integration with GPT-4 for audit generation and screenshot analysis
- **Storage Layer**: Abstracted storage interface with in-memory implementation
- **Route Handlers**: Express routes for audit creation and retrieval

## Data Flow

1. **User Input**: User submits website URL, optional business context, and screenshot
2. **Validation**: Form data validated using Zod schemas on both client and server
3. **File Processing**: Screenshots converted to base64 and analyzed by OpenAI Vision API
4. **AI Analysis**: Website URL and context sent to OpenAI GPT-4 for comprehensive audit
5. **Result Processing**: AI response structured into sections with scores and recommendations
6. **Storage**: Audit results stored with metadata for future retrieval
7. **Display**: Results rendered with interactive UI showing findings and recommendations

## External Dependencies

### AI & Machine Learning
- **OpenAI API**: GPT-4 for text analysis and Vision API for screenshot analysis
- **Model**: Uses "gpt-4o" (latest available model as of May 2024)

### Database & Infrastructure
- **Neon Database**: PostgreSQL serverless database provider
- **Database Migrations**: Drizzle Kit for schema management

### Development Tools
- **Replit Integration**: Custom plugins for development environment
- **Runtime Error Overlay**: Development error handling
- **Cartographer**: Replit-specific tooling for enhanced development experience

## Deployment Strategy

### Build Process
- **Frontend**: Vite builds optimized React application to `dist/public`
- **Backend**: esbuild bundles Node.js server to `dist/index.js`
- **Assets**: Static assets and client code served from build directory

### Environment Configuration
- **Development**: Uses `tsx` for TypeScript execution with hot reloading
- **Production**: Compiled JavaScript execution with static file serving
- **Environment Variables**: Database URL and OpenAI API key required

### Database Setup
- **Schema Push**: `drizzle-kit push` for database schema deployment
- **Migrations**: Stored in `./migrations` directory for version control

## Changelog

- **July 26, 2025**: Non-AI Technical CRO Audit System with Screenshot Integration
  - **Complete Non-AI Implementation**: Replaced all AI dependencies with technical audit engine
    - Real website HTML/CSS analysis using node-html-parser and node-fetch
    - Performance metrics calculation based on actual resource counts and load estimates
    - SEO foundation analysis (titles, meta descriptions, headings, images)
    - Mobile responsiveness detection and accessibility evaluation
    - Conversion element analysis (CTAs, forms, trust signals, contact methods)
  - **Technical Scoring System**: Rule-based scoring without AI dependencies
    - Performance scoring based on load time, requests, compression detection
    - SEO scoring based on presence of critical elements and best practices
    - Mobile scoring based on viewport, responsive design, touch targets
    - Conversion scoring based on CTA count, forms, social proof elements
  - **Screenshot Functionality Integration**: Maintained visual analysis capabilities
    - Multi-device screenshot capture: Desktop (1920×1080), Mobile (375×812), Tablet (768×1024)
    - Canvas-based fallback screenshots when Playwright unavailable
    - Visual proof embedding in audit reports and PDF exports
  - **Fixed Frontend Issues**: Resolved all JavaScript errors and component issues
    - Removed PowerPoint export functionality (handleExportPPT undefined error)
    - Fixed duplicate function declarations in AuditResults component
    - Updated AI provider status to show "Technical Audit Engine - No AI required"
    - Maintained PDF and Word document export functionality
  - **Reliable System Architecture**: Complete independence from external AI services
    - No OpenAI, Anthropic, or Gemini API dependencies for core functionality
    - Technical analysis based on established CRO best practices and web standards
    - Consistent results without API quota limitations or service interruptions
    - Real website data analysis with specific, actionable recommendations

- **July 26, 2025**: Ultimate CRO Audit System with Real Browser Analysis (Previous Version)
  - **Two-Tier Audit System**: Standard and Ultimate audit capabilities with seamless interface integration
    - Standard Audit: Fast comprehensive analysis with Canvas-based fallback screenshots  
    - Ultimate Audit: Real browser rendering using Playwright for pixel-perfect analysis across all devices
  - **Real Browser Screenshot Integration**: Complete Playwright service implementation
    - Multi-device real browser screenshots: Desktop (1920×1080), Mobile (375×812), Tablet (768×1024)
    - Performance metrics capture: Loading time, First Contentful Paint, Largest Contentful Paint, CLS
    - Comprehensive fallback system when Playwright unavailable using Canvas generation
  - **Enhanced Frontend Interface**: Professional dual-audit selection system
    - "Generate Standard CRO Audit" button for fast analysis
    - "Launch Ultimate Audit (Real Browser Analysis)" with gradient styling and clear differentiation
    - Seamless handling of both audit result formats in AuditResults component
  - **Advanced Error Handling**: Complete compatibility between Standard and Ultimate audit formats
    - Fixed JavaScript errors in results display component
    - Unified score mapping for both audit types (Overall, Mobile, Priority Issues, Estimated Impact)
    - Proper sections and recommendations mapping for consistent UI experience
  - **World-Class PDF Export System**: Professional reports with real screenshot embedding
    - Unicode character sanitization for reliable PDF generation
    - Real screenshot embedding: Desktop (49KB+), Tablet (35KB+), Mobile (32KB+)
    - Professional multi-page reports with comprehensive analysis sections
  - **Ultimate Performance Analysis**: Real browser metrics and comprehensive scoring system
    - Cross-device compatibility verification with error detection
    - Visual layout consistency analysis with coordinate-based recommendations
    - Performance optimization insights based on actual browser rendering metrics

- **June 30, 2025**: Advanced CRO Audit Pro with Real Screenshot Capture & File Analysis
  - **Real Multi-Device Screenshot Capture**: Implemented Playwright integration for pixel-perfect analysis
    - Desktop (1920px), Tablet (768px), Mobile (375px) screenshot capture with visual issue detection
    - Touch target analysis, contrast checking, responsive design evaluation with specific coordinates
    - Critical issue identification with severity levels and precise pixel-based recommendations
  - **Comprehensive File Upload System**: Full PDF, Word, PowerPoint analysis capabilities
    - PDF layout analysis with page dimensions, aspect ratios, and readability scoring
    - Word document (.docx) content extraction with paragraph length and structure evaluation
    - PowerPoint (.pptx) slide analysis with content density and visual hierarchy assessment
    - Real-time file validation, multiple upload support (up to 5 screenshots, 3 documents)
  - **Enhanced AI Analysis Integration**: Real data-driven audit generation
    - Screenshot data integration into AI prompts for specific, location-based recommendations
    - File content analysis combined with visual insights for comprehensive UX scoring
    - Device-specific performance metrics and conversion optimization strategies
    - Elimination of generic recommendations in favor of actual finding-based analysis
  - **Professional Export System**: Binary format generation with real analysis data
    - PDF reports (6.9KB) with comprehensive audit findings and visual analysis
    - Word documents (10.2KB) with structured sections and implementation roadmaps
    - PowerPoint content (4.6KB) with presentation-ready audit summaries
  - **Advanced Frontend Interface**: Multiple file upload with management capabilities
    - Drag-and-drop interface for screenshots and documents with real-time validation
    - File preview, removal, and type checking with user-friendly error messages
    - Professional UI with comprehensive upload guidelines and progress indicators
  - **Pixel-Perfect Analysis Engine**: Coordinate-based issue identification system
    - Specific element analysis with x/y coordinates and dimension measurements
    - Touch target sizing validation, font size compliance, and contrast ratio checking
    - Form element evaluation with mobile usability scoring and optimization recommendations
  - **Enhanced PDF Export System**: Professional-grade report generation (83.8KB with real screenshot embedding)
    - Multi-page structured reports with executive summary, device analysis, and critical findings
    - Real screenshot embedding: Desktop (49KB), Tablet (35KB), Mobile (32KB) with visual proof
    - Comprehensive section scoring with pixel-perfect coordinate-based recommendations
    - Professional typography and layout optimized for business presentation and implementation
    - Fixed storage ID mapping for successful PDF downloads from web interface

## User Preferences

Preferred communication style: Simple, everyday language.

## Stripe Integration Setup (November 2025)

### Overview
The application now includes a complete subscription system with three pricing tiers:
- **FREE**: 1 analysis/month, £0
- **PRO**: 5 analyses/month, £29/month  
- **AGENCY**: Unlimited analyses, £149/month

### Required Environment Variables
The following Stripe secrets are already configured in Replit Secrets:
- `STRIPE_SECRET_KEY`: Your Stripe secret key (starts with `sk_test_` or `sk_live_`)
- `VITE_STRIPE_PUBLIC_KEY`: Your Stripe publishable key (starts with `pk_test_` or `pk_live_`)

### Additional Setup Required
You need to create two Stripe Price IDs and add them to Replit Secrets:

1. **Create Products in Stripe Dashboard**:
   - Go to https://dashboard.stripe.com/products
   - Create two recurring subscription products:
     - **PRO Plan**: £29/month recurring
     - **AGENCY Plan**: £149/month recurring
   - Copy the Price ID (starts with `price_`) for each

2. **Add Price IDs to Secrets**:
   - `STRIPE_PRO_PRICE_ID`: Price ID for the £29/month PRO plan
   - `STRIPE_AGENCY_PRICE_ID`: Price ID for the £149/month AGENCY plan

3. **Configure Webhook Endpoint**:
   - Go to https://dashboard.stripe.com/webhooks
   - Add endpoint: `https://your-replit-app.replit.app/api/stripe-webhook`
   - Select events to listen for:
     - `checkout.session.completed`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
   - Copy the Webhook Signing Secret
   - Add to Replit Secrets as `STRIPE_WEBHOOK_SECRET`

### Features Implemented
- ✅ Stripe checkout session creation with server-side price validation
- ✅ Webhook handlers for subscription lifecycle events
- ✅ User account/dashboard page with subscription management
- ✅ Subscription cancellation (keeps access until period end)
- ✅ Usage tracking and plan limit enforcement
- ✅ Proper raw body parsing for webhook signature verification
- ✅ Security: Server-side price mapping prevents client-side price tampering

### Testing
Use Stripe test mode credentials (pk_test_... and sk_test_...) for development.
Test card numbers: https://stripe.com/docs/testing#cards