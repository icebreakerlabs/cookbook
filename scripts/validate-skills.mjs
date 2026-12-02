#!/usr/bin/env node
/**
 * Validate first-party cookbook skills (skills/<slug>/, not skills/community/).
 * Checks SKILL.md frontmatter and that USAGE.md has a summary, what you get,
 * and at least one example ask.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.COOKBOOK_ROOT
  ? path.resolve(process.env.COOKBOOK_ROOT)
  : path.join(__dirname, '..');
const skillsDir = path.join(root, 'skills');

const REQUIRED_SKILL_FIELDS = ['name', 'slug', 'description', 'updated', 'requires'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const errors = [];

function error(file, message) {
  errors.push(`${file}: ${message}`);
}

function parseFrontmatter(raw, file) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!match) {
    error(file, 'missing YAML frontmatter');
    return null;
  }
  const data = {};
  const lines = match[1].split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const kv = /^([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
    if (!kv) {
      error(file, `unparseable frontmatter line: ${line}`);
      i += 1;
      continue;
    }
    const key = kv[1];
    let value = kv[2].trim();
    if (value === '' || value === '|' || value === '>') {
      const isScalar = value === '|' || value === '>';
      const block = [];
      i += 1;
      while (i < lines.length && (/^(\s+|- )/.test(lines[i]) || !lines[i].trim())) {
        const item = /^\s+-\s+(.*)$/.exec(lines[i]);
        if (isScalar) {
          if (lines[i].trim()) block.push(lines[i].trim());
        } else if (item) {
          block.push(unquote(item[1].trim()));
        }
        i += 1;
      }
      data[key] = isScalar ? block.join('\n') : block;
      continue;
    }
    if (value.startsWith('-')) {
      error(file, `unexpected value for ${key}`);
      i += 1;
      continue;
    }
    data[key] = unquote(value);
    i += 1;
  }
  return data;
}

function unquote(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function parseUsage(raw, file) {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    error(file, 'file is empty');
    return null;
  }
  const sections = {};
  const parts = normalized.split(/^## /m);
  for (const part of parts.slice(1)) {
    const nl = part.indexOf('\n');
    const title = (nl === -1 ? part : part.slice(0, nl)).trim().toLowerCase();
    const body = (nl === -1 ? '' : part.slice(nl + 1)).trim();
    sections[title] = body;
  }
  const summary = sections.summary ?? '';
  const whatYouGet = sections['what you get'] ?? '';
  const exampleBody = sections['example asks'] ?? '';
  const exampleAsks = exampleBody
    .split('\n')
    .map((line) => /^\s*[-*]\s+(.*)$/.exec(line)?.[1].trim())
    .filter((line) => line && !line.startsWith('#'));

  if (!summary) error(file, 'missing or empty "## Summary" section');
  if (!whatYouGet) error(file, 'missing or empty "## What you get" section');
  if (exampleAsks.length < 1) error(file, '## Example asks must include at least one bullet');

  return { summary, whatYouGet, exampleAsks };
}

function isValidDate(value) {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === value;
}

function listFirstPartySkillDirs() {
  if (!fs.existsSync(skillsDir)) {
    error('skills/', 'directory is missing');
    return [];
  }
  return fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'community')
    .map((e) => e.name)
    .sort();
}

const slugs = listFirstPartySkillDirs();
const seen = new Map();

if (slugs.length === 0 && errors.length === 0) {
  error('skills/', 'no first-party skill folders found');
}

for (const folder of slugs) {
  const dir = path.join(skillsDir, folder);
  const skillFile = path.join(dir, 'SKILL.md');
  const usageFile = path.join(dir, 'USAGE.md');
  const relSkill = `skills/${folder}/SKILL.md`;
  const relUsage = `skills/${folder}/USAGE.md`;

  if (!SLUG_RE.test(folder)) {
    error(`skills/${folder}/`, `folder name is not a valid slug: ${folder}`);
  }

  if (!fs.existsSync(skillFile)) {
    error(relSkill, 'missing SKILL.md');
    continue;
  }
  const skillRaw = fs.readFileSync(skillFile, 'utf8');
  const fm = parseFrontmatter(skillRaw, relSkill);
  if (!fm) continue;

  for (const field of REQUIRED_SKILL_FIELDS) {
    const value = fm[field];
    if (typeof value !== 'string' || !value.trim()) {
      error(relSkill, `missing or empty required field "${field}"`);
    }
  }

  if (typeof fm.slug === 'string' && fm.slug !== folder) {
    error(relSkill, `slug "${fm.slug}" must equal folder name "${folder}"`);
  }

  if (typeof fm.updated === 'string' && !isValidDate(fm.updated)) {
    error(relSkill, `updated must be a valid YYYY-MM-DD date, got "${fm.updated}"`);
  }

  if (typeof fm.slug === 'string') {
    if (seen.has(fm.slug)) {
      error(relSkill, `duplicate slug "${fm.slug}" (already used in ${seen.get(fm.slug)})`);
    } else {
      seen.set(fm.slug, relSkill);
    }
  }

  if (fm.renamed_from != null) {
    const renamed = Array.isArray(fm.renamed_from) ? fm.renamed_from : [fm.renamed_from];
    for (const old of renamed) {
      if (typeof old !== 'string' || !SLUG_RE.test(old)) {
        error(relSkill, `renamed_from must be a slug, got ${JSON.stringify(old)}`);
      }
    }
  }

  if (!fs.existsSync(usageFile)) {
    error(relUsage, 'missing USAGE.md');
    continue;
  }
  parseUsage(fs.readFileSync(usageFile, 'utf8'), relUsage);
}

if (errors.length) {
  console.error(`Skill validation failed (${errors.length} error${errors.length === 1 ? '' : 's'}):\n`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

console.log(`Validated ${slugs.length} first-party skill${slugs.length === 1 ? '' : 's'}.`);
