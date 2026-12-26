FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 8765 19000 19001 19002

CMD ["npx", "expo", "start", "--lan", "--port", "8765"]