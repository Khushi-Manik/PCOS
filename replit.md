# PCOS Care - Comprehensive PCOS Management System

## Project Overview
A full-stack healthcare application for PCOS (Polycystic Ovary Syndrome) screening, diagnosis, and management. The system integrates machine learning, computer vision, and AI-powered lifestyle recommendations to provide comprehensive PCOS care.

## Architecture
This is a fullstack JavaScript application with React frontend and Express backend, enhanced with Python ML services for medical predictions and computer vision.

## Core Components

### 1. Clinical Assessment
- Comprehensive health questionnaire with 13 core parameters
- Random Forest ML prediction with heuristic-based fallback
- BMI calculation
- Confidence scoring based on indicator strength
- Real-time validation using Zod

### 2. Ultrasound Analysis
- File upload for ultrasound images (PNG, JPEG, BMP, TIFF, up to 10MB)
- CNN-based PCOS classification (with fallback error handling)
- Computer vision follicle detection using OpenCV

### 3. RAG-Powered Lifestyle Chatbot
- Google Gemini 2.5 Flash integration
- Retrieval-Augmented Generation with PCOS knowledge base
- Context-aware recommendations based on user's clinical data
- Chat history persistence per user in PostgreSQL

### 4. Sentiment Analysis
- VADER (Valence Aware Dictionary and sEntiment Reasoner) for text sentiment detection
- Analyzes user messages sent to chatbot (Positive/Neutral/Negative)
- Runs asynchronously (fire-and-forget) to avoid slowing chatbot response
- Results stored in sentiment_logs table with timestamps
- Dashboard shows mood summary with counts and percentages

### 5. User Authentication
- JWT-based authentication with bcryptjs password hashing
- Signup/Login with email and password
- Google Sign-In (OAuth 2.0) with automatic account linking
- First-time Google users prompted to set up a password (can skip)
- HTTP-only cookie session management with database-backed sessions
- Automatic session cleanup (hourly)
- Language preference stored per user
- 7-day token expiration

### 5. Multilingual Support
- English, Hindi (हिन्दी), Marathi (मराठी)
- Language switcher in navigation
- Language preference persisted to user profile

## Technology Stack

### Frontend
- React with TypeScript
- React Hook Form + Zod validation
- TanStack Query for data fetching (auto auth headers)
- Wouter for routing
- Shadcn UI components
- Tailwind CSS with healthcare-optimized design
- Dark mode support

### Backend
- Express.js with TypeScript
- PostgreSQL (Neon) with Drizzle ORM
- JWT authentication middleware
- Multer for file uploads
- Python subprocess integration for ML/CV services

### Database
- PostgreSQL (Neon-backed) via Drizzle ORM
- Tables: users, clinical_assessments, ultrasound_analyses, chat_messages, sentiment_logs
- All tables use serial integer primary keys
- User associations via userId foreign keys

### ML/AI Services
- Python ML Service (server/python/ml_service.py): Random Forest + CNN
- Python CV Service (server/python/cv_service.py): OpenCV follicle detection
- Google Gemini AI: RAG system with PCOS knowledge base

## API Endpoints

### Auth
- POST /api/auth/signup - Create account
- POST /api/auth/login - Login
- POST /api/auth/google - Google Sign-In (verify ID token, create/link user)
- POST /api/auth/setup-password - Set password for Google users (requires auth)
- POST /api/auth/logout - Logout (clear session)
- GET /api/auth/me - Get current user (requires auth)
- GET /api/auth/google-client-id - Get Google OAuth client ID
- PATCH /api/auth/language - Update language preference (requires auth)
- PATCH /api/auth/onboarding - Complete onboarding tour (requires auth)

### Clinical
- POST /api/clinical/predict - Clinical assessment with ML prediction (optional auth)
- GET /api/assessments/recent - Recent assessments (optional auth, scoped to user)

### Ultrasound
- POST /api/ultrasound/analyze - Ultrasound image analysis (optional auth)

### Chat
- POST /api/chat - RAG-powered chat (optional auth)
- GET /api/chat/messages/:sessionId - Get chat messages
- GET /api/chat/history - Get user chat history (requires auth)

### Sentiment
- GET /api/sentiment/summary - Get sentiment analysis summary (requires auth)

