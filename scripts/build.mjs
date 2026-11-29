import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ICONS } from '../src/icons.mjs';
import { loadEnvFileIfExists, resolveConfig } from './env.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escape untrusted strings for safe interpolation into HTML text and attributes.
 */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Render the final static HTML document from config, template, and CSS.
 */
export function renderHtml({ config, template, styles, icons = ICONS }) {
  const paragraphsHtml = config.content.paragraphs
    .map((p) => `          <p>${escapeHtml(p)}</p>`)
    .join('\n');

  const emailHtml = config.owner.email
    ? `          <p>If you have any questions, feel free to reach out to me at <a class="inline-link" href="mailto:${escapeHtml(config.owner.email)}">${escapeHtml(config.owner.email)}</a>.</p>`
    : '';

  const linksHtml =
    config.links.length > 0
      ? [
          '          <div class="links">',
          ...config.links.map((link) => {
            const svg = icons[link.icon];
            if (!svg) {
              throw new Error(`Unsupported icon "${link.icon}".`);
            }
            return `            <a class="link-btn" href="${escapeHtml(link.url)}" rel="noopener noreferrer">${svg}<span>${escapeHtml(link.label)}</span></a>`;
          }),
          '          </div>',
        ].join('\n')
      : '';

  let footerHtml = '';
  if (config.footer.text || config.footer.linkText) {
    const textPart = config.footer.text ? escapeHtml(config.footer.text) : '';
    const linkPart = config.footer.linkText
      ? `<a class="inline-link" href="${escapeHtml(config.footer.linkUrl)}" rel="noopener noreferrer">${escapeHtml(config.footer.linkText)}</a>`
      : '';
    const separator = textPart && linkPart ? ' ' : '';
    footerHtml = `      <footer class="footer">\n        <p>${textPart}${separator}${linkPart}</p>\n      </footer>`;
  }

  const replacements = {
    '{{TITLE}}': escapeHtml(config.metadata.title),
    '{{DESCRIPTION}}': escapeHtml(config.metadata.description),
    '{{STYLES}}': styles.trim(),
    '{{HEADING}}': escapeHtml(config.content.heading),
    '{{PARAGRAPHS}}': paragraphsHtml,
    '{{EMAIL_SECTION}}': emailHtml,
    '{{LINKS_SECTION}}': linksHtml,
    '{{FOOTER_SECTION}}': footerHtml,
  };

  let output = template;
  for (const [token, value] of Object.entries(replacements)) {
    output = output.replace(token, () => value);
  }

  return output.replace(/\n{3,}/g, '\n\n');
}

/**
 * Build the static site into dist/.
 */
export function build({
  rootDir = ROOT_DIR,
  env = process.env,
  loadDotEnv = true,
} = {}) {
  if (loadDotEnv) {
    loadEnvFileIfExists(path.join(rootDir, '.env'));
  }

  const config = resolveConfig(env);
  const template = fs.readFileSync(path.join(rootDir, 'src', 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(rootDir, 'src', 'styles.css'), 'utf8');
  const html = renderHtml({ config, template, styles });

  const distDir = path.join(rootDir, 'dist');
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  const indexPath = path.join(distDir, 'index.html');
  fs.writeFileSync(indexPath, html, 'utf8');

  const publicDir = path.join(rootDir, 'public');
  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, distDir, { recursive: true });
  }

  return { distDir, indexPath, bytes: Buffer.byteLength(html, 'utf8') };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const start = performance.now();
  try {
    const result = build();
    const elapsedMs = (performance.now() - start).toFixed(1);
    const kb = (result.bytes / 1024).toFixed(2);
    console.log(`Built ${result.indexPath} (${kb} KB) in ${elapsedMs} ms`);
  } catch (err) {
    console.error(`Build failed: ${err.message}`);
    process.exit(1);
  }
}
