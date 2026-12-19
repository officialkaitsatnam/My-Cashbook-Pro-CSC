#!/usr/bin/env bash
# Fail closed if restricted permissions/services accidentally enter the final APK.
set -euo pipefail
APK="${1:?Pass the APK path}"
[ -f "$APK" ]
TOOLS=$(find "${ANDROID_HOME:?ANDROID_HOME required}/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
[ -x "$TOOLS/aapt" ]
PERMS=$("$TOOLS/aapt" dump permissions "$APK")
MANIFEST=$("$TOOLS/aapt" dump xmltree "$APK" AndroidManifest.xml)
BLOCKED='android\.permission\.(READ_SMS|RECEIVE_SMS|SEND_SMS|RECEIVE_MMS|RECEIVE_WAP_PUSH|READ_CALL_LOG|WRITE_CALL_LOG|PROCESS_OUTGOING_CALLS|BIND_NOTIFICATION_LISTENER_SERVICE|BIND_ACCESSIBILITY_SERVICE)([^A-Z_]|$)'
if printf '%s\n%s\n' "$PERMS" "$MANIFEST" | grep -E "$BLOCKED"; then
  echo "Restricted SMS/call-log/notification/accessibility permission or service found. APK not uploaded." >&2
  exit 1
fi
echo "APK permission safety check passed."
