# PCOS Management System - Quick Start Guide

## 📥 Download Project from Replit

### Option 1: Download ZIP (Recommended)
1. Click the **⋮ menu** (three dots) in Replit
2. Select **"Download as zip"**
3. Extract to your computer
4. Open in VS Code: `code pcos-management-system`

### Option 2: Git Clone
```bash
# Get the git URL from Replit and clone
git clone <replit-git-url>
cd <project-folder>
code .
```

## 🚀 Quick Setup (5 Minutes)

### 1. Install Dependencies
```bash
# Install Node packages
npm install

# Install Python packages
pip3 install tensorflow numpy opencv-python pillow joblib
```

### 2. Create Environment File
Create `.env` in project root:
```env
GEMINI_API_KEY=your_key_from_https://aistudio.google.com/app/apikey
SESSION_SECRET=any_random_string_here
NODE_ENV=development
```

### 3. Run the Project
```bash
npm run dev
```

Open http://localhost:5000 🎉

## 📁 Key Files You'll Need

All these files should be in your download:

### Backend
- `server/index.ts` - Server entry point
- `server/routes.ts` - API endpoints
- `server/gemini.ts` - AI chatbot
- `server/storage.ts` - Data storage
- `server/python/ml_service.py` - Clinical ML
- `server/python/cv_service.py` - Image processing
- `server/models/clinical_model.pkl` - ML model (89MB)
- `server/models/cnn_model.h5` - CNN model (39MB)

### Frontend
- `client/src/App.tsx` - Main app
- `client/src/pages/clinical-assessment.tsx`
- `client/src/pages/ultrasound-analysis.tsx`
- `client/src/pages/lifestyle-chat.tsx`

### Shared
- `shared/schema.ts` - Data types
- `package.json` - Dependencies
- `vite.config.ts` - Build config

## 🧪 Test Features

### Clinical Assessment
1. Go to http://localhost:5000
2. Fill 13 parameters (age, weight, symptoms, etc.)
3. Click "Analyze"

### Ultrasound Analysis
1. Go to http://localhost:5000/ultrasound
2. Upload ovarian ultrasound image
3. View PCOS probability and follicles

### Lifestyle Chat
1. Go to http://localhost:5000/chat
2. Chat with AI about PCOS management
3. Get personalized recommendations

## ❓ Common Issues

**"Cannot find module"**
```bash
npm install
```

**"Python module not found"**
```bash
pip3 install tensorflow numpy opencv-python pillow joblib
```

**"Port 5000 in use"**
```bash
# Kill the process
lsof -ti:5000 | xargs kill -9  # Mac/Linux
```

**"GEMINI_API_KEY not configured"**
- Create `.env` file
- Add: `GEMINI_API_KEY=your_actual_key`
- Restart server

## 📚 Full Documentation

See `LOCAL_SETUP.md` for complete instructions!

## 🎯 System Requirements

- **Node.js**: 18+ 
- **Python**: 3.10+
- **RAM**: 4GB minimum (8GB recommended for ML models)
- **Disk**: 1GB free space

## 💡 Pro Tips

1. Use **VS Code** with these extensions:
   - ESLint
   - Prettier
   - Tailwind CSS IntelliSense
   - Python

2. **Hot Reload**: Changes auto-reload in dev mode

3. **API Testing**: Use Thunder Client or Postman

4. **Debugging**: Check browser console and terminal logs

Happy coding! 🚀
