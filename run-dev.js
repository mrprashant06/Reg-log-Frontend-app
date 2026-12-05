// Bulletproof Vite Dev Runner for Windows PowerShell
process.env.CI = 'true';

import('vite').then(async (vite) => {
  const server = await vite.createServer();
  await server.listen();
  server.printUrls();
  server.bindCLIShortcuts({ print: true });
}).catch((err) => {
  console.error('Failed to start Vite dev server:', err);
});
