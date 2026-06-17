const app = require('./app');
const env = require('./config/env');
const { ensureStore } = require('./lib/store');

async function bootstrap() {
  await ensureStore();
  app.listen(env.port, () => {
    console.log(`tm-rdcrm-backend rodando em http://localhost:${env.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Falha ao iniciar o backend', error);
  process.exit(1);
});
