FROM node:22.23.2-bookworm-slim

ARG DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
    && apt-get install -y --no-install-recommends git curl ca-certificates bash sudo \
    && rm -rf /var/lib/apt/lists/* \
    && npm install --global npm@10.9.9 \
    && npm exec --yes --package=playwright@1.56.1 -- playwright install-deps chromium \
    && rm -rf /var/lib/apt/lists/* /root/.npm/_npx \
    && mkdir -p /workspace/kaori-docs/node_modules \
    && chown -R node:node /workspace \
    && echo 'node ALL=(root) NOPASSWD:ALL' > /etc/sudoers.d/node \
    && chmod 0440 /etc/sudoers.d/node

WORKDIR /workspace/kaori-docs
USER node
CMD ["sleep", "infinity"]
