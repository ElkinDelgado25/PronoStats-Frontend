FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

# /api = mismo origen via nginx → cookie de sesion funciona en Cloud Run.
ARG VITE_API_URL=/api
ARG VITE_AUTH_DISABLED=false
ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_AUTH_DISABLED=${VITE_AUTH_DISABLED}

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

ENV PORT=8080
ENV BACKEND_URL=https://pronostats-backend.onrender.com
ENV NGINX_ENVSUBST_FILTER=^(PORT|BACKEND_URL)$

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
