# PCOS Management System - Local Setup Guide

## How to Download This Project from Replit

### Method 1: Download as ZIP (Easiest)
1. In Replit, click the three dots menu (⋮) at the top
2. Select "Download as zip"
3. Extract the ZIP file to your desired location
4. Open the folder in VS Code

### Method 2: Using Git
```bash
# In your local terminal
git clone <your-replit-git-url>
cd <project-name>
```

### Method 3: SSH Connection (Real-time sync with Replit)
1. Generate SSH key: `ssh-keygen -t ed25519`
2. Add public key to Replit account settings
3. Connect VS Code to Replit via SSH
4. See: https://docs.replit.com/programming-ide/using-ssh-with-replit

## Project Structure

```
pcos-management-system/
├── client/                      # Frontend React application
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   │   └── ui/            # Shadcn UI components
│   │   ├── pages/             # Main application pages
│   │   │   ├── clinical-assessment.tsx
│   │   │   ├── ultrasound-analysis.tsx
│   │   │   └── lifestyle-chat.tsx
│   │   ├── lib/               # Utility functions
│   │   ├── hooks/             # React hooks
│   │   └── App.tsx            # Main app component
│   └── index.html
│
├── server/                      # Backend Express server
│   ├── index.ts               # Server entry point
│   ├── routes.ts              # API routes
│   ├── storage.ts             # In-memory storage
│   ├── gemini.ts              # Gemini AI chatbot with RAG
│   ├── follicle-detector.ts   # Client-side follicle detection
│   ├── vite.ts                # Vite development server setup
│   ├── python/                # Python ML services
│   │   ├── ml_service.py      # Clinical assessment ML
│   │   └── cv_service.py      # Ultrasound image processing
│   └── models/                # Trained ML models
│       ├── clinical_model.pkl # Random Forest model
│       └── cnn_model.h5       # CNN model for ultrasound
│
├── shared/                      # Shared types between frontend/backend
│   └── schema.ts              # Data models and Zod schemas
│
├── package.json               # Node.js dependencies
├── tsconfig.json              # TypeScript configuration
├── vite.config.ts             # Vite configuration
├── tailwind.config.ts         # Tailwind CSS configuration
└── design_guidelines.md       # UI/UX design guidelines
```

## Prerequisites

### 1. Install Node.js
- Download and install Node.js 18+ from: https://nodejs.org/
- Verify: `node --version` and `npm --version`

### 2. Install Python
- Download and install Python 3.10+ from: https://www.python.org/
- Verify: `python3 --version` or `python --version`

### 3. Install Git (optional, for version control)
- Download from: https://git-scm.com/

## Setup Instructions

### Step 1: Install Node.js Dependencies
```bash
# In the project root directory
npm install
```

This installs all frontend and backend dependencies listed in package.json.

### Step 2: Install Python Dependencies
```bash
# Install TensorFlow, OpenCV, and other ML libraries
pip3 install tensorflow numpy opencv-python pillow joblib

# Or if you have a requirements.txt:
pip3 install -r requirements.txt
```

### Step 3: Set Environment Variables

Create a `.env` file in the project root:

```env
# Required for chatbot functionality
GEMINI_API_KEY=your_gemini_api_key_here

# Required for session security
SESSION_SECRET=your_random_secret_here

# Development mode
NODE_ENV=development
```

**How to get API keys:**
- **GEMINI_API_KEY**: Get from https://aistudio.google.com/app/apikey
- **SESSION_SECRET**: Generate with `openssl rand -hex 32` or use any random string

### Step 4: Verify Model Files

Ensure these files exist in `server/models/`:
- `clinical_model.pkl` (89 MB) - Random Forest model
- `cnn_model.h5` (39 MB) - CNN model for ultrasound

If missing, you'll need to download them from your Replit project.

## Running the Project

### Development Mode (Recommended for local development)
```bash
npm run dev
```

