import { AppModule } from './app/app.module';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const safeArgs = args.map(arg => (arg === null || arg === undefined ? 'null' : arg));
  originalConsoleError(...safeArgs);
};

console.log('Main - *** BOOTSTRAP STARTING ***');
console.log('Main - Bootstrap timestamp:', new Date().toISOString());

platformBrowserDynamic().bootstrapModule(AppModule)
  .then(() => {
    console.log('Main - *** BOOTSTRAP SUCCESSFUL ***');
    console.log('Main - Bootstrap success timestamp:', new Date().toISOString());
  })
  .catch(err => {
    const safeErr = err ?? new Error('Unknown bootstrap error');
    console.error('Main - *** BOOTSTRAP ERROR ***', safeErr);
    console.error('Main - Bootstrap error timestamp:', new Date().toISOString());
  });
