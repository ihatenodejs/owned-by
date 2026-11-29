import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import { build } from './build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const RELOAD_ENDPOINT = '/__dev_reload';

const RELOAD_SCRIPT = `<script>
  (() => {
    const source = new EventSource('${RELOAD_ENDPOINT}');
    source.onmessage = (event) => {
      if (event.data === 'reload') window.location.reload();
    };
  })();
</script>`;

/**
 * Inject the SSE live-reload script into an HTML response body for dev mode only.
 */
export function injectReloadScript(html) {
  if (html.includes('</body>')) {
    return html.replace('</body>', `${RELOAD_SCRIPT}\n  </body>`);
  }
  return `${html}\n${RELOAD_SCRIPT}`;
}

/**
 * Resolve a request URL pathname safely inside distDir.
 */
export function resolveStaticPath(distDir, requestUrl = '/') {
  const pathname = decodeURIComponent(requestUrl.split('?')[0]);
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const resolved = path.resolve(distDir, relative);
  const distPrefix = distDir.endsWith(path.sep) ? distDir : `${distDir}${path.sep}`;

  if (resolved !== distDir && !resolved.startsWith(distPrefix)) {
    return null;
  }

  return resolved;
}

function readDevEnv(rootDir, baseEnv) {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) {
    return baseEnv;
  }
  const parsed = parseEnv(fs.readFileSync(envPath, 'utf8'));
  return { ...baseEnv, ...parsed };
}

/**
 * Start the zero-dependency dev server with file watching and SSE hot reload.
 */
export function startDevServer({
  rootDir = ROOT_DIR,
  port = Number(process.env.PORT) || 3000,
  host = process.env.HOST || '127.0.0.1',
} = {}) {
  const baseEnv = { ...process.env };
  const distDir = path.join(rootDir, 'dist');
  const clients = new Set();

  const runBuild = (reason) => {
    const start = performance.now();
    try {
      const env = readDevEnv(rootDir, baseEnv);
      const result = build({ rootDir, env, loadDotEnv: false });
      const elapsedMs = (performance.now() - start).toFixed(1);
      const kb = (result.bytes / 1024).toFixed(2);
      console.log(`[dev] ${reason} -> built ${kb} KB in ${elapsedMs} ms`);
      for (const res of clients) {
        res.write('data: reload\n\n');
      }
      return true;
    } catch (err) {
      console.error(`[dev] Build error: ${err.message}`);
      return false;
    }
  };

  runBuild('initial build');

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (urlPath === RELOAD_ENDPOINT) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }

    let filePath = resolveStaticPath(distDir, req.url || '/');
    let statusCode = 200;

    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      const notFoundPath = path.join(distDir, '404.html');
      if (fs.existsSync(notFoundPath)) {
        filePath = notFoundPath;
        statusCode = 404;
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
        return;
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    if (ext === '.html') {
      const html = injectReloadScript(fs.readFileSync(filePath, 'utf8'));
      res.writeHead(statusCode, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return;
    }

    res.writeHead(statusCode, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(filePath).pipe(res);
  });

  let debounceTimer = null;
  const scheduleRebuild = (filename) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      runBuild(`changed ${filename || 'files'}`);
    }, 80);
  };

  const watchers = [];
  for (const dirName of ['src', 'public']) {
    const target = path.join(rootDir, dirName);
    if (fs.existsSync(target)) {
      watchers.push(
        fs.watch(target, { recursive: true }, (_event, filename) => {
          scheduleRebuild(filename ? `${dirName}/${filename}` : dirName);
        }),
      );
    }
  }

  // Watch root directory (non-recursive) so .env edits/creations trigger rebuilds
  watchers.push(
    fs.watch(rootDir, (_event, filename) => {
      if (filename === '.env') {
        scheduleRebuild('.env');
      }
    }),
  );

  server.listen(port, host, () => {
    console.log(`[dev] Serving dist/ at http://${host}:${port}`);
  });

  const close = () => {
    clearTimeout(debounceTimer);
    for (const watcher of watchers) {
      watcher.close();
    }
    for (const client of clients) {
      client.end();
    }
    clients.clear();
    server.close();
  };

  return { server, close };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const { close } = startDevServer();
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      close();
      process.exit(0);
    });
  }
}
