import https from 'https';
import http from 'http';

const URLS = [
  'https://f48273c065a4676626.gradio.live',
  'https://91c4dc6f7ca1973b81.gradio.live',
  'https://47a6af0f7993c2d97e.gradio.live',
  'https://3527d5df32e47b4ca9.gradio.live',
];

const SHORT_TEXT = 'Hello, how are you?';
const LONG_TEXT = 'The quick brown fox jumps over the lazy dog. This is a longer text to test translation performance under load. We want to see how many concurrent requests each backend can handle before timing out or failing. Natural language processing models vary in speed depending on input length and hardware configuration.';

function getClient(url) {
  return url.startsWith('https') ? https : http;
}

function fetchJson(url, path, method = 'GET', body = null, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const client = getClient(url);
    const req = client.request({
      hostname: u.hostname,
      port: u.port || 443,
      path,
      method,
      headers: body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {},
      timeout,
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch { reject(new Error('Invalid JSON')); } });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
    if (body) req.write(body);
    req.end();
  });
}

async function translateOne(url, text, src, tgt) {
  const body = JSON.stringify({ data: [text, src, tgt] });
  const json = await fetchJson(url, '/gradio_api/call/translate', 'POST', body, 30000);
  if (json.data) return String(json.data[0]);
  if (json.event_id) {
    const raw = await fetchRaw(url, `/gradio_api/call/translate/${json.event_id}`, 30000);
    const lines = raw.split('\n').filter(l => l.startsWith('data: '));
    const last = lines[lines.length - 1];
    if (last) {
      try { return String(JSON.parse(last.slice(6))[0]); } catch { return raw; }
    }
    throw new Error('No SSE result');
  }
  throw new Error('No result');
}

function fetchRaw(url, path, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const client = getClient(url);
    const req = client.request({
      hostname: u.hostname,
      port: u.port || 443,
      path, method: 'GET', timeout,
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(d));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
    req.end();
  });
}

function pickUrl(index) {
  return URLS[index % URLS.length];
}

async function warmup() {
  console.log('Warming up all 5 backends...');
  const results = await Promise.allSettled(URLS.map(url => translateOne(url, 'test', 'Auto-Detect', 'Telugu')));
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') console.log(`  URL${i + 1}: OK (${r.value.slice(0, 30)}...)`);
    else console.log(`  URL${i + 1}: FAIL - ${r.reason?.message}`);
  });
}

async function testConcurrency(label, text, concurrency) {
  console.log(`\n═══════════════════════════════════════════`);
  console.log(`  ${label} @ ${concurrency} concurrent`);
  console.log(`═══════════════════════════════════════════`);
  const start = Date.now();
  let success = 0, fail = 0, totalTime = 0;
  const errors = {};

  const tasks = [];
  for (let i = 0; i < concurrency; i++) {
    tasks.push((async () => {
      const t0 = Date.now();
      try {
        const url = pickUrl(i);
        await translateOne(url, text, 'Auto-Detect', 'Telugu');
        const elapsed = Date.now() - t0;
        totalTime += elapsed;
        success++;
        return { ok: true, ms: elapsed };
      } catch (e) {
        const elapsed = Date.now() - t0;
        fail++;
        const msg = e.message || 'Unknown';
        errors[msg] = (errors[msg] || 0) + 1;
        return { ok: false, ms: elapsed, error: msg };
      }
    })());
  }

  const results = await Promise.all(tasks);
  const duration = Date.now() - start;
  const avg = success > 0 ? (totalTime / success).toFixed(0) : 'N/A';

  console.log(`  Duration: ${duration}ms`);
  console.log(`  Success: ${success}/${concurrency} (${(success / concurrency * 100).toFixed(0)}%)`);
  console.log(`  Average success time: ${avg}ms`);
  console.log(`  Throughput: ${(success / (duration / 1000)).toFixed(1)} req/s`);
  if (fail > 0) {
    console.log(`  Failures: ${fail}`);
    for (const [msg, count] of Object.entries(errors)) {
      console.log(`    - ${msg}: ${count}`);
    }
  }
  return { success, fail, duration, avgMs: avg, rps: (success / (duration / 1000)).toFixed(1) };
}

async function main() {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║       NLLB LOAD TEST — 5 URLs × Kaggle      ║');
  console.log('╚══════════════════════════════════════════════╝\n');

  await warmup();

  const levels = [5, 10, 25, 50, 75, 100, 150, 200];
  const results = [];

  for (const level of levels) {
    let r;
    r = await testConcurrency('SHORT TEXT', SHORT_TEXT, level);
    results.push({ text: 'short', level, ...r });

    r = await testConcurrency('LONG TEXT', LONG_TEXT, level);
    results.push({ text: 'long', level, ...r });

    if (level <= 50) {
      r = await testConcurrency('MEDIUM TEXT', 'Welcome to our translation platform. We support over 200 languages with fast and accurate translations using state-of-the-art AI technology.', level);
      results.push({ text: 'medium', level, ...r });
    }
  }

  console.log('\n\n╔══════════════════════════════════════════════════════════════════╗');
  console.log('║                       RESULTS SUMMARY                          ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log('Concur | Text   | Success  | Avg(ms) | RPS    | Notes');
  console.log('───────┼────────┼──────────┼─────────┼────────┼────────────────────');
  for (const r of results) {
    const note = r.fail > 0 ? `⚠ ${r.fail} failed` : '✓';
    console.log(`${String(r.level).padStart(5)} | ${r.text.padEnd(6)} | ${String(r.success).padStart(4)}/${String(r.level).padStart(3)}  | ${String(r.avgMs).padStart(6)} | ${String(r.rps).padStart(5)} | ${note}`);
  }
}

main().catch(console.error);
