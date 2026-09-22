import type { Core } from '@strapi/types';

import loadSrcIndex from './src-index';
import loadAPIs from './apis';
import loadMiddlewares from './middlewares';
import loadComponents from './components';
import loadPolicies from './policies';
import loadPlugins from './plugins';
import loadSanitizers from './sanitizers';
import loadValidators from './validators';

// Global symbol set by `@strapi/strapi`'s single-file facade (`defineApp`) on the app module. It
// registers the app's content-types during this loader phase — before plugin register lifecycles —
// so plugins (i18n, review-workflows, …) extend them like file-based content-types.
const SINGLE_APP_REGISTER = Symbol.for('strapi.single.register');

export async function loadApplicationContext(strapi: Core.Strapi) {
  await Promise.all([
    loadSrcIndex(strapi),
    loadSanitizers(strapi),
    loadValidators(strapi),
    loadPlugins(strapi),
    loadAPIs(strapi),
    loadComponents(strapi),
    loadMiddlewares(strapi),
    loadPolicies(strapi),
  ]);

  // `loadSrcIndex` has set `strapi.app` by now; let a single-file app register its content-types.
  const registerSingleFileContentTypes = (strapi.app as Record<PropertyKey, unknown> | undefined)?.[
    SINGLE_APP_REGISTER
  ];
  if (typeof registerSingleFileContentTypes === 'function') {
    await registerSingleFileContentTypes(strapi);
  }
}
