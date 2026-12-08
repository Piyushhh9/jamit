import net from 'node:net';

export async function startSmtpTestServer() {
  const messages = [];
  let failOnData = false;

  const server = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    let authStage = 0;
    let currentTo = null;
    let dataBuffer = '';

    socket.write('220 127.0.0.1 ESMTP JammitTestSMTP\r\n');

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');

      while (true) {
        if (inData) {
          const endIdx = buffer.indexOf('\r\n.\r\n');
          if (endIdx === -1) {
            break;
          }
          dataBuffer += buffer.slice(0, endIdx);
          buffer = buffer.slice(endIdx + 5);
          inData = false;

          if (failOnData) {
            socket.write('550 5.7.1 Simulated SMTP delivery failure\r\n');
          } else {
            // Unfold quoted-printable soft line breaks cleanly
            const normalizedBody = dataBuffer.replace(/=\r?\n/g, '');
            messages.push({ to: currentTo, raw: normalizedBody });
            socket.write('250 2.0.0 OK queued\r\n');
          }
          dataBuffer = '';
          currentTo = null;
          continue;
        }

        const nlIdx = buffer.indexOf('\r\n');
        if (nlIdx === -1) break;
        const line = buffer.slice(0, nlIdx);
        buffer = buffer.slice(nlIdx + 2);

        if (authStage === 1) {
          authStage = 2;
          socket.write('334 UGFzc3dvcmQ6\r\n');
          continue;
        }
        if (authStage === 2) {
          authStage = 0;
          socket.write('235 2.7.0 Authentication successful\r\n');
          continue;
        }

        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-127.0.0.1\r\n250 AUTH PLAIN LOGIN\r\n');
        } else if (upper.startsWith('AUTH PLAIN')) {
          socket.write('235 2.7.0 Authentication successful\r\n');
        } else if (upper.startsWith('AUTH LOGIN')) {
          authStage = 1;
          socket.write('334 VXNlcm5hbWU6\r\n');
        } else if (upper.startsWith('MAIL FROM:')) {
          socket.write('250 2.1.0 Ok\r\n');
        } else if (upper.startsWith('RCPT TO:')) {
          const match = line.match(/<([^>]+)>/);
          currentTo = match ? match[1].toLowerCase() : line.slice(8).trim();
          socket.write('250 2.1.5 Ok\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          dataBuffer = '';
          socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
        } else if (upper === 'RSET' || upper === 'NOOP') {
          socket.write('250 2.0.0 Ok\r\n');
        } else if (upper === 'QUIT') {
          socket.write('221 2.0.0 Bye\r\n');
          socket.end();
        } else {
          socket.write('250 2.0.0 Ok\r\n');
        }
      }
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    port,
    messages,
    clearMessages() {
      messages.length = 0;
    },
    setFailOnData(val) {
      failOnData = Boolean(val);
    },
    getLatestEmail(to) {
      const target = to ? String(to).trim().toLowerCase() : null;
      const filtered = target ? messages.filter((m) => m.to === target) : messages;
      return filtered[filtered.length - 1] || null;
    },
    extractOtpFromEmail(emailMsg) {
      if (!emailMsg?.raw) return null;
      const textMatch = emailMsg.raw.match(/verification code:\s*(\d{6})/i) || emailMsg.raw.match(/>\s*(\d{6})\s*</);
      return textMatch ? textMatch[1] : null;
    },
    applyEnv() {
      process.env.SMTP_HOST = '127.0.0.1';
      process.env.SMTP_PORT = String(port);
      process.env.SMTP_SECURE = 'false';
      process.env.SMTP_USER = 'smtp-test@jammit.io';
      process.env.SMTP_PASSWORD = 'smtp-test-password';
      process.env.EMAIL_FROM = 'Jammit Test <noreply@jammit.io>';
    },
    clearEnv() {
      delete process.env.SMTP_HOST;
      delete process.env.SMTP_PORT;
      delete process.env.SMTP_SECURE;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASSWORD;
      delete process.env.SMTP_PASS;
    },
    async close() {
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
