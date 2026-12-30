# Scripts

Utility scripts for the actuatorlist project.

## Scripts

- **serve_frontend.ts** - Server entrypoint (Dockerfile CMD, `bun run start`): serves `frontend/dist` and the agent routes
- **validate_actuators.ts** - Reports on the actuator and robot datasets
- **fetch_actuator_images.ts**, **fetch_robot_images.ts** - Self-host product photos from cited pages
- **optimize_actuator_images.ts** - Resizes self-hosted photos to WebP
- **citation-audit.ts** - CI gate for the supply-chain registry citations
- **check_ai_writing.ts** - Checks for em dashes in the codebase (AI writing detector)
- **validate-agents-md.ts** - Validates CLAUDE.md/AGENTS.md has required sections
- **sync_agent_config.ts** - Syncs Claude and Codex skills and subagents (`make sync-agent-config`)
- **check_folder_sizes.sh**, **check_large_files.sh** - Folder file-count and file line-count limits
- **check_docker_smoke.py** - Smokes a locally running production container
- **check_hero_layout.py** - Optional real-Chromium hero layout regression
- **sdk-signals/** - Seeding pipeline for `/sdk` (`make sdk_signals`): collects Reddit, Hacker News, ROS Discourse, maker forum and GitHub posts, matches brands, applies the committed post labels in `labels.json` (read by a reviewer, no model API; `--export` lists unlabelled posts), gates on the 150-post check set and writes `src/sdk/data/`

## Page speed test

Times page loads of a local build in Chromium, before and after a change. It contacts no other host.

```bash
bun run build
make profile_pages ARGS="--json=old.json"      # before: all main pages, desktop and phone
# make the change
bun run build
make profile_pages ARGS="--json=new.json"      # after
make profile_pages ARGS="--compare old.json new.json"
```

| Option | Default | Meaning |
|---|---|---|
| `--pages=/,/robots` | 14 main pages | Paths to load |
| `--device=phone` | `desktop,phone` | The phone has a 4x slower CPU and slow 4G |
| `--runs=5` | 3 | Loads per page; the medians are kept |
| `--json=file` | none | Saves the numbers |
| `--block=Stage-` | none | Leaves out scripts whose URL contains the text |

`CHROME_PATH` picks the Chromium binary. Run both sides on the same idle machine: other work changes the times, but not JS KB.
