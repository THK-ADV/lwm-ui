FROM node:26.15.0-alpine3.25 AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install --global --allow-scripts=pnpm "$(node -p 'require("./package.json").packageManager.split("+")[0]')" \
    && pnpm install --frozen-lockfile

COPY . .
RUN if grep -q 'clientSecret' src/environments/environment.prod.ts; then \
      echo "Remove clientSecret from environment.prod.ts. Angular exposes it in the browser." >&2; exit 1; \
    fi
# Angular resolves the original import before replacing it for production.
RUN cp src/environments/environment.prod.ts src/environments/environment.ts \
    && pnpm run prod

FROM nginx:1.30.9-alpine3.24-slim
COPY --from=build /app/dist/lwm-ui/ /usr/share/nginx/html/
EXPOSE 443
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
    CMD wget -q --no-check-certificate -O /dev/null https://127.0.0.1/index.html
