import http from 'node:http';

export async function startResendTestServer() {
  const messages = [];
  let failNext = false;

  const server = http.createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/emails') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk.toString('utf8');
      });
      req.on('end', () => {
        const authHeader = req.headers.authorization || '';
        if (!authHeader.startsWith('Bearer re_test_')) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ statusCode: 401, message: 'Invalid Resend API key' }));
          return;
        }

        if (failNext) {
          res.writeHead(422, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ statusCode: 422, message: 'Simulated Resend delivery error' }));
          return;
        }

        const parsed = JSON.parse(body || '{}');
        messages.push({
          from: parsed.from,
          to: Array.isArray(parsed.to) ? parsed.to.map((e) => e.toLowerCase()) : [String(parsed.to || '').toLowerCase()],
          subject: parsed.subject || '',
          html: parsed.html || '',
          text: parsed.text || '',
        });

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ id: `email_test_${Date.now()}` }));
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Not found' }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    port,
    messages,
    clearMessages() {
      messages.length = 0;
    },
    setFailMode(val) {
      failNext = Boolean(val);
    },
    getLatestEmail(to) {
      const target = to ? String(to).trim().toLowerCase() : null;
      const filtered = target ? messages.filter((m) => m.to.includes(target)) : messages;
      return filtered[filtered.length - 1] || null;
    },
    extractOtpFromEmail(emailMsg) {
      if (!emailMsg) return null;
      const combined = `${emailMsg.text}\n${emailMsg.html}`;
      const match = combined.match(/verification code:\s*(\d{6})/i) || combined.match(/>\s*(\d{6})\s*</);
      return match ? match[1] : null;
    },
    applyEnv() {
      process.env.RESEND_API_KEY = 're_test_jammit_123456';
      process.env.RESEND_FROM = 'Jammit Test <onboarding@resend.dev>';
      process.env.RESEND_API_URL = `http://127.0.0.1:${port}/emails`;
    },
    clearEnv() {
      delete process.env.RESEND_API_KEY;
      delete process.env.RESEND_FROM;
      delete process.env.RESEND_API_URL;
    },
    async close() {
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
