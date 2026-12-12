const net = require('node:net');

/* A free TCP port on 127.0.0.1 (chosen by the OS, so parallel test files
   can not pick the same one). */
function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

/* Resolves as soon as something accepts connections on the port. */
function waitForPort(port, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    (function attempt() {
      const socket = net.connect(port, '127.0.0.1');
      socket.once('connect', () => {
        socket.destroy();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() > deadline) {
          reject(new Error('Nothing listens on port ' + port));
        } else {
          setTimeout(attempt, 50);
        }
      });
    })();
  });
}

module.exports = { freePort, waitForPort };
