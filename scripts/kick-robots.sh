#!/usr/bin/env bash
# 📊 Keeps the stats robots on time. GitHub starts scheduled jobs hours late, so the College League robot (always up,
# .github/workflows/scl-schedule.yml) runs this every 10 minutes: a robot whose newest run began 30 or more minutes ago, with
# none going or waiting, is started. A robot turned off in Actions stays off. No secret: uses the job's own GH_TOKEN.
# 🎬 The Plays to watch robot (plays.yml) is kept to every 3 hours the same way.
# 📸 The Season snapshot robot is kept to every 20 minutes, so a season's final tables are saved close to its end (it skips by itself
# when nothing is due).
# 🌐 And the website: a robot's own save can't start the publisher (pages.yml), so when docs/ has a save newer than the last publish, it starts one.
# usage: GH_TOKEN=… GITHUB_REPOSITORY=owner/repo bash scripts/kick-robots.sh      test: node tools/kick-robots-test.mjs
EVERY=${KICK_EVERY:-1740}   # 29 minutes, so three 10-minute readings make a half hour
PLAYS=${KICK_PLAYS:-10740}   # 🎬 Plays to watch: every 3 hours
SNAP=${KICK_SNAP:-1140}      # 📸 Season snapshot: every 20 minutes
now=$(date +%s)
for job in player-leaders.yml:$EVERY archive.yml:$EVERY plays.yml:$PLAYS season-snapshot.yml:$SNAP; do
  wf=${job%:*} every=${job#*:}
  if ! last=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/$wf/runs?per_page=1" --jq '.workflow_runs[0] | "\(.status) \(.created_at | fromdateiso8601)"' 2>/dev/null); then echo "stats robots: couldn't check $wf"; continue; fi
  read -r status at <<< "$last"
  case "$at" in ''|*[!0-9]*) echo "stats robots: couldn't read $wf"; continue;; esac
  if [ "$status" != completed ]; then echo "stats robots: $wf is going"; continue; fi
  if [ $(( now - at )) -lt "$every" ]; then echo "stats robots: $wf ran $(( (now - at) / 60 )) min ago"; continue; fi
  if gh workflow run "$wf" --ref main --repo "$GITHUB_REPOSITORY" >/dev/null 2>&1; then echo "stats robots: started $wf (last began $(( (now - at) / 60 )) min ago)"
  else echo "stats robots: couldn't start $wf"; fi
done
# 🌐 the website: is there a save in docs/ that the last publish may have missed? (2 minutes' grace: a save can land a moment after it was made)
pub=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/pages.yml/runs?per_page=1" --jq '.workflow_runs[0] | "\(.status) \(.created_at | fromdateiso8601)"' 2>/dev/null) || pub=
saved=$(gh api "repos/$GITHUB_REPOSITORY/commits?path=docs&per_page=1" --jq '.[0].commit.committer.date | fromdateiso8601' 2>/dev/null) || saved=
read -r status at <<< "$pub"
case "${at:-x}${saved:-x}" in
  *[!0-9]*) echo "website: couldn't check";;
  *) if [ "$status" = queued ] || [ "$status" = pending ]; then echo "website: a publish is waiting to go"
     elif [ "$saved" -le $(( at - 120 )) ]; then echo "website: up to date"
     elif gh workflow run pages.yml --ref main --repo "$GITHUB_REPOSITORY" >/dev/null 2>&1; then echo "website: started a publish"
     else echo "website: couldn't start a publish"; fi;;
esac
exit 0
