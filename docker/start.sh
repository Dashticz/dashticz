#!/bin/sh
set -e

# The checkout is bind-mounted from the host, so its custom/ directory is not
# writable by the container's web-server user (www-data, uid 82 on Alpine).
# Reuse the regular write-access helper: it grants www-data group write access
# to custom/ only; application code and .git stay read-only for it.
WRITE_ACCESS=/var/www/html/tools/install-dashticz-write-access.sh
if [ -f "$WRITE_ACCESS" ]; then
    sh "$WRITE_ACCESS" || echo "Warning: could not grant write access to custom/" >&2
    # Files the helper just created (custom.js/custom.css) belong to root inside
    # the container; hand them to the host user that owns custom/.
    CUSTOM_OWNER=$(stat -c %u /var/www/html/custom)
    find /var/www/html/custom -maxdepth 1 -type f -user 0 \
        -exec chown "$CUSTOM_OWNER" {} + || true
fi

# Run both in the background and stop the container as soon as one of them
# stops, so that "restart: unless-stopped" can bring it back (before, nginx kept
# running and answered 502 after PHP-FPM had died).
php-fpm -F &
PHP_PID=$!
nginx -g "daemon off;" &
NGINX_PID=$!
trap 'kill $PHP_PID $NGINX_PID 2>/dev/null; exit 0' TERM INT
while kill -0 $PHP_PID 2>/dev/null && kill -0 $NGINX_PID 2>/dev/null; do
    sleep 2
done
kill $PHP_PID $NGINX_PID 2>/dev/null
exit 1
