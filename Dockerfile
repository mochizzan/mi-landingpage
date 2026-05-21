# syntax=docker/dockerfile:1
# check=error=true

# =============================================================================
# PRODUCTION DOCKERFILE FOR RAILS 8.1.2 + VITE + REACT ON DEBIAN 12
# =============================================================================
# Optimized for VPS Debian 12 with:
# - Multi-stage builds for minimal image size
# - Non-root user for security
# - Jemalloc for memory optimization
# - Vite asset compilation for React/TypeScript
# - SQLite multi-database support
# - Thruster HTTP accelerator
# - Solid Queue integration
# - Health checks
# =============================================================================

# -----------------------------------------------------------------------------
# ARGUMENTS & BASE IMAGE
# -----------------------------------------------------------------------------
ARG RUBY_VERSION=4.0.0
ARG NODE_VERSION=20
ARG DEBIAN_VERSION=bookworm

FROM docker.io/library/ruby:${RUBY_VERSION}-slim-${DEBIAN_VERSION} AS base

# -----------------------------------------------------------------------------
# ENVIRONMENT VARIABLES
# -----------------------------------------------------------------------------
ENV RAILS_ENV="production" \
    BUNDLE_DEPLOYMENT="1" \
    BUNDLE_PATH="/usr/local/bundle" \
    BUNDLE_WITHOUT="development:test" \
    RAILS_SERVE_STATIC_FILES="true" \
    RAILS_LOG_TO_STDOUT="true" \
    PORT="3000"

# -----------------------------------------------------------------------------
# SYSTEM DEPENDENCIES
# -----------------------------------------------------------------------------
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y \
    # Runtime dependencies
    curl \
    libjemalloc2 \
    libvips \
    sqlite3 \
    # Clean up
    && rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Enable jemalloc for reduced memory usage and better performance
ENV LD_PRELOAD="/usr/lib/$(uname -m)-linux-gnu/libjemalloc.so.2"

WORKDIR /rails

# -----------------------------------------------------------------------------
# BUILD STAGE - Install gems and compile assets
# -----------------------------------------------------------------------------
FROM base AS build

# Install build dependencies
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y \
    build-essential \
    git \
    libyaml-dev \
    pkg-config \
    # Node.js for asset compilation
    gnupg \
    curl \
    && rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Install Node.js (required for Vite asset compilation)
RUN curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash - && \
    apt-get install -y nodejs && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Install pnpm (package manager specified in package.json)
RUN corepack enable && \
    corepack prepare pnpm@latest --activate

# Copy gem files first for better layer caching
COPY Gemfile Gemfile.lock ./

# Install gems (without vendor/cache, we'll install directly)
RUN bundle install -j "$(nproc)" && \
    rm -rf ~/.bundle/ "${BUNDLE_PATH}"/ruby/*/cache "${BUNDLE_PATH}"/ruby/*/bundler/gems/*/.git

# Copy application code
COPY . .

# Precompile bootsnap for faster boot times
RUN bundle exec bootsnap precompile -j "$(nproc)" --gemfile && \
    bundle exec bootsnap precompile -j "$(nproc)" app/ lib/

# Install JavaScript dependencies and compile assets
RUN pnpm install --frozen-lockfile --prod && \
    SECRET_KEY_BASE_DUMMY=1 RAILS_ENV=production ./bin/rails assets:precompile

# Clean up node_modules to reduce image size (keep only what's needed for runtime)
RUN pnpm prune --prod

# Fix executable permissions for Linux
RUN chmod +x bin/* && \
    sed -i "s/\r$//g" bin/* && \
    sed -i 's/ruby\.exe$/ruby/' bin/*

# -----------------------------------------------------------------------------
# FINAL PRODUCTION IMAGE
# -----------------------------------------------------------------------------
FROM base

# Create non-root user for security
RUN groupadd --system --gid 1000 rails && \
    useradd rails --uid 1000 --gid 1000 --create-home --shell /bin/bash

# Switch to non-root user
USER 1000:1000

# Copy built artifacts from build stage
COPY --chown=rails:rails --from=build "${BUNDLE_PATH}" "${BUNDLE_PATH}"
COPY --chown=rails:rails --from=build /rails /rails

# Create necessary directories with proper permissions
RUN mkdir -p /rails/storage /rails/log /rails/tmp/pids && \
    chmod -R 755 /rails/storage /rails/log /rails/tmp

# Health check endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:${PORT}/up || exit 1

# Expose port
EXPOSE 80

# Entrypoint script handles database preparation
ENTRYPOINT ["/rails/bin/docker-entrypoint"]

# Start server via Thruster (HTTP accelerator with SSL support)
CMD ["./bin/thrust", "./bin/rails", "server", "-b", "0.0.0.0", "-p", "${PORT:-3000}"]
