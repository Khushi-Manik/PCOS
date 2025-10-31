# PCOS Management System - Deployment Guide

## Prerequisites

Before deploying, ensure the following secrets are configured in your Replit deployment:

### Required Secrets
1. **GEMINI_API_KEY** - Your Google Gemini API key for the chatbot
   - Get it from: https://aistudio.google.com/app/apikey
   - Required for: Lifestyle chatbot functionality

2. **SESSION_SECRET** - A random string for session security
   - Generate with: `openssl rand -hex 32`
   - Required for: Secure user sessions

## Deployment Steps

### Step 1: Set Environment Secrets

In the Replit deployment configuration, add both secrets:
- GEMINI_API_KEY=your_gemini_api_key_here
- SESSION_SECRET=your_random_secret_here

### Step 2: Build Command

The default build command should work:
```bash
npm run build
```

This will:
- Build the frontend (Vite)
- Build the backend (esbuild)

### Step 3: Start Command

Ensure the start command is:
```bash
npm start
```

This runs: `NODE_ENV=production node dist/index.js`

### Step 4: Verify Files Are Included

The following directories MUST be present in your deployment:
- `server/python/` - Contains ML and CV Python services
- `server/models/` - Contains trained ML models (clinical_model.pkl, cnn_model.h5)

⚠️ **IMPORTANT**: If using custom build process, run:
```bash
bash build.sh
```

This ensures Python files and models are copied to the dist directory.

## Python Dependencies

The following Python packages must be available:
- tensorflow
- numpy
- opencv-python
- pillow
- joblib

These are installed via the Replit packager system.

## Port Configuration

The application is configured to:
- Listen on `0.0.0.0` (required for Replit)
- Use port from `process.env.PORT` or default to `5000`
- This is automatically configured and should work out of the box

## Troubleshooting

### Issue: "Chatbot unavailable"
- **Cause**: Missing GEMINI_API_KEY
- **Fix**: Add GEMINI_API_KEY to deployment secrets

### Issue: "ML prediction failed"
- **Cause**: Missing Python dependencies or model files
- **Fix**: Ensure Python packages are installed and model files are in server/models/

### Issue: "Server won't start"
- **Cause**: Port binding or missing dependencies
- **Check logs**: Look for startup errors mentioning PORT or module loading
- **Fix**: Ensure PORT environment variable is set correctly (Replit sets this automatically)

### Issue: "Application timeout on startup"
- **Cause**: Large model files taking too long to load
- **Fix**: This is normal for first deployment - allow 30-60 seconds for startup

## Verification

After deployment, test these features:
1. ✅ Clinical Assessment (13 parameters)
2. ✅ Ultrasound Analysis (CNN + Follicle Detection)
3. ✅ Lifestyle Chat (Gemini AI chatbot)

## Notes

- Development mode uses: `npm run dev`
- Production mode uses: `npm start`
- The server automatically detects the environment
- All file paths are configured to work in both modes
