FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY public ./public
COPY src ./src
COPY scripts/build.mjs ./scripts/
RUN npm test
ARG SUPABASE_URL
ARG SUPABASE_CLE_PUBLIQUE
ARG DASHBOARD_URL
RUN npm run build -- --cible serveur

FROM node:20-alpine
WORKDIR /app
COPY --from=build --chown=node:node /app/dist/ ./dist/
COPY --chown=node:node scripts/server.mjs ./scripts/
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/sante').then(async r=>{if(!r.ok||await r.text()!=='ok')process.exit(1)}).catch(()=>process.exit(1))"]
CMD ["node","scripts/server.mjs"]
