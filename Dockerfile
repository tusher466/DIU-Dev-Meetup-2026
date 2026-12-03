FROM node:20-bullseye

# Install build tools for better-sqlite3 native fallback (if prebuild missing)
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy root package files
COPY package.json ./
COPY render-build.sh ./
RUN chmod +x render-build.sh

# Backend
COPY backend/package*.json ./backend/
RUN cd backend && npm install --include=dev --no-audit --no-fund

# Frontend
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm install --include=dev --no-audit --no-fund

# Copy rest of source
COPY . .

# Build both
RUN cd backend && npm run build && ls -lh dist/
RUN cd frontend && npm run build && ls -lh dist/

EXPOSE 10000

ENV NODE_ENV=production
ENV PORT=10000
ENV CORS_ORIGIN=*
ENV DB_PATH=./data/vespera.db

CMD ["sh", "-c", "cd backend && node dist/server.js"]
