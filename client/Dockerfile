# Build the React app, then serve the static files with nginx
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json .npmrc ./
RUN npm ci --ignore-scripts
COPY . .
ARG VITE_SERVER_URL=http://localhost:5000
ENV VITE_SERVER_URL=$VITE_SERVER_URL
RUN npm run build

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
