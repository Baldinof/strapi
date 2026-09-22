export * from '@strapi/core';

// Single-file app facade (also available as `@strapi/strapi/single`).
// Attribute & relation builders live in `@strapi/strapi/attributes`.
// NOTE: re-export from `./single/index`, not `./single` — after the build, a bare `./single`
// resolves to the untyped rollup bundle (`dist/single.js`, no adjacent `.d.ts`), which makes the
// whole single-file API `any` for consumers importing from `@strapi/strapi`. `./single/index`
// resolves to the emitted declarations at `dist/single/index.d.ts`. (Runtime is unaffected — the
// main bundle inlines this module.)
export {
  defineApp,
  defineContentType,
  defineComponent,
  parseDsn,
  routeBuilders,
} from './single/index';

export type {
  SingleAppConfig,
  SingleApp,
  ContentTypeInput,
  ContentTypesInput,
  ContentTypeDefinitionInput,
  ContentTypeHandle,
  ComponentInput,
  ComponentInfo,
  ComponentIcon,
  ComponentsInput,
  ComponentDefinitionInput,
  ComponentHandle,
  ComponentRef,
  RouteBuilders,
  RouteHandler,
  RouteOptions,
  RoutesInput,
  RouteFactoryContext,
  ContentTypeRoutesInput,
  ContentTypeRouteFactoryContext,
  HandlerContext,
  LifecycleHook,
} from './single/index';

export type * from '@strapi/types';
export type * from './cli/types';
