const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const apiRoutes = require('./routes');
const { HttpError } = require('./utils/httpError');

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'tm-rdcrm-backend' });
});

app.use('/api', apiRoutes);

app.use((_req, _res, next) => next(new HttpError(404, 'Rota não encontrada')));

app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  res.status(status).json({
    ok: false,
    error: error.message || 'Erro interno do servidor',
    details: error.details || null
  });
});

module.exports = app;
