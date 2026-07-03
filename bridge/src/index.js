/* eslint-disable no-console */
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const { WebSocketServer, WebSocket } = require('ws');

const WEB_PORT = Number(process.env.WEB_PORT || 8787);
const BAUD = Number(process.env.SERIAL_BAUD || 115200);
const SERIAL_PATH = process.argv[2] || process.env.SERIAL_PORT || '';

async function printPortsHint() {
  try {
    const ports = await SerialPort.list();
    console.error('Доступные COM-порты:');
    for (const p of ports) {
      console.error(`- ${p.path} ${p.manufacturer || ''}`);
    }
  } catch {
    console.error('Не удалось получить список портов.');
  }
}

async function openSerialOrExit() {
  const port = new SerialPort({
    path: SERIAL_PATH,
    baudRate: BAUD,
    autoOpen: false,
  });

  await new Promise((resolve, reject) => {
    port.open((err) => (err ? reject(err) : resolve()));
  });

  return port;
}

async function main() {
  if (!SERIAL_PATH) {
    console.error(
      'Укажите порт: `npm start -- COM13` или переменную окружения SERIAL_PORT.'
    );
    await printPortsHint();
    process.exit(1);
  }

  let port;
  try {
    port = await openSerialOrExit();
  } catch (err) {
    console.error('Serial open failed:', err && err.message ? err.message : err);
    await printPortsHint();
    process.exit(1);
  }

  const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

  const wss = new WebSocketServer({ host: '127.0.0.1', port: WEB_PORT });
  const sockets = new Set();

  wss.on('connection', (ws) => {
    sockets.add(ws);
    ws.send(
      JSON.stringify({
        type: 'bridge/hello',
        payload: { baud: BAUD, port: SERIAL_PATH, ts: Date.now() },
      }),
    );

    ws.on('message', (data) => {
      let parsed;
      try {
        parsed = JSON.parse(Buffer.from(data).toString('utf8'));
      } catch {
        ws.send(JSON.stringify({ type: 'bridge/error', payload: { msg: 'Invalid JSON message' } }));
        return;
      }

      if (parsed?.type === 'tx/raw' && typeof parsed.payload?.text === 'string') {
        const text = parsed.payload.text;
        const outbound = text.endsWith('\n') ? text : `${text}\n`;
        port.write(outbound);
      }
    });

    ws.on('close', () => sockets.delete(ws));
  });

  function broadcastTelLine(rawTrimmed) {
    const msg = { type: 'serial/line', payload: { raw: rawTrimmed, ts: Date.now() } };
    const framed = JSON.stringify(msg);
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(framed);
      }
    }
  }

  parser.on('data', (line) => {
    const rawTrimmed =
      typeof line === 'string'
        ? line.trim()
        : Buffer.from(line).toString('utf8').trim();

    broadcastTelLine(rawTrimmed);
  });

  console.error(`[bridge] Listening ws://127.0.0.1:${WEB_PORT} | Serial ${SERIAL_PATH} @ ${BAUD}`);

  port.on('error', (e) => {
    console.error('Serial transport error:', e.message);
  });

  const shutdown = () => {
    try {
      wss.close();
    } finally {
      try {
        port.close();
      } finally {
        process.exit(0);
      }
    }
  };

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, shutdown);
  }
}

main().catch((e) => {
  console.error('Bridge fatal:', e);
  process.exit(1);
});
