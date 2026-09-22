/* eslint-disable @typescript-eslint/no-var-requires */
import os from 'os';
import path from 'path';
import { existsSync } from 'fs';
import _ from 'lodash';
import { omit } from 'lodash/fp';
import dotenv from 'dotenv';
import type { Core } from '@strapi/types';
import { strings, importDefault } from '@strapi/utils';

import { getConfigUrls, getAbsoluteAdminUrl, getAbsoluteServerUrl } from './urls';
import loadConfigDir from './config-loader';
import { getDirs } from './get-dirs';

import type { StrapiOptions } from '../Strapi';
import { version as strapiVersion } from '../../package.json';

dotenv.config({ path: process.env.ENV_PATH });

process.env.NODE_ENV = process.env.NODE_ENV || 'development';

const defaultServerConfig = {
  host: process.env.HOST || os.hostname() || 'localhost',
  port: Number(process.env.PORT) || 1337,
  proxy: false,
  cron: { enabled: false },
  dirs: { public: './public' },
  transfer: {
    remote: {
      enabled: true,
    },
  },
  logger: {
    updates: {
      enabled: true,
    },
    startup: {
      enabled: true,
    },
  },
  openapi: {
    'content-api': {
      access: 'disabled',
      route: {
        path: '/openapi.json',
      },
      cache: {
        enabled: true,
        maxAgeMs: 60_000,
        filePath: '.strapi/openapi/content-api.json',
      },
    },
    admin: {
      access: 'disabled',
      route: {
        path: '/openapi.json',
      },
      cache: {
        enabled: true,
        maxAgeMs: 60_000,
        filePath: '.strapi/openapi/admin.json',
      },
    },
  },
} satisfies Partial<Core.Config.Server>;

const defaultConfig = {
  server: defaultServerConfig,
  admin: {} satisfies Partial<Core.Config.Admin>,
  api: {
    rest: {
      prefix: '/api',
    },
  } satisfies Partial<Core.Config.Api>,
};

/**
 * Config carried by a single-file app (see `@strapi/strapi/single`). The app's default export
 * exposes its resolved config on this global symbol; we read it here so the classic CLI
 * (`strapi build`/`develop`/`start`) can boot without a `config/` directory.
 */
const SINGLE_APP_CONFIG = Symbol.for('strapi.single.config');

const loadSingleFileConfig = (distDir: string): Record<string, unknown> | undefined => {
  const indexPath = path.join(distDir || process.cwd(), 'src', 'index.js');
  if (!existsSync(indexPath)) {
    return undefined;
  }
  const appModule = importDefault(indexPath) as Record<PropertyKey, unknown> | undefined;
  return appModule?.[SINGLE_APP_CONFIG] as Record<string, unknown> | undefined;
};

export const loadConfiguration = (opts: StrapiOptions) => {
  const {
    appDir,
    distDir,
    autoReload = false,
    serveAdminPanel = true,
    config: programmaticConfig,
  } = opts;

  const pkgJSON = require(path.resolve(appDir, 'package.json'));

  // Single-file apps (package.json `strapi.single: true`) provide their config from the app
  // module itself rather than a `config/` directory. Gated by the marker so normal apps are
  // untouched (we never eagerly require their src/index here).
  const singleFileConfig =
    _.get(pkgJSON, 'strapi.single') === true ? loadSingleFileConfig(distDir) : undefined;

  const configDir = path.resolve(distDir || process.cwd(), 'config');

  const rootConfig = {
    launchedAt: Date.now(),
    autoReload,
    environment: process.env.NODE_ENV,
    uuid: _.get(pkgJSON, 'strapi.uuid'),
    installId: _.get(pkgJSON, 'strapi.installId'),
    packageJsonStrapi: _.omit(_.get(pkgJSON, 'strapi', {}), 'uuid'),
    info: {
      ...pkgJSON,
      strapi: strapiVersion,
    },
    admin: {
      serveAdminPanel,
    },
  };

  // See packages/core/core/src/domain/module/index.ts for plugin config loading
  const baseConfig = omit('plugins', loadConfigDir(configDir)); // plugin config will be loaded later

  const envDir = path.resolve(configDir, 'env', process.env.NODE_ENV as string);
  const envConfig = loadConfigDir(envDir);

  // Precedence (low → high): defaults, `config/` dir, single-file app config, env-specific
  // config, then any config passed programmatically to `createStrapi`.
  const config = _.merge(
    rootConfig,
    defaultConfig,
    baseConfig,
    singleFileConfig ?? {},
    envConfig,
    programmaticConfig ?? {}
  );

  const { serverUrl, adminUrl } = getConfigUrls(config);

  const serverAbsoluteUrl = getAbsoluteServerUrl(config);
  const adminAbsoluteUrl = getAbsoluteAdminUrl(config);

  const sameOrigin = new URL(adminAbsoluteUrl).origin === new URL(serverAbsoluteUrl).origin;

  const adminPath = sameOrigin
    ? adminUrl.replace(strings.getCommonPath(serverUrl, adminUrl), '')
    : new URL(adminUrl).pathname;

  _.set(config, 'server.url', serverUrl);
  _.set(config, 'server.absoluteUrl', serverAbsoluteUrl);
  _.set(config, 'admin.url', adminUrl);
  _.set(config, 'admin.path', adminPath);
  _.set(config, 'admin.absoluteUrl', adminAbsoluteUrl);
  _.set(config, 'dirs', getDirs(opts, config));

  return config;
};
