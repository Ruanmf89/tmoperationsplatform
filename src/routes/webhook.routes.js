const express = require('express');
const env = require('../config/env');
const { asyncHandler } = require('../middleware/asyncHandler');
const { appendWebhookEvent } = require('../lib/store');
const { syncDeals, syncOrganizations, syncActivities, syncLostReasons } = require('../services/sync-service');
const { HttpError } = require('../utils/httpError');

const router = express.Router();

function validateWebhook(req) {
  if (!env.webhookAuthKey) return true;
  const incoming = req.headers[env.webhookAuthHeader];
  if (!incoming || incoming !== env.webhookAuthKey) {
    throw new HttpError(401, 'Webhook do RD CRM inválido: header de autenticação não confere.');
  }
  return true;
}

function detectEntity(eventName = '') {
  const lower = `${eventName}`.toLowerCase();
  if (lower.includes('deal')) return 'deals';
  if (lower.includes('organization') || lower.includes('empresa')) return 'organizations';
  if (lower.includes('task') || lower.includes('activity')) return 'activities';
  if (lower.includes('lost_reason')) return 'lostReasons';
  return 'unknown';
}

router.post('/rdcrm', asyncHandler(async (req, res) => {
  validateWebhook(req);
  const eventName = req.body?.event_name || req.body?.event || req.body?.subscription?.event_name || 'unknown';
  const entity = detectEntity(eventName);
  await appendWebhookEvent({ eventName, entity, payload: req.body });

  if (entity === 'deals') await syncDeals();
  if (entity === 'organizations') await syncOrganizations();
  if (entity === 'activities') await syncActivities();
  if (entity === 'lostReasons') await syncLostReasons();

  res.status(202).json({ ok: true, received: true, eventName, entity });
}));

module.exports = router;
