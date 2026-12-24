import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Serves the standalone /kilavuzlar/ 172-page multi-HTML academy tree
      // in dev and copies it cleanly into dist/kilavuzlar/ on production build.
      {
        name: 'serve-and-copy-kilavuzlar',
        configureServer(server) {
          server.middlewares.use('/talas-v2-complete.zip', (req, res, next) => {
            const zipPath = path.resolve(__dirname, 'public', 'talas-v2-complete.zip');
            if (!fs.existsSync(zipPath)) return next();
            const stat = fs.statSync(zipPath);
            const total = stat.size;
            const range = req.headers.range;
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Accept-Ranges', 'bytes');
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('Content-Disposition', 'attachment; filename="talas-v2-complete.zip"');

            if (range) {
              const match = /bytes=(\d*)-(\d*)/.exec(range);
              const start = match && match[1] ? parseInt(match[1], 10) : 0;
              const end = match && match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
              if (start >= total || end < start) {
                res.statusCode = 416;
                res.setHeader('Content-Range', `bytes */${total}`);
                res.end();
                return;
              }
              res.statusCode = 206;
              res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
              res.setHeader('Content-Length', String(end - start + 1));
              fs.createReadStream(zipPath, {start, end}).pipe(res);
              return;
            }

            res.statusCode = 200;
            res.setHeader('Content-Length', String(total));
            fs.createReadStream(zipPath).pipe(res);
          });

          server.middlewares.use('/kilavuzlar', (req, res, next) => {
            const urlPath = (req.url || '/').split('?')[0];
            const safeRel = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '');
            const rootDir = path.resolve(__dirname, 'kilavuzlar');
            let target = path.join(rootDir, safeRel);
            if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
              target = path.join(target, 'index.html');
            }
            if (target.startsWith(rootDir) && fs.existsSync(target) && fs.statSync(target).isFile()) {
              const ext = path.extname(target).toLowerCase();
              res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
              fs.createReadStream(target).pipe(res);
              return;
            }
            next();
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const srcKilavuzlar = path.resolve(__dirname, 'kilavuzlar');
          const distKilavuzlar = path.resolve(distDir, 'kilavuzlar');
          if (fs.existsSync(distDir) && fs.existsSync(srcKilavuzlar)) {
            fs.cpSync(srcKilavuzlar, distKilavuzlar, {recursive: true, force: true});
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', 'three'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
