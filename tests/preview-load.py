"""Compare two preview configs with private local sockets only, as a non-root user.
Run after node build.cjs: python3 tests/preview-load.py path/to/previous.nginx
"""
import gzip
import multiprocessing as mp
import os
from pathlib import Path
import selectors
import socket
import statistics
import subprocess
import sys
import tempfile
import time

REQUEST = b'GET /santa/test/ HTTP/1.1\r\nHost: localhost\r\nAccept-Encoding: gzip\r\n\r\n'
COUNT = 8192
DRIVERS = 3


def client(args):
    path, concurrency, repeats, payload, gate = args
    samples = []
    with selectors.DefaultSelector() as ready:
        sockets = []
        try:
            for _ in range(concurrency):
                s = socket.socket(socket.AF_UNIX)
                s.settimeout(5)
                s.connect(path)
                sockets.append(s)
                s.sendall(REQUEST)
                ready.register(s, selectors.EVENT_READ, [bytearray(), repeats, 0])
            # Confirm every socket was accepted before timing keep-alive traffic.
            for s in sockets:
                warm = bytearray()
                while not warm.endswith(payload):
                    chunk = s.recv(131072)
                    if not chunk or len(warm) > len(payload) + 8192:
                        raise ValueError('invalid warm-up response')
                    warm.extend(chunk)
            gate.wait(timeout=10)
            start = time.perf_counter()
            for key in ready.get_map().values():
                key.data[2] = time.perf_counter()
                key.fileobj.sendall(REQUEST)
            while ready.get_map():
                events = ready.select(5)
                if not events:
                    raise TimeoutError('stalled connections')
                for key, _ in events:
                    s = key.fileobj
                    buf, left, sent = key.data
                    chunk = s.recv(131072)
                    if not chunk:
                        raise EOFError('connection closed')
                    buf.extend(chunk)
                    if len(buf) < len(payload):
                        continue
                    end = buf.find(b'\r\n\r\n') + 4
                    if end < 4 or len(buf) < end + len(payload):
                        continue
                    if (not buf.startswith(b'HTTP/1.1 200 ') or not buf.endswith(payload)
                            or len(buf) != end + len(payload) or b'Content-Encoding: gzip' not in buf[:end]
                            or b'Content-Security-Policy:' not in buf[:end]):
                        raise ValueError('response mismatch')
                    samples.append((time.perf_counter() - sent) * 1000)
                    if left == 1:
                        ready.unregister(s)
                    else:
                        buf.clear()
                        key.data[1:] = left - 1, time.perf_counter()
                        s.sendall(REQUEST)
            return start, time.perf_counter(), samples
        finally:
            for s in sockets:
                s.close()


def run(root, policy, payload, pool, gate):
    path = str(root / 'bench.sock')
    config = root / 'nginx.conf'
    config.write_text(f"""daemon off; master_process off; pid {root}/pid; error_log stderr;
events {{ worker_connections 768; }}
http {{ access_log {root}/access.log; sendfile on; tcp_nopush on; gzip on;
server {{ listen unix:{path} backlog=768; root {root}; index index.php index.html index.htm;
location / {{ try_files $uri $uri/ /index.php?$args; }}
{policy.replace('/var/log/nginx/', str(root) + '/')}
}} }}""")
    proc = subprocess.Popen(['nginx', '-p', str(root), '-c', str(config), '-e', 'stderr'])
    try:
        for _ in range(100):
            if os.path.exists(path):
                break
            time.sleep(.01)
        results = {}
        for n in (32, 128, 256, 512):
            def cpu():
                return int(Path(f'/proc/{proc.pid}/schedstat').read_text().split()[0])
            before = cpu()
            batches = pool.map(client, [
                (path, len(range(i, n, DRIVERS)), COUNT // n, payload, gate)
                for i in range(DRIVERS)
            ])
            # Process CPU includes one warm-up response per socket.
            micros = (cpu() - before) / (COUNT + n) / 1000
            elapsed = max(x[1] for x in batches) - min(x[0] for x in batches)
            times = sorted(t for _, _, samples in batches for t in samples)
            if len(times) != COUNT:
                raise ValueError('incomplete batch')
            results[n] = COUNT / elapsed, times[int(COUNT * .95)], times[int(COUNT * .99)], micros
        return results
    finally:
        proc.terminate()
        proc.wait(timeout=5)


if __name__ == '__main__':
    if os.getuid() == 0:
        raise SystemExit('Use an unprivileged account')
    baseline = Path(sys.argv[1]).read_text()
    current = Path('src/web/preview.nginx').read_text()
    with tempfile.TemporaryDirectory() as tmp, mp.Manager() as manager, mp.Pool(DRIVERS) as pool:
        root = Path(tmp)
        folder = root / 'releases' / ('a' * 40 + '-' + 'b' * 64)
        folder.mkdir(parents=True)
        (root / 'santa').mkdir()
        (root / 'santa/test').symlink_to(folder)
        data = Path('dist/test/index.html').read_bytes()
        (folder / 'index.html').write_bytes(data)
        payload = gzip.compress(data, mtime=0)
        (folder / 'index.html.gz').write_bytes(payload)
        gate = manager.Barrier(DRIVERS)
        trials = {'before': [], 'after': []}
        for i in range(3):
            for label, rules in [('before', baseline), ('after', current)][::(-1)**i]:
                trials[label].append(run(root, rules, payload, pool, gate))
        print('config clients verified rps p95_ms p99_ms nginx_cpu_us (medians)')
        for label, rows in trials.items():
            for n in rows[0]:
                print(label, n, COUNT * len(rows), *(round(statistics.median(col), 2)
                      for col in zip(*(row[n] for row in rows))))
