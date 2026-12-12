---
name: monitor-list-for-updates
slug: monitor-list-for-updates
description: Get a daily email of everything people on your team list post.
updated: 2026-12-12
requires: Icebreaker MCP. Pro for a personal list, or a team plan (Starter or higher) for a team list. Manage-members permission on a team list.
---

# Monitor a list for updates

**When to use:** "Ping me when <people> post", "monitor this list for updates", or "watch <people>".

Icebreaker list monitors send a daily digest (around 9am ET) of activity from
people on a list. This one includes every post. No text rule.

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

Then save, with no `text_rule`:

```
manage_list_monitor_tool(action="save", list_id="<id>",
  teamDomainScope="<team.com>", enabled=true)
```

The examples pass `teamDomainScope` for a team list. For a personal list, make
the same calls without `teamDomainScope`, and leave it out of `get_list_tool` too.

If a monitor already exists with a text rule, show it and ask before clearing
it. One list has one monitor.

## 3. Report

- List name, member count, link: `https://app.icebreaker.xyz/teams/<team.com>/lists/<id>`
  for a team list, or `https://app.icebreaker.xyz/lists/<id>` for a personal list.
- No text rule. The digest includes all activity on the list.
- The digest goes to the signed-in user's Icebreaker account email, daily around 9am ET.
- Turning on a monitor doesn't trigger a fresh scrape, so the first digest may be quiet.

## Adjusting

- Add a filter later: `save` again with a `text_rule`.
- Pause: `save` with `enabled=false` (keeps settings).
