#!/usr/bin/env node

/**
 * Fetch pages from Contentful and print slug/URL + count.
 *
 * Required env vars:
 * - CONTENTFUL_SPACE_ID
 * - CONTENTFUL_DELIVERY_TOKEN
 *
 * Optional env vars:
 * - CONTENTFUL_ENVIRONMENT (default: master)
 * - CONTENTFUL_CONTENT_TYPE (default: page)
 * - CONTENTFUL_BASE_URL (used to print full URL)
 * - CONTENTFUL_LOCALE (default: en-US)
 */

const SPACE_ID = process.env.CONTENTFUL_SPACE_ID;
const DELIVERY_TOKEN = process.env.CONTENTFUL_DELIVERY_TOKEN;
const ENVIRONMENT = process.env.CONTENTFUL_ENVIRONMENT || "master";
const CONTENT_TYPE = process.env.CONTENTFUL_CONTENT_TYPE || "page";
const BASE_URL = process.env.CONTENTFUL_BASE_URL || "";
const LOCALE = process.env.CONTENTFUL_LOCALE || "en-US";

const CANDIDATE_SLUG_FIELDS = ["slug", "urlSlug", "path", "urlPath"];
const CANDIDATE_URL_FIELDS = ["url", "path", "canonicalUrl"];
const PAGE_SIZE = 1000;

function requiredEnv(name, value) {
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
}

function pickField(fields, candidates) {
  for (const key of candidates) {
    const value = fields[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "";
}

function normalizeUrl(baseUrl, slugOrPath) {
  if (!slugOrPath) return "";
  if (/^https?:\/\//.test(slugOrPath)) return slugOrPath;

  const safePath = slugOrPath.startsWith("/") ? slugOrPath : `/${slugOrPath}`;
  if (!baseUrl) return safePath;

  return `${baseUrl.replace(/\/+$/, "")}${safePath}`;
}

async function fetchEntriesPage(skip) {
  const query = new URLSearchParams({
    access_token: DELIVERY_TOKEN,
    content_type: CONTENT_TYPE,
    limit: String(PAGE_SIZE),
    skip: String(skip),
    locale: LOCALE,
    include: "0",
  });

  const endpoint = `https://cdn.contentful.com/spaces/${SPACE_ID}/environments/${ENVIRONMENT}/entries?${query}`;
  const response = await fetch(endpoint);

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Contentful API error (${response.status}): ${details}`);
  }

  return response.json();
}

async function fetchAllEntries() {
  let skip = 0;
  let total = 0;
  const entries = [];

  do {
    const page = await fetchEntriesPage(skip);
    total = page.total || 0;
    entries.push(...(page.items || []));
    skip += PAGE_SIZE;
  } while (entries.length < total);

  return entries;
}

async function main() {
  requiredEnv("CONTENTFUL_SPACE_ID", SPACE_ID);
  requiredEnv("CONTENTFUL_DELIVERY_TOKEN", DELIVERY_TOKEN);

  const entries = await fetchAllEntries();

  if (entries.length === 0) {
    console.log("No entries found.");
    return;
  }

  const rows = entries.map((entry) => {
    const fields = entry.fields || {};
    const slug = pickField(fields, CANDIDATE_SLUG_FIELDS);
    const urlField = pickField(fields, CANDIDATE_URL_FIELDS);
    const pathLike = urlField || slug;
    const fullUrl = normalizeUrl(BASE_URL, pathLike);

    return {
      entryId: entry.sys?.id || "",
      slug,
      url: fullUrl || pathLike,
    };
  });

  rows.sort((a, b) => a.slug.localeCompare(b.slug));

  console.log(`Space: ${SPACE_ID}`);
  console.log(`Environment: ${ENVIRONMENT}`);
  console.log(`Content type: ${CONTENT_TYPE}`);
  console.log(`Locale: ${LOCALE}`);
  console.log("");
  console.log("Pages:");
  console.log("------------------------------------------------------------");
  for (const row of rows) {
    const slugText = row.slug || "(no slug field found)";
    const urlText = row.url || "(no URL/path field found)";
    console.log(`- ${slugText} -> ${urlText} [${row.entryId}]`);
  }
  console.log("------------------------------------------------------------");
  console.log(`Total pages found: ${rows.length}`);
}

main().catch((error) => {
  console.error("Failed to fetch Contentful pages.");
  console.error(error.message || error);
  process.exitCode = 1;
});
