FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
# Redes con inspección TLS (proxy de empresa): el certificado llega como secreto de build.
RUN --mount=type=secret,id=npm_ca \
    NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca npm ci --omit=dev
COPY bin ./bin
COPY src ./src
COPY plantilla ./plantilla
COPY example ./example
COPY catalogo ./catalogo
COPY test ./test
COPY docs/CONFIGURATION.md ./docs/
ENV PORT=4321
EXPOSE 4321
ENTRYPOINT ["node", "bin/proscenio.mjs"]
CMD ["dev", "example"]
