FROM node:22-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./

# Exportar a PDF y comprobar necesitan un navegador: imagen aparte para no engordar la normal.
FROM base AS navegador
# Redes con inspección TLS (proxy de empresa): el certificado llega como secreto de build.
RUN --mount=type=secret,id=npm_ca \
    cp /etc/ssl/certs/ca-certificates.crt /tmp/ca.orig \
    && if [ -f /run/secrets/npm_ca ]; then cat /run/secrets/npm_ca >> /etc/ssl/certs/ca-certificates.crt; fi \
    && apk add --no-cache chromium font-inter font-noto \
    && NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca npm ci \
    && cp /tmp/ca.orig /etc/ssl/certs/ca-certificates.crt && rm /tmp/ca.orig
COPY bin ./bin
COPY src ./src
COPY scripts ./scripts
COPY test ./test
COPY example ./example
COPY catalogo ./catalogo
COPY plantilla ./plantilla
ENV CHROME_PATH=/usr/bin/chromium-browser
ENTRYPOINT ["node", "bin/proscenio.mjs"]
CMD ["pdf", "/deck"]

FROM base AS app
RUN --mount=type=secret,id=npm_ca \
    NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca npm ci --omit=dev
COPY bin ./bin
COPY src ./src
COPY plantilla ./plantilla
COPY example ./example
COPY catalogo ./catalogo
COPY test ./test
COPY docs/CONFIGURATION.md ./docs/
COPY README.md ./
ENV PORT=4321
EXPOSE 4321
ENTRYPOINT ["node", "bin/proscenio.mjs"]
CMD ["dev", "example"]
