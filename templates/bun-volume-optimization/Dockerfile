
FROM mcr.microsoft.com/devcontainers/typescript-node:22

# Update the package list
RUN apt update -y

# Install agent tools
RUN apt install -y ripgrep fzf

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        python3 \
        python3-dev \
        htop \
        netcat-openbsd \
        tree \
        zsh \
        unzip && \
    rm -rf /var/lib/apt/lists/*

# Install Bun
RUN curl -fsSL https://bun.sh/install | bash && \
    ln -s /root/.bun/bin/bun /usr/local/bin/bun && \
    ln -s /root/.bun/bin/bunx /usr/local/bin/bunx

WORKDIR /app

# Configure git settings
RUN git config --global init.defaultBranch main

# Initialize git repository with main branch if not already initialized
RUN git init -b main || true

# Configure git colors
RUN git config --global color.ui always && \
    git config --global color.status always && \
    git config --global color.branch always && \
    git config --global color.diff always

# Copy sandbox-api binary
COPY --from=ghcr.io/blaxel-ai/sandbox:latest /sandbox-api /usr/local/bin/sandbox-api

# Copy and set up entrypoint
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Copy local .zshrc to root's home directory
COPY .zshrc /root/.zshrc

# Set environment variables
ENV __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=.us-west-2.prod.aws.beamlit.net \
    CHOKIDAR_USEPOLLING=true \
    CHOKIDAR_INTERVAL=1000 \
    PATH="/usr/local/share/npm-global/bin:${PATH}"

# Expose ports for Astro dev server and ttyd
EXPOSE 3000

# Copy package.json and package-lock.json to root directory, so we can install dependencies before the app is copied
COPY package.json bun.lock /
RUN cd / && bun install

ENTRYPOINT ["/entrypoint.sh"]
