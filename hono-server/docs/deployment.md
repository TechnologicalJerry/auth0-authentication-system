# Deployment Guide

## Production Deployment Options

### 1. Containerized with Docker Compose
To run PostgreSQL, Redis, and Hono server together:
```bash
docker compose up -d --build
```

### 2. Kubernetes Deployment (Manifest Sample)
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: hono-server
spec:
  replicas: 3
  selector:
    matchLabels:
      app: hono-server
  template:
    metadata:
      labels:
        app: hono-server
    spec:
      containers:
        - name: hono-server
          image: auth0-hono-server:latest
          ports:
            - containerPort: 5000
          livenessProbe:
            httpGet:
              path: /api/v1/health/live
              port: 5000
            initialDelaySeconds: 10
            periodSeconds: 15
          readinessProbe:
            httpGet:
              path: /api/v1/health/ready
              port: 5000
            initialDelaySeconds: 5
            periodSeconds: 10
```

### 3. Graceful Shutdown Behavior
The server listens for `SIGTERM` and `SIGINT`:
1. Ceases accepting new connections on the HTTP listener.
2. Drains in-flight requests.
3. Disconnects Redis client cleanly.
4. Closes PostgreSQL Prisma pool.
5. Exits cleanly within the configured safety window (`SHUTDOWN_TIMEOUT_MS`).
