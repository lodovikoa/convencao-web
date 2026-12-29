import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => {
  console.error('[Bootstrap Error]', err instanceof Error ? err.message : 'Falha ao iniciar');

  const root = document.querySelector('app-root');
  if (root) {
    root.innerHTML = '<p>Não foi possível iniciar a aplicação. Recarregue a página.</p>';
  }
});

// bootstrapApplication(App, appConfig)
//   .catch((err) => console.error(err));
