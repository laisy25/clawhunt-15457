import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.htm': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.wasm': 'application/wasm',
    '.bin': 'application/octet-stream',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.mp3': 'audio/mpeg',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
};

function send(res, status, text) {
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(text);
}

export function createStaticServer(rootDir) {
    const root = path.resolve(rootDir);
    return http.createServer((req, res) => {
        try {
            if (!req.url) {
                send(res, 400, 'bad request');
                return;
            }
            if (req.method !== 'GET' && req.method !== 'HEAD') {
                send(res, 405, 'method not allowed');
                return;
            }
            const url = new URL(req.url, 'http://localhost');
            let pathname = decodeURIComponent(url.pathname);
            if (pathname === '/favicon.ico') {
                res.writeHead(204);
                res.end();
                return;
            }
            if (pathname.endsWith('/')) {
                pathname += 'index.html';
            }
            const file = path.resolve(root, '.' + pathname);
            if (file !== root && !file.startsWith(root + path.sep)) {
                send(res, 403, 'forbidden');
                return;
            }
            fs.stat(file, (statError, stat) => {
                if (statError || !stat.isFile()) {
                    send(res, 404, 'not found');
                    return;
                }
                const ext = path.extname(file).toLowerCase();
                res.writeHead(200, {
                    'Content-Type': MIME[ext] || 'application/octet-stream',
                    'Content-Length': stat.size,
                    'Cache-Control': 'no-store',
                });
                if (req.method === 'HEAD') {
                    res.end();
                    return;
                }
                const stream = fs.createReadStream(file);
                stream.on('error', () => {
                    if (!res.headersSent) {
                        send(res, 500, 'read error');
                    } else {
                        res.destroy();
                    }
                });
                stream.pipe(res);
            });
        } catch (error) {
            send(res, 500, String(error && error.message ? error.message : error));
        }
    });
}

export async function listenStatic(rootDir, port = 0, host = '127.0.0.1') {
    const server = createStaticServer(rootDir);
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, resolve);
    });
    const address = server.address();
    const actualPort = typeof address === 'object' && address ? address.port : port;
    return {
        server,
        port: actualPort,
        url: `http://${host}:${actualPort}`,
        async close() {
            await new Promise((resolve) => server.close(resolve));
        },
    };
}
