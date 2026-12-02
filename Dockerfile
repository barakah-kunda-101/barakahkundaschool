FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    APP_ENV=production \
    BKS_DATA_DIR=/data \
    BKS_STATIC_DIR=/data/static \
    PORT=8000

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY . ./
RUN useradd --create-home --uid 10001 bksapp && mkdir -p /data && chown -R bksapp:bksapp /data
USER bksapp
EXPOSE 8000
CMD ["sh", "-c", "python prepare_hosting.py && python start_server.py"]
