"""Run as an unprivileged Linux user with nginx. Only a private Unix socket is used."""
import asyncio
import gzip
import os
from pathlib import Path
import subprocess
import tempfile
import time


async def batch(sock, clients, expected, cached=False):
    latencies = []
    count = 320

    async def client():
        reader, writer = await asyncio.open_unix_connection(sock)
        try:
            for _ in range(count // clients):
                start = time.perf_counter()
                writer.write(b'GET /santa/test/ HTTP/1.1\r\nHost: localhost\r\nAccept-Encoding: gzip\r\n\r\n')
                await writer.drain()
                headers = await reader.readuntil(b'\r\n\r\n')
                if not headers.startswith(b'HTTP/1.1 200 ') or b'Content-Encoding: gzip' not in headers:
                    raise ValueError(headers)
                if cached and b'Cache-Control: private, max-age=30' not in headers:
                    raise ValueError(headers)
                if await reader.readexactly(len(expected)) != expected:
                    raise ValueError('response mismatch')
                latencies.append((time.perf_counter() - start) * 1000)
        finally:
            writer.close()
            await writer.wait_closed()

    start = time.perf_counter()
    await asyncio.gather(*(client() for _ in range(clients)))
    elapsed = time.perf_counter() - start
    print(f'{clients=} verified={len(latencies)} rps={count/elapsed:.0f} p95_ms={sorted(latencies)[303]:.2f}')


def run(root, policy, data):
    folder = root / 'santa/test'
    folder.mkdir(parents=True)
    (folder / 'index.html').write_bytes(data)
    compressed = gzip.compress(data, mtime=0)
    (folder / 'index.html.gz').write_bytes(compressed)
    sock = root / 'bench.sock'
    for label, rules in [('previous', 'gzip_static on; gzip_vary on;'), ('hardened', policy)]:
        print(label)
        config = root / 'nginx.conf'
        config.write_text(f"""daemon off; master_process off; pid {root}/pid; error_log stderr;
events {{}}
http {{ access_log {root}/access.log; sendfile on; gzip on;
server {{ listen unix:{sock}; root {root}; index index.html;
{rules.replace('/var/log/nginx/access.log', str(root / 'access.log'))}
}} }}""")
        proc = subprocess.Popen(['nginx', '-p', str(root), '-c', str(config), '-e', 'stderr'])
        try:
            for _ in range(100):
                if sock.exists():
                    break
                time.sleep(.01)
            for clients in (1, 10, 32):
                asyncio.run(asyncio.wait_for(batch(sock, clients, compressed, label == 'hardened'), 10))
        finally:
            proc.terminate()
            proc.wait(timeout=5)


if __name__ == '__main__':
    if os.getuid() == 0:
        raise SystemExit('Use an unprivileged account')
    with tempfile.TemporaryDirectory() as tmp:
        run(Path(tmp), Path('src/web/preview.nginx').read_text(), Path('dist/test/index.html').read_bytes())
