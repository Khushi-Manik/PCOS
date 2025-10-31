#!/bin/bash
# Build script for production deployment

echo "Building frontend..."
vite build

echo "Building backend..."
esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist

echo "Copying Python ML service..."
mkdir -p dist/python
cp -r server/python/* dist/python/

echo "Copying ML models..."
mkdir -p dist/models
cp -r server/models/* dist/models/

echo "Build complete!"
echo "Python files: $(ls dist/python/)"
echo "Model files: $(ls dist/models/)"
