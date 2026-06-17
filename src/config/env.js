const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const required = ['RDCRM_CLIENT_ID', 'RDCRM_CLIENT_SECRET', 'RDCRM_REDIRECT_URI'];

const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appBaseUrl: process.env.APP_BASE_URL || 'http://localhost:3000',
  frontendSuccessUrl: process.env.FRONTEND_SUCCESS_URL || '',
  frontendErrorUrl: process.env.FRONTEND_ERROR_URL || '',
  rdcrmClientId: process.env.RDCRM_CLIENT_ID || '',
  rdcrmClientSecret: process.env.RDCRM_CLIENT_SECRET || '',
  rdcrmRedirectUri: process.env.RDCRM_REDIRECT_URI || '',
  rdcrmAuthorizeUrl: process.env.RDCRM_AUTHORIZE_URL || 'https://api.rd.services/auth/dialog',
  rdcrmTokenUrl: process.env.RDCRM_TOKEN_URL || 'https://api.rd.services/auth/token',
  rdcrmApiBaseUrl: process.env.RDCRM_API_BASE_URL || 'https://api.rd.services',
  rdcrmLegacyApiBaseUrl: process.env.RDCRM_LEGACY_API_BASE_URL || 'https://crm.rdstation.com/api/v1',
  rdcrmScope: process.env.RDCRM_SCOPE || 'crm',
  webhookAuthHeader: (process.env.RDCRM_WEBHOOK_AUTH_HEADER || 'x-rd-webhook-key').toLowerCase(),
  webhookAuthKey: process.env.RDCRM_WEBHOOK_AUTH_KEY || '',
  unitFieldSlug: process.env.RDCRM_UNIT_FIELD_SLUG || 'unidade',
  cnpjFieldSlug: process.env.RDCRM_CNPJ_FIELD_SLUG || 'cnpj',
  syncPageSize: Number(process.env.RDCRM_SYNC_PAGE_SIZE || 100),
  syncLookbackDays: Number(process.env.RDCRM_SYNC_LOOKBACK_DAYS || 120),
  storeFile: path.resolve(process.cwd(), process.env.STORE_FILE || './src/data/store.json')
};

env.hasRequiredOauthConfig = required.every((key) => Boolean(process.env[key]));

module.exports = env;
