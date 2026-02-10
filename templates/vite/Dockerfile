FROM node:22-alpine

RUN apk update && apk add --no-cache \
  git curl bash \
  && rm -rf /var/cache/apk/*

WORKDIR /app

# Install Bun
RUN curl -fsSL https://bun.sh/install | bash && \
    ln -s /root/.bun/bin/bun /usr/local/bin/bun && \
    ln -s /root/.bun/bin/bunx /usr/local/bin/bunx

RUN bun create vite@latest . --template react-ts

# Install patch-package globally first to avoid postinstall script errors
RUN bun install -g patch-package

RUN bun install

COPY --from=ghcr.io/blaxel-ai/sandbox:latest /sandbox-api /usr/local/bin/sandbox-api

COPY ./vite.config.ts /app/vite.config.ts

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]