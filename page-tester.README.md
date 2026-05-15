# Contentful Page Tester

Small script to list pages stored in Contentful and verify count.

## What it prints
- Page slug (best effort from common fields like `slug`, `urlSlug`, `path`)
- URL/path (from `url`, `path`, `canonicalUrl`, or derived from slug)
- Entry ID
- Total number of pages found

## Requirements
- Node.js 18+ (uses built-in `fetch`)
- A Contentful Content Delivery API token

## Environment variables
Required:
- `CONTENTFUL_SPACE_ID`
- `CONTENTFUL_DELIVERY_TOKEN`

Optional:
- `CONTENTFUL_ENVIRONMENT` (default: `master`)
- `CONTENTFUL_CONTENT_TYPE` (default: `page`)
- `CONTENTFUL_LOCALE` (default: `en-US`)
- `CONTENTFUL_BASE_URL` (example: `https://cdn.contentful.com`)

## Run
From the `notebook/random` folder:

```bash
CONTENTFUL_SPACE_ID=your_space_id \
CONTENTFUL_DELIVERY_TOKEN=your_delivery_token \
CONTENTFUL_ENVIRONMENT=master \
CONTENTFUL_CONTENT_TYPE=page \
CONTENTFUL_LOCALE=en-US \
CONTENTFUL_BASE_URL=https://www.example.com \
node page-tester.cjs
```

## Notes
- If your page model uses different field names, update `CANDIDATE_SLUG_FIELDS` and `CANDIDATE_URL_FIELDS` in `page-tester.cjs`.
- For quick verification, compare `Total pages found` with expected count in Contentful.
