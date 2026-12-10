
import { DurableObject } from 'cloudflare:workers';

const APP_NAME = 'barakah-kunda-school';
const APP_PORT = 8000;
const IDLE_TIMEOUT_MS = 10 * 60 * 1000;

export class BksMisContainer extends DurableObject {
  starting;

  async fetch(request) {
    this.starting ??= this.startAndWaitForApp().finally(() => {
      this.starting = undefined;
    });
    await this.starting;

    const url = new URL(request.url);
    url.protocol = 'http:';
    url.host = 'container';
    const forwarded = new Request(url, request);
    forwarded.headers.delete('host');
    forwarded.headers.set('x-forwarded-proto', 'https');
    return this.ctx.container.getTcpPort(APP_PORT).fetch(forwarded);
  }

  async startAndWaitForApp() {
    const env = this.env;
    const required = [
      'DATABASE_URL',
      'SECRET_KEY',
      'R2_ACCOUNT_ID',
      'R2_BUCKET_NAME',
      'AWS_ACCESS_KEY_ID',
      'AWS_SECRET_ACCESS_KEY',
    ];
    const missing = required.filter((name) => !env[name]);
    if (missing.length) {
      throw new Error(`Cloudflare secrets are missing: ${missing.join(', ')}`);
    }

  const container = this.ctx.container;
if (!container.running) {
  container.start({
    const container = this.ctx.container;

if (!container.running) {
  container.start({
    image: container.images.base,
    instance: 'basic',
    enableInternet: true,
    env: {
      // Keep your existing environment settings here
    },
  });
}

await container.setInactivityTimeout(IDLE_TIMEOUT_MS);
    // keep all your existing start settings here
  });
}
await container.setInactivityTimeout(IDLE_TIMEOUT_MS);
        image: container.images.base,
        instance: 'basic',
        enableInternet: true,
        env: {
          APP_ENV: 'production',
          DATABASE_URL: env.DATABASE_URL,
          SECRET_KEY: env.SECRET_KEY,
          BKS_DATA_DIR: '/data',
          BKS_STATIC_DIR: '/data/static',
          PORT: String(APP_PORT),
          R2_ACCOUNT_ID: env.R2_ACCOUNT_ID,
          R2_BUCKET_NAME: env.R2_BUCKET_NAME,
          AWS_ACCESS_KEY_ID: env.AWS_ACCESS_KEY_ID,
          AWS_SECRET_ACCESS_KEY: env.AWS_SECRET_ACCESS_KEY,
          SCHOOL_LAT: env.SCHOOL_LAT || '13.276625',
          SCHOOL_LNG: env.SCHOOL_LNG || '-16.651875',
          SCHOOL_RADIUS_M: env.SCHOOL_RADIUS_M || '200',
        },
      });
    }

    const port = container.getTcpPort(APP_PORT);
    let lastError;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      try {
        const response = await port.fetch('http://container/health', {
          signal: AbortSignal.timeout(1000),
        });
        await response.body?.cancel();
        if (response.ok) return;
        lastError = new Error(`Readiness check returned ${response.status}`);
      } catch (error) {
        lastError = error;
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error('The school app did not start. Check Cloudflare Container logs.', {
      cause: lastError,
    });
  }
}

export default {
  fetch(request, env) {
    return env.BKS_SCHOOL_APP.getByName(APP_NAME).fetch(request);
  },
};
