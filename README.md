# owned-by

A zero-dependency static landing page generator for displaying a (sub)domain's owner information. Designed for Cloudflare Pages with zero client-side JavaScript.

## Deploy to Cloudflare Pages

1. Connect this repository in **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages**.
2. Configure the build settings:
   - **Framework preset**: `None`
   - **Build command**: `bun scripts/build.mjs`
   - **Build output directory**: `dist`
3. Add build-time environment variables under **Settings → Variables and Secrets** (`OWNER_NAME` is required; see below).
   - Set `SKIP_DEPENDENCY_INSTALL` to `true`
4. Deploy. Update any variable and trigger a redeployment to update the page.

## Configuration

See [`.env.example`](.env.example) for a full example.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `OWNER_NAME` | Yes | — | Domain owner's name |
| `OWNER_EMAIL` | No | Omitted | Contact email (`mailto:` link); section hidden if unset |
| `SITE_TITLE` | No | `Domain owned by <OWNER_NAME>` | HTML `<title>` |
| `SITE_DESCRIPTION` | No | `This domain is owned by <OWNER_NAME>.` | `<meta name="description">` |
| `SITE_HEADING` | No | `This domain is owned by <OWNER_NAME>` | Main `<h1>` heading |
| `SITE_PARAGRAPHS` | No | `["There is currently no project hosted at this domain."]` | JSON array of paragraph strings |
| `SITE_LINKS` | No | `[]` | JSON array of `{ label, url, icon }` (`website`, `blog`, `github`); a single object is also accepted |
| `FOOTER_TEXT` | No | `Copyright-free and open source on` | Footer text prefix |
| `FOOTER_LINK_TEXT` | No | `GitHub` | Footer link label |
| `FOOTER_LINK_URL` | No | `https://github.com/ihatenodejs/owned-by` | Footer link URL (`http://` or `https://`) |

## Local Development

Requires [Bun](https://bun.sh) 1.0+ (zero `bun install` needed).

```bash
cp .env.example .env
bun run dev
```

This starts a local server at `http://127.0.0.1:3000` with live browser reload whenever `src/`, `public/`, or `.env` changes.

To produce a production build in `dist/`:

```bash
bun run build
```

Run syntax checks and unit tests:

```bash
bun run check
bun test
```
