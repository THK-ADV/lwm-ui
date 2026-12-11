FROM node:22.13.0-alpine3.21 as node
WORKDIR /app
RUN npm install --global pnpm@12.24.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run prod

FROM nginx:1.27.3-alpine3.20
COPY --from=node /app/dist/lwm-ui /usr/share/nginx/html
RUN mkdir /usr/share/nginx/html/public
