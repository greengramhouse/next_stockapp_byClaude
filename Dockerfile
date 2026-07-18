# syntax=docker/dockerfile:1

# ─────────────────────────────────────────────────────────────
# Base — Node 22 + pnpm 11 (ผ่าน corepack) ใช้ร่วมกันทุก build stage
# ─────────────────────────────────────────────────────────────
FROM node:22-alpine AS base
# libc6-compat — บาง native module (pg / prisma CLI) ต้องการ glibc shim บน alpine
RUN apk add --no-cache libc6-compat
# ไม่มี field packageManager ใน package.json จึง pin เวอร์ชัน pnpm เอง
RUN corepack enable && corepack prepare pnpm@11 --activate
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
WORKDIR /app

# ─────────────────────────────────────────────────────────────
# deps — ติดตั้ง dependencies ครบ (รวม devDeps เพราะ build ต้องใช้ prisma/tailwind/tsc)
# ─────────────────────────────────────────────────────────────
FROM base AS deps
# pnpm-workspace.yaml ต้องมาด้วย — เก็บ onlyBuiltDependencies (อนุญาต build script ของ sharp/esbuild/prisma)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# ทนเน็ตช้า/ไม่เสถียร: เพิ่ม fetch timeout + retry และลด concurrency ผ่าน .npmrc
# (pnpm parse ค่าจากไฟล์ให้ถูก type ต่างจาก --config.* ที่ส่งมาเป็น string)
RUN printf 'fetch-timeout=1200000\nfetch-retries=10\nfetch-retry-mintimeout=20000\nfetch-retry-maxtimeout=300000\nnetwork-concurrency=2\n' > .npmrc
# cache mount เก็บ store ไว้ retry ต่อได้โดยไม่โหลดใหม่ทั้งหมด
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# ─────────────────────────────────────────────────────────────
# builder — generate Prisma client แล้ว next build เป็น standalone
# ─────────────────────────────────────────────────────────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_* ถูกฝังลงใน bundle ตอน build ต้องส่งเข้ามาเป็น build arg
ARG NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
ENV NEXT_TELEMETRY_DISABLED=1

# Prisma 7 generate เป็น TypeScript ไปที่ src/generated/prisma (gitignored)
# ต้องรันก่อน next build เสมอ ไม่งั้น import "@/src/generated/prisma/client" จะพัง
RUN pnpm exec prisma generate
RUN pnpm build

# ─────────────────────────────────────────────────────────────
# runner — image สุดท้าย เล็กและรันด้วย non-root user
# ─────────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

RUN apk add --no-cache libc6-compat

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# ต้องเป็น 0.0.0.0 ให้ server.js bind ทุก interface (ค่า default คือ localhost — เข้าจากนอก container ไม่ได้)
ENV HOSTNAME=0.0.0.0

# non-root user สำหรับรัน production
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

# standalone รวม server.js + node_modules เฉพาะที่ traced ไว้ (รวม Prisma client ที่ bundle เข้า .next แล้ว)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
# standalone ไม่ copy static/public ให้เอง ต้อง copy เพิ่ม
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

# server.js อยู่ที่ราก /app หลัง copy standalone มา
CMD ["node", "server.js"]
