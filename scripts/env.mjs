import fs from 'node:fs';
import { SUPPORTED_ICONS } from '../src/icons.mjs';

const DEFAULT_PARAGRAPHS = [
  'There is currently no project hosted at this domain.',
];

const DEFAULT_FOOTER_TEXT = 'Copyright-free and open source on';
const DEFAULT_FOOTER_LINK_TEXT = 'GitHub';
const DEFAULT_FOOTER_LINK_URL = 'https://github.com/ihatenodejs/owned-by';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Load a local .env file using Node's built-in loader when present.
 */
export function loadEnvFileIfExists(envPath) {
  if (fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }
}

/**
 * Validate that a URL is well-formed and uses http: or https:.
 */
export function validateHttpUrl(rawUrl, fieldName) {
  if (typeof rawUrl !== 'string' || rawUrl.trim() === '') {
    throw new Error(`${fieldName} must be a non-empty URL string.`);
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`${fieldName} is not a valid URL: "${rawUrl}".`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      `${fieldName} must use http:// or https:// (got "${parsed.protocol}").`,
    );
  }

  return parsed.href;
}

/**
 * Validate an email address string.
 */
function validateEmail(rawEmail) {
  const trimmed = rawEmail.trim();
  if (!EMAIL_RE.test(trimmed)) {
    throw new Error(`OWNER_EMAIL is not a valid email address: "${rawEmail}".`);
  }
  return trimmed;
}

/**
 * Parse a JSON environment variable with clear error reporting.
 */
function parseJson(raw, fieldName) {
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`${fieldName} must be valid JSON: ${err.message}`);
  }
}

/**
 * Parse a JSON array environment variable with clear error reporting.
 */
function parseJsonArray(raw, fieldName) {
  const parsed = parseJson(raw, fieldName);

  if (!Array.isArray(parsed)) {
    throw new Error(`${fieldName} must be a JSON array.`);
  }

  return parsed;
}

function readOptionalString(env, key, fallback) {
  const value = env[key];
  if (value === undefined) {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed === '' ? fallback : trimmed;
}

/**
 * Resolve and validate site configuration from environment variables.
 */
export function resolveConfig(env = process.env) {
  const ownerName = typeof env.OWNER_NAME === 'string' ? env.OWNER_NAME.trim() : '';
  if (!ownerName) {
    throw new Error(
      'Missing required environment variable: OWNER_NAME. Set OWNER_NAME before building.',
    );
  }

  const rawEmail = typeof env.OWNER_EMAIL === 'string' ? env.OWNER_EMAIL.trim() : '';
  const ownerEmail = rawEmail ? validateEmail(rawEmail) : null;

  const title = readOptionalString(env, 'SITE_TITLE', `Domain owned by ${ownerName}`);
  const description = readOptionalString(
    env,
    'SITE_DESCRIPTION',
    `This domain is owned by ${ownerName}.`,
  );
  const heading = readOptionalString(
    env,
    'SITE_HEADING',
    `This domain is owned by ${ownerName}`,
  );

  let paragraphs = DEFAULT_PARAGRAPHS;
  if (env.SITE_PARAGRAPHS !== undefined && env.SITE_PARAGRAPHS.trim() !== '') {
    const parsedParagraphs = parseJsonArray(env.SITE_PARAGRAPHS, 'SITE_PARAGRAPHS');
    paragraphs = parsedParagraphs.map((item, idx) => {
      if (typeof item !== 'string' || item.trim() === '') {
        throw new Error(`SITE_PARAGRAPHS[${idx}] must be a non-empty string.`);
      }
      return item.trim();
    });
  }

  let links = [];
  if (env.SITE_LINKS !== undefined && env.SITE_LINKS.trim() !== '') {
    const rawLinks = parseJson(env.SITE_LINKS, 'SITE_LINKS');
    const parsedLinks =
      rawLinks && typeof rawLinks === 'object' && !Array.isArray(rawLinks)
        ? [rawLinks]
        : rawLinks;
    if (!Array.isArray(parsedLinks)) {
      throw new Error('SITE_LINKS must be a JSON array or link object.');
    }
    links = parsedLinks.map((item, idx) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(`SITE_LINKS[${idx}] must be an object.`);
      }
      const label = typeof item.label === 'string' ? item.label.trim() : '';
      if (!label) {
        throw new Error(`SITE_LINKS[${idx}].label must be a non-empty string.`);
      }
      const url = validateHttpUrl(item.url, `SITE_LINKS[${idx}].url`);
      const icon = typeof item.icon === 'string' ? item.icon.trim() : '';
      if (!SUPPORTED_ICONS.includes(icon)) {
        throw new Error(
          `SITE_LINKS[${idx}].icon "${icon}" is unsupported. Supported icons: ${SUPPORTED_ICONS.join(', ')}.`,
        );
      }
      return { label, url, icon };
    });
  }

  const footerText =
    env.FOOTER_TEXT !== undefined ? env.FOOTER_TEXT.trim() : DEFAULT_FOOTER_TEXT;
  const footerLinkText =
    env.FOOTER_LINK_TEXT !== undefined
      ? env.FOOTER_LINK_TEXT.trim()
      : DEFAULT_FOOTER_LINK_TEXT;
  const footerLinkUrl = footerLinkText
    ? validateHttpUrl(
        readOptionalString(env, 'FOOTER_LINK_URL', DEFAULT_FOOTER_LINK_URL),
        'FOOTER_LINK_URL',
      )
    : '';

  return {
    owner: {
      name: ownerName,
      email: ownerEmail,
    },
    metadata: {
      title,
      description,
    },
    content: {
      heading,
      paragraphs,
    },
    links,
    footer: {
      text: footerText,
      linkText: footerLinkText,
      linkUrl: footerLinkUrl,
    },
  };
}
