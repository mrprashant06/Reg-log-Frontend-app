// Bulletproof Vite Build Runner for Windows PowerShell
process.env.CI = 'true';

import('vite').then(async (vite) => {
  await vite.build();
}).catch((err) => {
  console.error('Failed to run Vite build:', err);
  process.exit(1);
});
