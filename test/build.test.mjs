import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { resolveConfig } from '../scripts/env.mjs';
import { build, escapeHtml, renderHtml } from '../scripts/build.mjs';
import { injectReloadScript, resolveStaticPath } from '../scripts/dev.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

test('resolveConfig applies derived defaults with only OWNER_NAME', () => {
  const config = resolveConfig({ OWNER_NAME: 'Aidan' });
  assert.equal(config.owner.name, 'Aidan');
  assert.equal(config.owner.email, null);
  assert.equal(config.metadata.title, 'Domain owned by Aidan');
  assert.equal(config.metadata.description, 'This domain is owned by Aidan.');
  assert.equal(config.content.heading, 'This domain is owned by Aidan');
  assert.deepEqual(config.content.paragraphs, [
    'There is currently no project hosted at this domain.',
  ]);
  assert.deepEqual(config.links, []);
  assert.equal(config.footer.text, 'Copyright-free and open source on');
  assert.equal(config.footer.linkText, 'GitHub');
  assert.equal(config.footer.linkUrl, 'https://github.com/ihatenodejs/owned-by');
});

test('resolveConfig accepts a single link object in SITE_LINKS', () => {
  const config = resolveConfig({
    OWNER_NAME: 'Aidan',
    SITE_LINKS: '{"label":"My Website","url":"https://p0ntus.com","icon":"website"}',
  });
  assert.deepEqual(config.links, [
    { label: 'My Website', url: 'https://p0ntus.com/', icon: 'website' },
  ]);
});

test('resolveConfig rejects missing OWNER_NAME', () => {
  assert.throws(() => resolveConfig({}), /OWNER_NAME/);
  assert.throws(() => resolveConfig({ OWNER_NAME: '   ' }), /OWNER_NAME/);
});

test('resolveConfig validates OWNER_EMAIL when provided', () => {
  const valid = resolveConfig({
    OWNER_NAME: 'Aidan',
    OWNER_EMAIL: 'aidan@example.com',
  });
  assert.equal(valid.owner.email, 'aidan@example.com');

  assert.throws(
    () => resolveConfig({ OWNER_NAME: 'Aidan', OWNER_EMAIL: 'not-an-email' }),
    /OWNER_EMAIL/,
  );
});

test('resolveConfig validates SITE_PARAGRAPHS JSON and element types', () => {
  assert.throws(
    () => resolveConfig({ OWNER_NAME: 'Aidan', SITE_PARAGRAPHS: '{bad' }),
    /valid JSON/,
  );
  assert.throws(
    () => resolveConfig({ OWNER_NAME: 'Aidan', SITE_PARAGRAPHS: '"not-array"' }),
    /JSON array/,
  );
  assert.throws(
    () => resolveConfig({ OWNER_NAME: 'Aidan', SITE_PARAGRAPHS: '[123]' }),
    /non-empty string/,
  );
});

test('resolveConfig rejects malicious link protocols and unsupported icons', () => {
  assert.throws(
    () =>
      resolveConfig({
        OWNER_NAME: 'Aidan',
        SITE_LINKS: JSON.stringify([
          { label: 'XSS', url: 'javascript:alert(1)', icon: 'website' },
        ]),
      }),
    /http:\/\/ or https:\/\//,
  );

  assert.throws(
    () =>
      resolveConfig({
        OWNER_NAME: 'Aidan',
        SITE_LINKS: JSON.stringify([
          { label: 'Bad Icon', url: 'https://example.com', icon: 'twitter' },
        ]),
      }),
    /unsupported/i,
  );

  assert.throws(
    () =>
      resolveConfig({
        OWNER_NAME: 'Aidan',
        FOOTER_LINK_URL: 'data:text/html,<h1>hi</h1>',
      }),
    /http:\/\/ or https:\/\//,
  );
});

test('renderHtml escapes HTML in all dynamic fields and omits optional sections', () => {
  const config = resolveConfig({
    OWNER_NAME: '<script>alert("xss")</script>',
    SITE_PARAGRAPHS: JSON.stringify(['Hello & "welcome" <user>']),
    FOOTER_TEXT: '',
    FOOTER_LINK_TEXT: '',
  });

  const template = fs.readFileSync(path.join(ROOT_DIR, 'src', 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(ROOT_DIR, 'src', 'styles.css'), 'utf8');
  const html = renderHtml({ config, template, styles });

  assert.ok(!html.includes('<script>alert("xss")</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));
  assert.ok(html.includes('Hello &amp; &quot;welcome&quot; &lt;user&gt;'));
  assert.ok(!html.includes('mailto:'));
  assert.ok(!html.includes('<div class="links">'));
  assert.ok(!html.includes('<footer class="footer">'));
  assert.ok(html.includes('Manrope Variable'));
});

test('escapeHtml handles special characters', () => {
  assert.equal(
    escapeHtml(`&<>"'`),
    '&amp;&lt;&gt;&quot;&#39;',
  );
});

test('build generates dist/index.html and copies public assets', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'owned-by-test-'));
  try {
    fs.cpSync(path.join(ROOT_DIR, 'src'), path.join(tmpDir, 'src'), { recursive: true });
    fs.cpSync(path.join(ROOT_DIR, 'public'), path.join(tmpDir, 'public'), {
      recursive: true,
    });

    const result = build({
      rootDir: tmpDir,
      loadDotEnv: false,
      env: {
        OWNER_NAME: 'Example',
        OWNER_EMAIL: 'example@example.com',
        SITE_LINKS: JSON.stringify([
          { label: 'My Website', url: 'https://example.com', icon: 'website' },
          { label: 'Blog', url: 'https://example.com/blog', icon: 'blog' },
          { label: 'GitHub', url: 'https://github.com/example', icon: 'github' },
        ]),
      },
    });

    assert.ok(fs.existsSync(result.indexPath));
    assert.ok(fs.existsSync(path.join(result.distDir, '_headers')));
    assert.ok(fs.existsSync(path.join(result.distDir, '404.html')));
    assert.ok(
      fs.existsSync(
        path.join(result.distDir, 'fonts', 'manrope-latin-wght-normal.woff2'),
      ),
    );

    const html = fs.readFileSync(result.indexPath, 'utf8');
    assert.ok(html.includes('<title>Domain owned by Example</title>'));
    assert.ok(html.includes('mailto:example@example.com'));
    assert.ok(html.includes('My Website'));
    assert.ok(html.includes('<svg'));
    assert.ok(!html.includes('<script'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('dev helpers inject reload script and prevent path traversal', () => {
  const injected = injectReloadScript('<html><body><h1>Hi</h1></body></html>');
  assert.ok(injected.includes("new EventSource('/__dev_reload')"));
  assert.ok(injected.includes('</body>'));

  const distDir = path.join(ROOT_DIR, 'dist');
  assert.equal(resolveStaticPath(distDir, '/'), path.join(distDir, 'index.html'));
  assert.equal(resolveStaticPath(distDir, '/../package.json'), null);
});
