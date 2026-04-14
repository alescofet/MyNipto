import { AppModule } from './app/app.module';
import { environment } from './environments/environment';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const safeArgs = args.map(arg => (arg === null || arg === undefined ? 'null' : arg));
  originalConsoleError(...safeArgs);
};

platformBrowserDynamic().bootstrapModule(AppModule)
  .then(() => {
    if (!environment.production && environment.enableDebugLogs) {
      console.log('Main - Bootstrap successful at', new Date().toISOString());
    }
  })
  .catch(err => {
    const safeErr = err ?? new Error('Unknown bootstrap error');
    console.error('Bootstrap error', safeErr);
  });
