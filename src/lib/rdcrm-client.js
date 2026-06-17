const axios = require('axios');
const env = require('../config/env');
const { getValidAccessToken } = require('./rdcrm-auth');
const { HttpError } = require('../utils/httpError');

async function authHeaders() {
  const token = await getValidAccessToken();
  return { Authorization: `Bearer ${token}`, Accept: 'application/json' };
}

async function apiGet(path, params = {}) {
  try {
    const response = await axios.get(`${env.rdcrmApiBaseUrl}${path}`, {
      headers: await authHeaders(),
      params
    });
    return response.data;
  } catch (error) {
    throw normalizeApiError(error, path);
  }
}

async function legacyGet(path, params = {}) {
  try {
    const response = await axios.get(`${env.rdcrmLegacyApiBaseUrl}${path}`, {
      headers: await authHeaders(),
      params
    });
    return response.data;
  } catch (error) {
    throw normalizeApiError(error, path);
  }
}

function normalizeApiError(error, path) {
  const status = error.response?.status || 500;
  const details = error.response?.data || error.message;
  return new HttpError(status, `Falha ao consumir o RD CRM em ${path}`, details);
}

function extractRecords(payload) {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload)) return payload;
  return [];
}

function extractNextPage(payload) {
  return payload?.links?.next || payload?.meta?.next_page || payload?.next_page || null;
}

async function paginateV2(path, params = {}) {
  let pageNumber = 1;
  const pageSize = env.syncPageSize;
  let next = true;
  const all = [];

  while (next) {
    const payload = await apiGet(path, { ...params, 'page[number]': pageNumber, 'page[size]': pageSize });
    const records = extractRecords(payload);
    all.push(...records);
    next = records.length === pageSize;
    pageNumber += 1;
  }

  return all;
}

async function paginateLegacy(path, baseParams = {}) {
  let nextPage = null;
  let page = 1;
  const all = [];
  do {
    const params = nextPage ? { next_page: nextPage } : { page, limit: env.syncPageSize, ...baseParams };
    const payload = await legacyGet(path, params);
    const records = extractRecords(payload);
    all.push(...records);
    nextPage = extractNextPage(payload);
    page += 1;
  } while (nextPage);
  return all;
}

async function listPipelines() {
  return paginateV2('/crm/v2/pipelines');
}

async function listStages(pipelineId) {
  return paginateV2(`/crm/v2/pipelines/${pipelineId}/stages`);
}

async function listDeals(filters = {}) {
  return paginateV2('/crm/v2/deals', filters);
}

async function listOrganizations(filters = {}) {
  return paginateV2('/crm/v2/organizations', filters);
}

async function listLostReasons() {
  return paginateLegacy('/deal_lost_reasons');
}

async function listActivities(params = {}) {
  return paginateLegacy('/activities', params);
}

module.exports = {
  apiGet,
  legacyGet,
  listPipelines,
  listStages,
  listDeals,
  listOrganizations,
  listLostReasons,
  listActivities
};
