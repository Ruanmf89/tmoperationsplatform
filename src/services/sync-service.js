const env = require('../config/env');
const { isoDaysAgo } = require('../utils/date');
const { saveCollection, updateStore, readStore } = require('../lib/store');
const rdcrm = require('../lib/rdcrm-client');

function mapUnitFromOrganization(org) {
  const custom = org.custom_fields || org.customFields || [];
  const match = custom.find((item) => item?.custom_field?.slug === env.unitFieldSlug || item?.slug === env.unitFieldSlug);
  return match?.value || null;
}

function mapCnpjFromOrganization(org) {
  const custom = org.custom_fields || org.customFields || [];
  const match = custom.find((item) => item?.custom_field?.slug === env.cnpjFieldSlug || item?.slug === env.cnpjFieldSlug);
  return match?.value || null;
}

async function syncPipelinesAndStages() {
  const pipelines = await rdcrm.listPipelines();
  const stagesByPipeline = {};
  for (const pipeline of pipelines) {
    stagesByPipeline[pipeline.id] = await rdcrm.listStages(pipeline.id);
  }
  await saveCollection('pipelines', pipelines);
  await updateStore((store) => {
    store.data.stagesByPipeline = stagesByPipeline;
    store.sync.collections.stagesByPipeline = {
      count: Object.keys(stagesByPipeline).length,
      syncedAt: new Date().toISOString()
    };
    store.sync.lastSyncAt = new Date().toISOString();
    return store;
  });
  return { pipelines: pipelines.length, stagesByPipeline };
}

async function syncDeals() {
  const deals = await rdcrm.listDeals({ updated_at: `>=${isoDaysAgo(env.syncLookbackDays)}` });
  await saveCollection('deals', deals, { lookbackDays: env.syncLookbackDays });
  return deals;
}

async function syncOrganizations() {
  const organizations = await rdcrm.listOrganizations({ updated_at: `>=${isoDaysAgo(env.syncLookbackDays)}` });
  const normalized = organizations.map((org) => ({
    ...org,
    tm_unit: mapUnitFromOrganization(org),
    cnpj_value: mapCnpjFromOrganization(org)
  }));
  await saveCollection('organizations', normalized, { lookbackDays: env.syncLookbackDays });
  return normalized;
}

async function syncActivities() {
  const activities = await rdcrm.listActivities({ created_at_period: true, start_date: isoDaysAgo(env.syncLookbackDays) });
  await saveCollection('activities', activities, { lookbackDays: env.syncLookbackDays });
  return activities;
}

async function syncLostReasons() {
  const reasons = await rdcrm.listLostReasons();
  await saveCollection('lostReasons', reasons);
  return reasons;
}

async function syncAll(options = {}) {
  const include = {
    deals: options.deals !== false,
    organizations: options.organizations !== false,
    activities: options.activities !== false,
    pipelines: options.pipelines !== false,
    lostReasons: options.lostReasons !== false
  };

  const result = {};
  if (include.pipelines) result.pipelines = await syncPipelinesAndStages();
  if (include.deals) result.deals = await syncDeals();
  if (include.organizations) result.organizations = await syncOrganizations();
  if (include.activities) result.activities = await syncActivities();
  if (include.lostReasons) result.lostReasons = await syncLostReasons();

  const store = await readStore();
  return {
    syncedAt: store.sync.lastSyncAt,
    counts: {
      deals: store.data.deals.length,
      organizations: store.data.organizations.length,
      activities: store.data.activities.length,
      pipelines: store.data.pipelines.length,
      lostReasons: store.data.lostReasons.length
    }
  };
}

module.exports = {
  syncAll,
  syncDeals,
  syncOrganizations,
  syncActivities,
  syncPipelinesAndStages,
  syncLostReasons,
  mapUnitFromOrganization,
  mapCnpjFromOrganization
};
