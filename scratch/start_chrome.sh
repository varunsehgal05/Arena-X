#!/bin/bash
pkill -x chrome || killall -q chrome || true
sleep 1
rm -f /home/noob/.config/google-chrome/DevToolsActivePort
mkdir -p /home/noob/.config/google-chrome-debug /home/noob/.config/google-chrome

LOG_FILE="/tmp/chrome_dev.log"
rm -f "$LOG_FILE"

# Start chrome in background with nohup and disown
nohup /usr/bin/google-chrome-stable --remote-debugging-port=9222 --user-data-dir=/home/noob/.config/google-chrome-debug --no-first-run --no-default-browser-check > "$LOG_FILE" 2>&1 &
CHROME_PID=$!
disown $CHROME_PID

echo "Chrome started with PID $CHROME_PID. Waiting for port 9222..."
for i in {1..30}; do
  if grep -q "DevTools listening on" "$LOG_FILE"; then
    break
  fi
  sleep 0.5
done

WS_LINE=$(grep "DevTools listening on" "$LOG_FILE")
if [ -n "$WS_LINE" ]; then
  echo "Found listening line: $WS_LINE"
  WS_PATH=$(echo "$WS_LINE" | grep -o "/devtools/browser/[a-zA-Z0-9-]*")
  echo "Extracted WS_PATH: $WS_PATH"
  
  echo "9222" > /home/noob/.config/google-chrome/DevToolsActivePort
  echo "$WS_PATH" >> /home/noob/.config/google-chrome/DevToolsActivePort
  echo "Successfully wrote DevToolsActivePort:"
  cat /home/noob/.config/google-chrome/DevToolsActivePort
else
  echo "Error: Chrome did not start listening in time."
  cat "$LOG_FILE"
fi
