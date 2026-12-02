#!/bin/sh
set -eu

: "${R2_ACCOUNT_ID:?Set R2_ACCOUNT_ID in Cloudflare Worker secrets}"
: "${R2_BUCKET_NAME:?Set R2_BUCKET_NAME in Cloudflare Worker secrets}"
: "${AWS_ACCESS_KEY_ID:?Set AWS_ACCESS_KEY_ID in Cloudflare Worker secrets}"
: "${AWS_SECRET_ACCESS_KEY:?Set AWS_SECRET_ACCESS_KEY in Cloudflare Worker secrets}"

mkdir -p /data/static/uploads
/usr/local/bin/tigrisfs \
  --endpoint "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" \
  --region auto -f "$R2_BUCKET_NAME" /data/static/uploads &
R2_FUSE_PID=$!

attempt=0
until mountpoint -q /data/static/uploads; do
  if ! kill -0 "$R2_FUSE_PID" 2>/dev/null; then
    echo 'R2 mount exited before it was ready.' >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 30 ]; then
    echo 'Timed out while mounting the R2 uploads bucket.' >&2
    exit 1
  fi
  sleep 1
done

mkdir -p /data/static/uploads/students /data/static/uploads/events
python prepare_hosting.py
exec python start_server.py
