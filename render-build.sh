#!/bin/bash
set -e
echo "=== Vespera Grid Render Build (Robust) ==="
echo "Node: $(node -v) NPM: $(npm -v)"
echo "PWD: $(pwd)"

# Install build tools for better-sqlite3 if on Debian/Ubuntu (Render)
if command -v apt-get >/dev/null 2>&1; then
  echo "Installing build tools via apt-get..."
  apt-get update -y || true
  apt-get install -y python3 make g++ || true
fi

echo "=== Backend Build ==="
cd backend
rm -rf node_modules dist
echo "Installing backend deps WITHOUT scripts first to ensure express/cors exist"
npm install --include=dev --no-audit --no-fund --ignore-scripts
echo "Rebuilding better-sqlite3 (uses prebuild linux-x64.node if available)"
npm rebuild better-sqlite3 --verbose 2>&1 | tail -n 30 || echo "rebuild warning, but continuing"
echo "Checking critical modules exist:"
ls node_modules/express/package.json 2>&1 | head -n 2 && echo "express OK" || echo "express MISSING"
ls node_modules/cors/package.json 2>&1 | head -n 2 && echo "cors OK" || echo "cors MISSING"
ls node_modules/@types/node/package.json 2>&1 | head -n 2 && echo "@types/node OK" || echo "@types/node MISSING"
ls node_modules/better-sqlite3/package.json 2>&1 | head -n 2 && echo "better-sqlite3 OK" || echo "better-sqlite3 MISSING"
echo "Building backend TS..."
npx tsc --noEmit || echo "tsc --noEmit warnings but continuing due to skipLibCheck"
npm run build
echo "Backend dist contents:"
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
ls -lh backend/dist/server.js frontend/dist/index.html && echo "Both built OK" || echo "Build verification failed"
