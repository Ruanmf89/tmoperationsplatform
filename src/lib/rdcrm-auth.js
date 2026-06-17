const axios = require('axios');
const env = require('../config/env');
const { HttpError } = require('../utils/httpError');
const { saveOauth, readStore } = require('./store');

function buildAuthorizeUrl(state) {
  if (!env.hasRequiredOauthConfig) {
    throw new HttpError(500, 'Configuração OAuth2 do RD CRM incompleta no servidor.');
  }
  const url = new URL(env.rdcrmAuthorizeUrl);
  url.searchParams.set('client_id', env.rdcrmClientId);
  url.searchParams.set('redirect_uri', env.rdcrmRedirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('state', state);
  if (env.rdcrmScope) url.searchParams.set('scope', env.rdcrmScope);
  return url.toString();
}

async function tokenRequest(payload) {
  const body = new URLSearchParams(payload).toString();
  const response = await axios.post(env.rdcrmTokenUrl, body, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  return response.data;
}

function normalizeTokenResponse(data) {
  const expiresIn = Number(data.expires_in || 7200);
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    tokenType: data.token_type || 'Bearer',
    scope: data.scope || null,
    expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString()
  };
}

async function exchangeCodeForTokens(code) {
  const data = await tokenRequest({
    grant_type: 'authorization_code',
    code,
    client_id: env.rdcrmClientId,
    client_secret: env.rdcrmClientSecret,
    redirect_uri: env.rdcrmRedirectUri
  });
  const tokens = normalizeTokenResponse(data);
  await saveOauth(tokens);
  return tokens;
}

async function refreshAccessToken() {
  const store = await readStore();
  if (!store.oauth.refreshToken) {
    throw new HttpError(401, 'Refresh token do RD CRM não encontrado. Conecte a aplicação novamente.');
  }
  const data = await tokenRequest({
    grant_type: 'refresh_token',
    refresh_token: store.oauth.refreshToken,
    client_id: env.rdcrmClientId,
    client_secret: env.rdcrmClientSecret
  });
  const tokens = normalizeTokenResponse(data);
  await saveOauth(tokens);
  return tokens;
}

async function getValidAccessToken() {
  const store = await readStore();
  if (!store.oauth.accessToken) {
    throw new HttpError(401, 'A conta RD CRM ainda não foi conectada.');
  }
  const expiresAt = store.oauth.expiresAt ? new Date(store.oauth.expiresAt).getTime() : 0;
  const threshold = Date.now() + 60 * 1000;
  if (!expiresAt || expiresAt <= threshold) {
    const refreshed = await refreshAccessToken();
    return refreshed.accessToken;
  }
  return store.oauth.accessToken;
}

module.exports = {
  buildAuthorizeUrl,
  exchangeCodeForTokens,
  refreshAccessToken,
  getValidAccessToken
};
