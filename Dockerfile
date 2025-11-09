# Use the official Python slim image as a lightweight base.
FROM python:3.11-slim

# Keep application code under /app.
WORKDIR /app

# Install libpq and build tools so psycopg can talk to PostgreSQL.
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip once; newer pip versions handle pyproject installations better.
RUN pip install --no-cache-dir --upgrade pip

# Copy the DeepAgents sources into the image.
COPY . /app

# Install Python dependencies (including deepagents itself).
RUN pip install --no-cache-dir .

# Start the FastAPI server by default.
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]

