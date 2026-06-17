const fs = require('fs/promises');
const path = require('path');
const env = require('../config/env');
const { isoNow } = require('../utils/date');

const defaultState = {
  oauth: {
    accessToken: null,
    refreshToken: null,
    expiresAt: null,
    tokenType: 'Bearer',
    scope: null,
    connectedAt: null,
    accountId: null
  },
  sync: {
    lastSyncAt: null,
    collections: {},
    webhookEvents: []
  },
  data: {
    pipelines: [],
    stagesByPipeline: {},
    deals: [],
    organizations: [],
    activities: [],
    lostReasons: []
  }
};

async function ensureStore() {
  await fs.mkdir(path.dirname(env.storeFile), { recursive: true });
  try {
    await fs.access(env.storeFile);
  } catch {
    await fs.writeFile(env.storeFile, JSON.stringify(defaultState, null, 2));
  }
}

async function readStore() {
  await ensureStore();
  const raw = await fs.readFile(env.storeFile, 'utf8');
  return JSON.parse(raw);
}

async function writeStore(payload) {
  await ensureStore();
  await fs.writeFile(env.storeFile, JSON.stringify(payload, null, 2));
  return payload;
}

async function updateStore(mutator) {
  const current = await readStore();
  const next = await mutator(structuredClone(current));
  return writeStore(next);
}

async function saveOauth(tokens) {
  return updateStore((store) => {
    store.oauth = {
      ...store.oauth,
      ...tokens,
      connectedAt: store.oauth.connectedAt || isoNow()
    };
    return store;
  });
}

async function saveCollection(name, records, extra = {}) {
  return updateStore((store) => {
    store.data[name] = records;
    store.sync.collections[name] = {
      count: Array.isArray(records) ? records.length : Object.keys(records || {}).length,
      syncedAt: isoNow(),
      ...extra
    };
    store.sync.lastSyncAt = isoNow();
    return store;
  });
}

async function appendWebhookEvent(event) {
  return updateStore((store) => {
    store.sync.webhookEvents.unshift({ receivedAt: isoNow(), ...event });
    store.sync.webhookEvents = store.sync.webhookEvents.slice(0, 100);
    return store;
  });
}

module.exports = {
  defaultState,
  ensureStore,
  readStore,
  writeStore,
  updateStore,
  saveOauth,
  saveCollection,
  appendWebhookEvent
};
