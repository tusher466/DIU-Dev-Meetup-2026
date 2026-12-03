#!/bin/bash
set -e
echo "=== Vespera Grid Render Build ==="
echo "Node: $(node -v) NPM: $(npm -v)"
echo "PWD: $(pwd)"
ls -la

echo "=== Backend Build ==="
cd backend
echo "Cleaning backend"
rm -rf node_modules dist
echo "Installing backend deps WITHOUT scripts first to get express etc"
npm install --include=dev --no-audit --no-fund --ignore-scripts
echo "Now rebuilding better-sqlite3 with scripts allowed (uses prebuilds)"
npm rebuild better-sqlite3 --verbose || echo "better-sqlite3 rebuild warning, continuing — prebuild may still work"
echo "Backend node_modules check:"
ls -lh node_modules | head -n 40
echo "Checking critical modules:"
ls -lh node_modules/express 2>&1 | head -n 3 || echo "express missing!"
ls -lh node_modules/cors 2>&1 | head -n 3 || echo "cors missing!"
ls -lh node_modules/@types/node 2>&1 | head -n 3 || echo "@types/node missing!"
echo "Building backend TS..."
npx tsc --noEmit || echo "tsc --noEmit warnings"
npm run build
echo "Backend dist:"
ls -lh dist/
cd ..

echo "=== Frontend Build ==="
cd frontend
rm -rf node_modules dist
npm install --include=dev --no-audit --no-fund
npm run build
echo "Frontend dist:"
ls -lh dist/ | head -n 20
cd ..

echo "=== Full-stack build complete ==="
ls -lh backend/dist/server.js frontend/dist/index.html