### System
- GET /api/health - Database health check

## Data Models (shared/schema.ts)

### Users
- id (serial PK), name, email (unique), passwordHash (nullable for Google users), googleId (unique), needsPasswordSetup, preferredLanguage (en/hi/mr), onboardingCompleted, createdAt

### ClinicalAssessment
- id (serial PK), userId (FK), age, weight, height, bmi, cycleRegularity, cycleLength, hairGrowth, pimples, hairLoss, weightGain, skinDarkening, marriageStatus, fastFood, hasPcos, confidence, createdAt

### UltrasoundAnalysis
- id (serial PK), userId (FK), assessmentId, originalImagePath, processedImagePath, hasPcos, confidence, follicleCount, follicles (JSON), createdAt

### ChatMessage
- id (serial PK), userId (FK), sessionId, assessmentId, role, content, retrievedContext (JSON), createdAt

### SentimentLog
- id (serial PK), userId (FK), message, sentiment, confidence, createdAt

## Environment Variables
- DATABASE_URL - PostgreSQL connection string (auto-managed by Replit)
- GEMINI_API_KEY - Google Gemini API key
- SESSION_SECRET - JWT signing secret

## Pages
- `/` - Public landing page
- `/login`, `/signup` - Auth pages
- `/dashboard` - Main dashboard (protected)
- `/assessment` - Clinical assessment (protected)
- `/ultrasound` - Ultrasound analysis (protected)
- `/chat` - AI lifestyle chatbot (protected)
- `/profile` - User profile with health dashboard (protected)

## Recent Changes (February 15, 2026)
- Added sentiment analysis for chat messages using VADER (free, open-source NLP)
- Sentiment runs asynchronously to avoid slowing chatbot responses
- Added GET /api/sentiment/summary endpoint with mood breakdown
- Dashboard shows Mood Tracker card with positive/neutral/negative counts and recent logs
- Added i18n translations for sentiment features in English, Hindi, Marathi
- Added first-time user onboarding tour with 5-step modal walkthrough
- Onboarding shown only for new users (onboardingCompleted=false), skipped for returning users
- Unified email-based identity: one email = one account across all login methods
- Signup with existing Google-only email auto-links password instead of 409 error
- Google sign-in with existing email auto-links account, preserves onboarding state
- Removed mandatory password setup redirect for Google users
- Added PATCH /api/auth/onboarding endpoint for completing onboarding
- Added i18n translations for onboarding in English, Hindi, Marathi
- Migrated from in-memory storage to PostgreSQL with Drizzle ORM
- Added user authentication system (JWT + bcryptjs)
- Created login/signup page with form validation
- Added multilingual support (English, Hindi, Marathi)
- Language preference persisted to user profile
- Auth headers automatically included in all API requests
- Chat history and assessments scoped per user
- Added sentiment_logs table for future sentiment tracking
- Chatbot (Gemini) now responds in user's preferred language (Hindi/Marathi) via system prompt instruction
- Chat page fully internationalized with i18n translations for all UI text
- Language sent from frontend to chat API, with fallback chain: request body > user.preferredLanguage > 'en'
- Added voice support to chatbot: Speech-to-Text (Web Speech API SpeechRecognition) and Text-to-Speech (SpeechSynthesis)
- Voice input supports English (en-IN), Hindi (hi-IN), Marathi (mr-IN) with language-aware recognition
- AI responses auto-played via TTS matching user's selected language with fallback (mr→hi→en)
- Audio controls: play/pause, stop, replay last response, mute/unmute toggle
- Microphone permission requested on demand, graceful error handling for denied access or unsupported browsers
- useVoice hook (client/src/hooks/use-voice.ts) encapsulates all voice logic
- Voice i18n translations added for all 3 languages
- Restructured routing: public landing page at "/", auth pages at "/login" and "/signup", protected app at "/dashboard"
- ProtectedRoute component redirects unauthenticated users to /login
- Auth pages redirect logged-in users to /dashboard
- Landing page shows Login/Signup for guests, "Go to Dashboard" for authenticated users
- All internal navigation links updated from "/" to "/dashboard"
- Landing page i18n translations added for all 3 languages
