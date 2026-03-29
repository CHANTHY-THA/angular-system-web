# stage 1
FROM node:16.15.0 AS builder

WORKDIR /app

COPY . .

RUN npm install

RUN npm ci && npm run build-uat

### STAGE 2: Setup ###
FROM nginx:stable

## Override nginx config to serve SPA
COPY --from=builder /app/nginx.conf /etc/nginx/conf.d/default.conf

## Remove default nginx website
RUN rm -rf /usr/share/nginx/html/*

## From ‘builder’ stage copy over the artifacts in dist folder to default nginx public folder
COPY --from=builder /app/dist/demo /usr/share/nginx/html