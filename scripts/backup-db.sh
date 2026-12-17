#!/usr/bin/env bash
# Sao lưu Postgres: pg_dump nén gzip, tuỳ chọn tải lên bucket S3-compatible và xoá bản cũ.
#
#   DATABASE_URL=postgresql://user:pass@host:5432/db ./scripts/backup-db.sh
#
# Biến tuỳ chọn:
#   BACKUP_DIR        thư mục lưu (mặc định ./backups)
#   KEEP_DAYS         số ngày giữ bản cục bộ (mặc định 14)
#   BACKUP_S3_URI     vd. s3://my-bucket/phuong-db  (cần `aws` CLI; kèm AWS_ENDPOINT_URL cho R2)
#
# Lên lịch hằng ngày (cron): 15 3 * * *  cd /path/to/repo && ./scripts/backup-db.sh
# Nếu Postgres managed đã có backup hằng ngày thì dùng cái đó làm chính; script này là bản dự phòng độc lập.
set -euo pipefail

: "${DATABASE_URL:?Cần DATABASE_URL (postgresql://...)}"
# SQLAlchemy dùng "postgresql+psycopg://"; pg_dump chỉ hiểu "postgresql://".
PG_URL="${DATABASE_URL/postgresql+psycopg:/postgresql:}"
DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
mkdir -p "$DIR"
FILE="$DIR/phuong-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"

pg_dump --no-owner --no-privileges "$PG_URL" | gzip -9 > "$FILE"
echo "Đã tạo $FILE ($(du -h "$FILE" | cut -f1))"

if [[ -n "${BACKUP_S3_URI:-}" ]]; then
  aws s3 cp "$FILE" "${BACKUP_S3_URI%/}/$(basename "$FILE")"
  echo "Đã tải lên ${BACKUP_S3_URI%/}/"
fi

find "$DIR" -name 'phuong-*.sql.gz' -mtime +"$KEEP_DAYS" -delete
