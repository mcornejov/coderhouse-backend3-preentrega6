import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Espera hasta que la condición se cumpla o venza el plazo; devuelve si se cumplió. */
export async function waitFor(condicion, plazoMs = 2000) {
  const limite = Date.now() + plazoMs;
  while (!condicion()) {
    if (Date.now() > limite) return false;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return true;
}

/** Pide al sistema un puerto libre. */
export function getFreePort() {
  return new Promise((resolve, reject) => {
    const sonda = net.createServer();
    sonda.once('error', reject);
    sonda.listen(0, () => {
      const { port } = sonda.address();
      sonda.close(() => resolve(port));
    });
  });
}

const SERVER_PATH = fileURLToPath(new URL('../../src/server.js', import.meta.url));

/**
 * Levanta el servidor real (src/server.js) en otro proceso, desde una carpeta temporal: así no
 * lee el archivo .env del proyecto y sus archivos de log quedan fuera del repositorio.
 *
 * @param {Record<string, string>} env variables que se agregan o reemplazan (por ejemplo, NODE_ENV)
 * @returns {Promise<{ base: string, logsDir: string, stdout: () => string, stderr: () => string,
 *   exited: Promise<number|null>, stop: () => Promise<void> }>} se resuelve cuando el servidor
 *   escucha o cuando el proceso termina
 */
export async function startServer(env = {}) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'shipnow-server-'));
  const port = await getFreePort();
  const proceso = spawn(process.execPath, [SERVER_PATH], {
    cwd,
    env: { ...process.env, PORT: String(port), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stdout = '';
  let stderr = '';
  proceso.stdout.on('data', (chunk) => { stdout += chunk; });
  proceso.stderr.on('data', (chunk) => { stderr += chunk; });
  const exited = new Promise((resolve) => proceso.once('exit', resolve));

  await Promise.race([exited, waitFor(() => stdout.includes('escuchando'), 15000)]);

  return {
    base: `http://127.0.0.1:${port}`,
    logsDir: path.join(cwd, 'logs'),
    stdout: () => stdout,
    stderr: () => stderr,
    exited,
    async stop() {
      proceso.kill();
      await exited;
      fs.rmSync(cwd, { recursive: true, force: true });
    },
  };
}
