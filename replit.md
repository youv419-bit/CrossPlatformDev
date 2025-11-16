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
- **AI-Powered Analysis**: Integration with OpenAI GPT-4 for comprehensive CRO audits and visual analysis.
- **Structured Results**: Detailed audit reports with sections, recommendations, and scores.
- **File Analysis**: Support for PDF, Word, and PowerPoint file content analysis.
- **Subscription System**: Three pricing tiers (FREE, PRO, AGENCY) with Stripe integration.
- **Professional Export**: Generation of PDF, Word, and PowerPoint reports with embedded data and screenshots.

### Data Flow
User input is validated, screenshots are processed (converted to base64, analyzed by OpenAI Vision API), and AI analysis (GPT-4) generates audit results. Results are structured, stored, and displayed interactively.

## External Dependencies

### AI & Machine Learning
- **OpenAI API**: GPT-4 for text analysis and Vision API for screenshot analysis (using "gpt-4o" model).

### Database & Infrastructure
- **Neon Database**: PostgreSQL serverless database provider.
- **Drizzle Kit**: For database schema management.

### Payment Processing
- **Stripe**: For subscription management, checkout sessions, and webhook handling.

### Development Tools
- **Replit Integration**: Custom plugins and tooling for the development environment.