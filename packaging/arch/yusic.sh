#!/usr/bin/env sh
set -e
EXTRA_FLAGS=""
case " $* " in
  *" --ozone-platform"*) ;;
  *) EXTRA_FLAGS="--enable-features=UseOzonePlatform --ozone-platform-hint=auto" ;;
esac
exec /opt/yusic/yusic $EXTRA_FLAGS "$@"
