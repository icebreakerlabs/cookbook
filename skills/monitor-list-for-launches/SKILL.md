---
name: monitor-list-for-launches
slug: monitor-list-for-launches
description: Get a daily email when someone on your team list posts a product launch or major update.
updated: 2026-12-12
requires: Icebreaker MCP. Pro for a personal list, or a team plan (Starter or higher) for a team list. Manage-members permission on a team list.
---

# Monitor a list for launches

**When to use:** "Ping me when <people> launch something" or "monitor this list for launches".

Icebreaker list monitors send a daily digest (around 9am ET) of activity from
people on a list. This one keeps product launches and updates.

A launch is a reason to reach out, and a way to follow competitors and partners.

A personal list can have a monitor on Pro. A team list needs a team plan
(Starter or higher) on that team and manage-members permission on the list. If
the plan doesn't cover the list, stop and say so.

## Inputs

- **List**: an existing list ID, personal or team.
- **Team domain** from `get_entitlements_tool()` → `company_domain`, for a team list. Leave it out for a personal list.

## 1. Confirm the list

```
get_list_tool(list_id="<id>", teamDomainScope="<team.com>")
```

Confirm it's readable, and whether it's personal or a team list. If they
didn't name a list, ask which one.

## 2. Turn on the monitor

Check for an existing one first (one monitor per list):

```
manage_list_monitor_tool(action="get", list_id="<id>",
  teamDomainScope="<team.com>")
```

Then save. Use this rule unless they ask for a different one:

```
manage_list_monitor_tool(action="save", list_id="<id>",
  teamDomainScope="<team.com>", enabled=true,
  text_rule="Any major product launches or updates")
```

The examples pass `teamDomainScope` for a team list. For a personal list, make
the same calls without `teamDomainScope`, and leave it out of `get_list_tool` too.

If a monitor already exists with a different rule, show both and ask before
overwriting. One list has one monitor.

## 3. Report

- List name, member count, link: `https://app.icebreaker.xyz/teams/<team.com>/lists/<id>`
  for a team list, or `https://app.icebreaker.xyz/lists/<id>` for a personal list.
- The saved rule.
- The digest goes to the signed-in user's Icebreaker account email, daily around 9am ET.
- Turning on a monitor doesn't trigger a fresh scrape, so the first digest may be quiet.

## Adjusting

- Change the filter: `save` again with a new `text_rule`.
- Pause: `save` with `enabled=false` (keeps settings).
