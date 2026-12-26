FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install --global pnpm@11.29.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Đích của rewrite được cố định lúc build.
ARG API_INTERNAL_URL=http://api:8080
ENV API_INTERNAL_URL=$API_INTERNAL_URL
# Metadata của các trang tĩnh được cố định lúc build.
ARG SITE_URL=http://localhost:3000
ARG ALLOW_INDEXING=false
ENV SITE_URL=$SITE_URL ALLOW_INDEXING=$ALLOW_INDEXING
# Địa chỉ kho ảnh mà next/image được phép đọc, cũng cố định lúc build.
ARG STORAGE_PUBLIC_BASE_URL=
ENV STORAGE_PUBLIC_BASE_URL=$STORAGE_PUBLIC_BASE_URL
RUN pnpm build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
