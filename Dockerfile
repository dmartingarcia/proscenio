FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY bin ./bin
COPY src ./src
COPY plantilla ./plantilla
COPY example ./example
COPY test ./test
ENV PORT=4321
EXPOSE 4321
ENTRYPOINT ["node", "bin/proscenio.mjs"]
CMD ["dev", "example"]
