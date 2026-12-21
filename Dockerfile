FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node app.cjs seed.json catalog.json ./
COPY --chown=node:node source ./source
RUN mkdir /app/data && chown node:node /app/data
USER node
ENV BIND=0.0.0.0 PORT=8175
EXPOSE 8175
VOLUME /app/data
CMD ["node","app.cjs"]
