FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json .npmrc ./
RUN npm ci --omit=dev --ignore-scripts
COPY . .
USER node
EXPOSE 5000
CMD ["node", "server.js"]
