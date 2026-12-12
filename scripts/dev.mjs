// Starts the API (port 4000) and the web app (port 5173) together. Stop both with Ctrl+C.
import { spawn } from 'node:child_process';

const run = (name, dir, script) => {
  const child = spawn('npm', ['--prefix', dir, 'run', script], { stdio: 'inherit', shell: true });
  child.on('exit', (code) => {
    console.log(`${name} stopped (code ${code}).`);
    process.exit(code ?? 0);
  });
  return child;
};

const children = [run('API', 'backend', 'dev'), run('Web', 'frontend', 'dev')];
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => children.forEach((c) => c.kill()));
console.log('\nOpen http://localhost:5173  |  Admin login: admin@example.com / admin12345\n');
