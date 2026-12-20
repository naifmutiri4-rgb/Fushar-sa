FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node . .
RUN npm ci --omit=dev
RUN mkdir -p /data && chown node:node /data
USER node
ENV DB_FILE=/data/fushar.sqlite
EXPOSE 3000
CMD ["node","server.mjs"]