This starts:
- Frontend: Vite dev server with hot reload
- Backend: Express server on port 5000
- Opens automatically at: http://localhost:5000

### Production Mode
```bash
# Build the project
npm run build

# Start production server
npm start
```

### Alternative: Run Frontend and Backend Separately

**Terminal 1 - Backend:**
```bash
cd server
tsx index.ts
```

**Terminal 2 - Frontend:**
```bash
npx vite
```

## Testing the Application

After starting the dev server, test these features:

### 1. Clinical Assessment
- Navigate to: http://localhost:5000/
- Fill in all 13 parameters:
  - Hair Growth, Pimples, Hair Loss, Weight Gain
  - Cycle Regularity, Cycle Length, BMI
  - Age, Weight, Height
  - Skin Darkening, Marriage Status, Fast Food
- Click "Analyze" to get PCOS prediction

### 2. Ultrasound Analysis
- Navigate to: http://localhost:5000/ultrasound
- Upload an ovarian ultrasound image (PNG, JPG, JPEG)
- Wait for CNN analysis and follicle detection
- View results: PCOS probability and follicle count

### 3. Lifestyle Chat
- Navigate to: http://localhost:5000/chat
- Ask questions about PCOS management
- Get personalized recommendations based on your clinical data

## Troubleshooting

### Issue: "Cannot find module 'tsx'"
```bash
npm install -g tsx
# Or use npx:
npx tsx server/index.ts
```

### Issue: "Python module not found"
```bash
# Make sure you're using Python 3
python3 --version

# Install missing modules
pip3 install <module-name>
```

### Issue: "Port 5000 already in use"
```bash
# Find and kill the process using port 5000
# On Mac/Linux:
lsof -ti:5000 | xargs kill -9

# On Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### Issue: "GEMINI_API_KEY not configured"
- Make sure you created the `.env` file
- Check that GEMINI_API_KEY is set correctly
- Restart the development server after adding environment variables

### Issue: "Model file not found"
- Verify `server/models/clinical_model.pkl` exists
- Verify `server/models/cnn_model.h5` exists
- Download from Replit if missing

### Issue: TensorFlow errors
```bash
# On Mac M1/M2:
pip3 install tensorflow-macos tensorflow-metal

# On Windows/Linux:
pip3 install tensorflow

# Verify installation:
python3 -c "import tensorflow as tf; print(tf.__version__)"
```

## Project Features

### 1. Clinical Assessment (13 Parameters)
- Uses Random Forest ML model
- Predicts PCOS based on clinical symptoms
- No hormonal/metabolic markers needed

### 2. Ultrasound Analysis
- CNN-based image classification (128x128 input)
- Advanced follicle detection with computer vision
- ROI filtering, morphological operations
- Calibrated predictions (5-95% probability)

### 3. Lifestyle Chatbot
- RAG-powered with Gemini AI
- Personalized recommendations
- Conversation memory (no repeated questions)
- Comprehensive PCOS knowledge base

## VS Code Extensions (Recommended)

Install these VS Code extensions for better development experience:

1. **ESLint** - JavaScript/TypeScript linting
2. **Prettier** - Code formatting
3. **Tailwind CSS IntelliSense** - Tailwind autocomplete
4. **Python** - Python language support
5. **Thunder Client** - API testing (alternative to Postman)

## Build for Production

```bash
# Build frontend and backend
npm run build

# This creates:
# - dist/        (bundled backend)
# - dist/public/ (static frontend assets)

# Start production server
npm start
```

## Additional Notes

- **Database**: Uses in-memory storage (data resets on restart)
- **File Uploads**: Images stored in memory
- **Session**: Uses express-session with memory store
- **API Endpoints**: All under `/api/*`

## Support

If you encounter issues:
1. Check the console for error messages
2. Verify all dependencies are installed
3. Ensure model files are present
4. Check that environment variables are set

Happy coding! 🚀
