const express = require('express');
const authRoutes = require('./auth.routes');
const rdcrmRoutes = require('./rdcrm.routes');
const webhookRoutes = require('./webhook.routes');

const router = express.Router();

router.use('/auth/rdcrm', authRoutes);
router.use('/rdcrm', rdcrmRoutes);
router.use('/webhooks', webhookRoutes);

module.exports = router;
