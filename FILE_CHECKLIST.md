# PCOS Management System - File Checklist

## ✅ Files to Ensure Are Downloaded

When you download this project from Replit, verify these files exist:

### Root Directory
- [ ] package.json
- [ ] package-lock.json (auto-generated)
- [ ] tsconfig.json
- [ ] vite.config.ts
- [ ] tailwind.config.ts
- [ ] postcss.config.js (if exists)
- [ ] .gitignore
- [ ] LOCAL_SETUP.md (setup instructions)
- [ ] QUICK_START.md (quick reference)
- [ ] DEPLOYMENT.md (deployment guide)
- [ ] design_guidelines.md (UI/UX guidelines)

### Server Directory (Backend)
- [ ] server/index.ts
- [ ] server/routes.ts
- [ ] server/storage.ts
- [ ] server/gemini.ts
- [ ] server/follicle-detector.ts
- [ ] server/vite.ts

### Server Python (ML Services)
- [ ] server/python/ml_service.py
- [ ] server/python/cv_service.py

### Server Models (CRITICAL - Large Files)
- [ ] server/models/clinical_model.pkl (89 MB)
- [ ] server/models/cnn_model.h5 (39 MB)

⚠️ **IMPORTANT**: If these model files are missing, the ML predictions won't work!

### Client Directory (Frontend)
- [ ] client/index.html
- [ ] client/src/main.tsx
- [ ] client/src/App.tsx
- [ ] client/src/index.css

### Client Pages
- [ ] client/src/pages/clinical-assessment.tsx
- [ ] client/src/pages/ultrasound-analysis.tsx
- [ ] client/src/pages/lifestyle-chat.tsx
- [ ] client/src/pages/not-found.tsx

### Client Components (UI - many files)
- [ ] client/src/components/ui/ (folder with 40+ Shadcn components)
- [ ] client/src/components/theme-provider.tsx (if exists)

### Client Library
- [ ] client/src/lib/queryClient.ts
- [ ] client/src/lib/utils.ts

### Client Hooks
- [ ] client/src/hooks/use-toast.ts
- [ ] client/src/hooks/use-mobile.tsx (if exists)

### Shared Directory
- [ ] shared/schema.ts

### Optional but Recommended
- [ ] README.md
- [ ] .env.example (if exists)
- [ ] build.sh (build script)

## 🔍 How to Verify

After downloading, run this in your project directory:

```bash
# Check if key files exist
ls -la server/models/
ls -la server/python/
ls -la client/src/pages/
```

You should see:
- Two model files in `server/models/` (total ~128 MB)
- Two Python files in `server/python/`
- Four page files in `client/src/pages/`

## ⚠️ If Files Are Missing

### Missing Model Files
These are large (128 MB total) and might not download:
1. Go back to Replit
2. Download just the `server/models/` folder
3. Copy to your local project

### Missing Python Files
If `server/python/` is missing:
1. Download `server/python/ml_service.py`
2. Download `server/python/cv_service.py`
3. Place in your local `server/python/` directory

### Missing Node Modules
This is normal - don't download node_modules:
```bash
npm install  # This recreates node_modules
```

## 📊 Expected File Sizes

- **Total project**: ~150-200 MB (with node_modules)
- **Without node_modules**: ~130 MB
- **Model files alone**: ~128 MB
- **Python services**: ~17 KB

## 🎯 Minimum Required Files

To run the project, you MUST have:
1. ✅ All .ts/.tsx files
2. ✅ Both model files (.pkl and .h5)
3. ✅ Both Python service files
4. ✅ package.json
5. ✅ Vite and Tailwind configs

Everything else can be regenerated with `npm install`.
