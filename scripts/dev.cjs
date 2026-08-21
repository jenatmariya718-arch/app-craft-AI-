const { spawn } = require('node:child_process');
const net = require('node:net');
const os = require('node:os');

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const findFreePort = port => new Promise(resolve => {
  const server = net.createServer();
  server.once('error', () => resolve(findFreePort(port + 1)));
  server.listen(port, '0.0.0.0', () => server.close(() => resolve(port)));
});

const getNetworkAddress = () => Object.values(os.networkInterfaces())
  .flat()
  .find(address => address && address.family === 'IPv4' && !address.internal)?.address || 'localhost';

const start = async () => {
  const frontendPort = await findFreePort(3000);
  const publicUrl = `http://${getNetworkAddress()}:${frontendPort}`;
  const frontendEnvironment = { ...process.env, VITE_PORT: String(frontendPort), VITE_PUBLIC_APP_URL: publicUrl };
  const processes = [
    spawn(npmCommand, ['run', 'dev:backend'], { stdio: 'inherit' }),
    spawn(npmCommand, ['run', 'dev:frontend'], { stdio: 'inherit', env: frontendEnvironment })
  ];

  console.log(`QR storefront URL: ${publicUrl}`);

  const stopProcesses = () => processes.forEach(child => child.kill('SIGTERM'));
  process.on('SIGINT', stopProcesses);
  process.on('SIGTERM', stopProcesses);
  process.on('exit', stopProcesses);
};

start().catch(error => {
  console.error('Could not start development servers:', error);
  process.exitCode = 1;
});
