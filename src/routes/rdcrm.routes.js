const express = require('express');
const { asyncHandler } = require('../middleware/asyncHandler');
const { readStore } = require('../lib/store');
const { buildDashboard } = require('../services/dashboard-service');
const { syncAll, syncDeals, syncOrganizations, syncActivities, syncPipelinesAndStages, syncLostReasons } = require('../services/sync-service');

const router = express.Router();

router.get('/status', asyncHandler(async (_req, res) => {
  const store = await readStore();
  res.json({
    ok: true,
    connected: Boolean(store.oauth.accessToken),
    oauth: {
      connectedAt: store.oauth.connectedAt,
      expiresAt: store.oauth.expiresAt,
      hasRefreshToken: Boolean(store.oauth.refreshToken)
    },
    sync: store.sync
  });
}));

router.get('/dashboard', asyncHandler(async (req, res) => {
  const data = await buildDashboard(req.query.unit);
  res.json(data);
}));

router.get('/deals', asyncHandler(async (req, res) => {
  const store = await readStore();
  let deals = store.data.deals || [];
  if (req.query.status) deals = deals.filter((item) => `${item.status}`.toLowerCase() === `${req.query.status}`.toLowerCase());
  res.json({ items: deals, count: deals.length });
}));

router.get('/organizations', asyncHandler(async (_req, res) => {
  const store = await readStore();
  res.json({ items: store.data.organizations || [], count: (store.data.organizations || []).length });
}));

router.get('/activities', asyncHandler(async (_req, res) => {
  const store = await readStore();
  res.json({ items: store.data.activities || [], count: (store.data.activities || []).length });
}));

router.get('/pipelines', asyncHandler(async (_req, res) => {
  const store = await readStore();
  res.json({ items: store.data.pipelines || [], count: (store.data.pipelines || []).length });
}));

router.get('/stages', asyncHandler(async (req, res) => {
  const store = await readStore();
  const pipelineId = req.query.pipeline_id;
  const items = pipelineId ? (store.data.stagesByPipeline || {})[pipelineId] || [] : store.data.stagesByPipeline || {};
  res.json({ items });
}));

router.get('/lost-reasons', asyncHandler(async (_req, res) => {
  const store = await readStore();
  res.json({ items: store.data.lostReasons || [], count: (store.data.lostReasons || []).length });
}));

router.post('/sync', asyncHandler(async (req, res) => {
  const result = await syncAll(req.body || {});
  res.json({ ok: true, ...result });
}));

router.post('/sync/deals', asyncHandler(async (_req, res) => {
  const deals = await syncDeals();
  res.json({ ok: true, count: deals.length });
}));

router.post('/sync/organizations', asyncHandler(async (_req, res) => {
  const organizations = await syncOrganizations();
  res.json({ ok: true, count: organizations.length });
}));

router.post('/sync/activities', asyncHandler(async (_req, res) => {
  const activities = await syncActivities();
  res.json({ ok: true, count: activities.length });
}));

router.post('/sync/pipelines', asyncHandler(async (_req, res) => {
  const payload = await syncPipelinesAndStages();
  res.json({ ok: true, count: payload.pipelines });
}));

router.post('/sync/lost-reasons', asyncHandler(async (_req, res) => {
  const items = await syncLostReasons();
  res.json({ ok: true, count: items.length });
}));

module.exports = router;
