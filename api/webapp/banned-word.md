---
description: Read the banned word list from the web application, used by guilds when moderating names and profile pictures.
---

# Webapp Banned Word API Endpoints

- **Entity**: BannedWord (`structs.banned_word`)
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: May 13, 2026
{: .cx-spec}

---

## Overview

The seeded list of banned tokens. The webapp uses it to screen planet names before signing, and the database uses it when it generates planet names. The chain does not check this list: its name rules cover length and characters only. See [Names and moderation](../../knowledge/mechanics/ugc-moderation.md) for the full validation pipeline.

---

## Endpoint Summary

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/banned-word/all` | List every banned word | Yes |

---

## Endpoint Details

### GET `/api/banned-word/all`

List every banned word. **Not paginated** — the full list is returned in a single response.

- **ID**: `webapp-banned-word-all`

Takes no path parameters.

---

Responses use the shared envelope (`{ "success": true, "errors": [], "data": [ ...rows ] }`); rows are returned **directly in `data` as a flat array**. See [Web Application API Protocol](../../protocols/webapp-api-protocol.md).
