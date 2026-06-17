const express = require('express');
const crypto = require('crypto');
const env = require('../config/env');
const { asyncHandler } = require('../middleware/asyncHandler');
const { buildAuthorizeUrl, exchangeCodeForTokens } = require('../lib/rdcrm-auth');

const router = express.Router();

router.get('/connect', asyncHandler(async (req, res) => {
  const state = crypto.randomUUID();
  const url = buildAuthorizeUrl(state);
  res.redirect(url);
}));

router.get('/callback', asyncHandler(async (req, res) => {
  const { code, error } = req.query;
  if (error) {
    if (env.frontendErrorUrl) return res.redirect(`${env.frontendErrorUrl}&reason=${encodeURIComponent(error)}`);
    return res.status(400).json({ ok: false, error });
  }
  const tokens = await exchangeCodeForTokens(code);
  if (env.frontendSuccessUrl) return res.redirect(env.frontendSuccessUrl);
  res.json({ ok: true, connected: true, expiresAt: tokens.expiresAt });
}));

module.exports = router;
