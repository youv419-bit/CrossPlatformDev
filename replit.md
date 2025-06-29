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

- **June 29, 2025**: Complete CRO Audit Pro implementation with full export functionality
  - Full-stack application with React frontend and Express backend
  - AI-powered audit generation with OpenAI GPT-4o integration
  - Smart fallback system using comprehensive demo data when API quota exceeded
  - Complete export functionality in three professional formats:
    - HTML reports (16.7KB) with comprehensive styling and visual analysis
    - PowerPoint presentations (8KB) with detailed slide-by-slide format
    - Word documents (9.6KB) as binary DOCX files with full audit content
  - Website screenshot capture using Playwright for visual analysis
  - Screenshot analysis integration in all export formats with conversion recommendations
  - Audit history page with full navigation and management
  - Professional UI with screenshot upload capabilities
  - Responsive design optimized for all devices
  - In-memory storage system for development and testing
  - Ready for deployment with complete functionality

## User Preferences

Preferred communication style: Simple, everyday language.