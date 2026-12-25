#!/bin/bash
# Installs the Mac job that sends the birthdays to the Worker. Three runs a day, so a failed one is caught up the same day.
# A run missed while the Mac sleeps starts at wake.
set -euo pipefail
cd "$(dirname "$0")/.."
label=com.fabian.birthday-reminder-sync
plist="$HOME/Library/LaunchAgents/$label.plist"
cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key><array>
    <string>$(command -v node)</string>
    <string>--env-file=$HOME/.config/birthday-reminder/env</string>
    <string>$PWD/bin/sync.js</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>StartCalendarInterval</key><array>
    <dict><key>Hour</key><integer>7</integer><key>Minute</key><integer>20</integer></dict>
    <dict><key>Hour</key><integer>13</integer><key>Minute</key><integer>20</integer></dict>
    <dict><key>Hour</key><integer>19</integer><key>Minute</key><integer>20</integer></dict>
  </array>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/birthday-reminder-sync.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/birthday-reminder-sync.log</string>
</dict></plist>
PLIST
launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$plist"
echo "Installed $label"
