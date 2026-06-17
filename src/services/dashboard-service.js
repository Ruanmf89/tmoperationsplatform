const env = require('../config/env');
const { readStore } = require('../lib/store');

function getCustomFieldValue(entity, slug) {
  const items = entity.custom_fields || entity.customFields || [];
  const match = items.find((item) => item?.custom_field?.slug === slug || item?.slug === slug);
  return match?.value || null;
}

function inferDealUnit(deal, organizationsById) {
  const direct = getCustomFieldValue(deal, env.unitFieldSlug);
  if (direct) return direct;
  if (deal.organization_id && organizationsById[deal.organization_id]?.tm_unit) return organizationsById[deal.organization_id].tm_unit;
  return 'Não classificada';
}

function inferDealValue(deal) {
  return Number(deal.amount || deal.value || deal.amount_decimal || 0);
}

function inferDealExpectedClose(deal) {
  return deal.expected_close_date || deal.prediction_date || deal.closed_at || null;
}

function dealIsLost(deal) {
  return `${deal.status || ''}`.toLowerCase().includes('lost') || `${deal.status || ''}`.toLowerCase().includes('perd');
}

function dealIsOpen(deal) {
  const status = `${deal.status || ''}`.toLowerCase();
  return !status.includes('lost') && !status.includes('won') && !status.includes('vend');
}

function dealStars(deal) {
  return Number(deal.rating || deal.deal_rating || 0);
}

function buildDashboard(unitFilter) {
  return readStore().then((store) => {
    const organizationsById = Object.fromEntries((store.data.organizations || []).map((org) => [org.id, org]));
    const deals = (store.data.deals || []).map((deal) => ({
      id: deal.id,
      account: deal.name || deal.title || 'Sem nome',
      unit: inferDealUnit(deal, organizationsById),
      stage: deal.stage?.name || deal.stage_name || deal.stage_id || 'Sem etapa',
      stars: dealStars(deal),
      expectedCloseDate: inferDealExpectedClose(deal),
      value: inferDealValue(deal),
      status: deal.status || 'unknown',
      risk: dealStars(deal) >= 4 ? 'Baixo' : dealStars(deal) === 3 ? 'Médio' : 'Alto',
      owner: deal.owner?.name || deal.owner_id || 'Sem owner',
      lostReason: deal.lost_reason?.name || deal.lost_reason_id || '',
      path: getCustomFieldValue(deal, 'caminho') || 'Funil principal',
      organizationId: deal.organization_id || null
    }));

    const filteredDeals = unitFilter && unitFilter !== 'Todas'
      ? deals.filter((deal) => deal.unit === unitFilter)
      : deals;

    const unitsMap = new Map();
    filteredDeals.forEach((deal) => {
      const unit = deal.unit || 'Não classificada';
      if (!unitsMap.has(unit)) {
        unitsMap.set(unit, {
          slug: unit.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-'),
          name: unit,
          meta: 0,
          sales: 0,
          forecast: 0,
          lost: 0,
          risk: 'Baixo',
          stalledDeals: 0,
          conversion: 0,
          adherence: 0,
          compellings: 0
        });
      }
      const row = unitsMap.get(unit);
      if (deal.status.toLowerCase().includes('won') || deal.status.toLowerCase().includes('vend')) row.sales += deal.value;
      if (dealIsOpen(deal)) row.forecast += deal.value;
      if (dealIsLost(deal)) row.lost += 1;
      if (deal.stars <= 2 && dealIsOpen(deal)) row.stalledDeals += 1;
      row.risk = row.stalledDeals >= 4 ? 'Alto' : row.stalledDeals >= 2 ? 'Médio' : row.risk;
    });

    const units = [...unitsMap.values()].map((unit) => ({
      ...unit,
      meta: Math.max(unit.sales + unit.forecast, unit.forecast * 1.05 || 100000),
      conversion: unit.forecast ? Math.min(100, Math.round((unit.sales / Math.max(unit.forecast, 1)) * 100)) : 0,
      adherence: 0,
      compellings: unit.stalledDeals
    }));

    const stagesCounter = new Map();
    filteredDeals.forEach((deal) => {
      const key = deal.stage;
      const current = stagesCounter.get(key) || { name: key, qty: 0, value: 0 };
      current.qty += 1;
      current.value += deal.value;
      stagesCounter.set(key, current);
    });

    const lostReasonsCounter = new Map();
    filteredDeals.filter(deal => deal.lostReason).forEach((deal) => {
      lostReasonsCounter.set(deal.lostReason, (lostReasonsCounter.get(deal.lostReason) || 0) + 1);
    });

    return {
      units,
      stages: [...stagesCounter.values()],
      deals: filteredDeals,
      lostReasons: [...lostReasonsCounter.entries()].map(([name, count]) => ({ name, count })),
      connector: {
        provider: 'api',
        pipelines: store.data.pipelines.length,
        stages: Object.values(store.data.stagesByPipeline || {}).reduce((sum, list) => sum + list.length, 0),
        webhookEnabled: Boolean(env.webhookAuthKey),
        lastSyncAt: store.sync.lastSyncAt
      }
    };
  });
}

module.exports = { buildDashboard };
