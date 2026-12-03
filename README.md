# Cloudgate App SDK

`@cloudgatedevs/cloudgate-app` provides the shared Cloudgate platform APIs without
a back-office layout, widget library or global theme. Its platform APIs and owner
tools share verified source snapshots with the business SDK. It depends only on
the core client, with React as an optional peer dependency.

```js
import { createCloudgatePlatform } from '@cloudgatedevs/cloudgate-app';
const client = createCloudgatePlatform({ idpBaseUrl, apiUrl, gatewayUrl, tenancyName, webAppId, environment: 'sbx' });
await client.initialize();
```

The framework-independent entry needs no React or router. Optional React integration:

```jsx
import { CloudgateAppProvider, CloudgateOwnerAccess, CloudgateOwnerBar } from '@cloudgatedevs/cloudgate-app/react';
import '@cloudgatedevs/cloudgate-app/styles.css';
<CloudgateAppProvider client={client}>
  {isOwnerRoute ? <CloudgateOwnerAccess returnPath="/" /> : <><YourPublicApp /><CloudgateOwnerBar /></>}
</CloudgateAppProvider>
```

Use `useCloudgateApp()` for profile, loading/error, signIn/signOut and permission checks.
Mount `CloudgateOwnerAccess` at `/backoffice` in your own route handling. Visitors see
no Cloudgate bar. The owner signs in there, returns to the public website, and sees
the owner bar. Ordinary signed-in customers see no owner controls. Both
`backoffice.access` and developer or agents access must be granted. The app's own
mobile navigation is independent. `CloudgateTools` is also available as an inline
launcher when a custom owner interface needs it.
The owner bar uses the business SDK's dark toolbar, AI builder, agent avatars and
unread badges, chat bubbles, watch controls, and Metrics app QR dialog for Google
Play, the iOS App Store and AppGallery. Its account menu provides profile details,
Cloudgate account linking and sign-out. The developer workspace can be minimized
and resumed without losing the current draft.

Controls appear only for app users with the existing developer or agent grant;
server checks still enforce linked-account access. The owner runtime is loaded
only for authorized owners. Agent counts refresh through the notification socket
and a one-minute fallback poll; chat polls only while its panel is open. Building
uses Cloudgate's hosted workspace. The stylesheet is scoped to these tools. Public
pages retain their own fonts, colors, navigation and Tailwind theme.

No business sidebar, analytics, user management, admin widgets or template engine
are included. No Tailwind or React Router dependency is installed by this package.
Use the business SDK when a back-office application is appropriate.
SDK updates require a server supporting this package's identity; older servers can
still launch the workspace, but must not offer a replacement business SDK update.

## Develop and build

Use Node.js 22 or newer for development (the runtime package supports Node.js 18+).
From a fresh clone, run `npm ci`, `npm run build`, `npm test` and `npm run typecheck`.
Run `npm run test:browser` with Chrome installed (or set `PLAYWRIGHT_CHANNEL`). It
checks desktop/mobile controls, permission changes, agent chat, store QR codes,
account linking and builder session behavior using local mock services.
`npm run preview:owner` opens a local design review at http://127.0.0.1:4182;
the fixture is labelled as mock data and never changes a real Cloudgate account.
Run `npm pack` from this repository root to create the npm artifact. No sibling
checkout is required for installation, builds, tests or packing.

The npm name stays `@cloudgatedevs/cloudgate-app`; the GitHub repository is
`cloudgatedevs/client-react-app`. Version 0.2.0 adds the shared owner interface.

## Shared platform source

`vendor/cloudgate-platform` is a snapshot of the canonical platform implementation
in `cloudgatedevs/client-react`. `source.json` records the Git commit and SHA-256
hashes. The build verifies the snapshot; do not edit those files independently.
This keeps the repository self-contained without installing the business SDK.

For a platform API change, commit it in the canonical repository, then run:

```sh
npm run sync:platform -- --source ../client-react
npm run build
npm test
```

The shared owner controls live in `vendor/cloudgate-owner-ui`. Update them with
`npm run sync:owner-ui -- --source ../client-react` after committing canonical
changes. The build verifies their hashes, adapts platform/context imports, and
scopes their styles; it never installs the business SDK or imports its pages.
Adapters and account controls in `src/owner/` are maintained here. Review the
adapter and browser tests whenever the snapshot changes. Commit snapshots with
the corresponding app SDK changes.

## Template development

The Customer App and Website templates' `npm run dev:sdk` scripts point at this
sibling repository and build its distribution before starting Vite.
`CLOUDGATE_SDK_PATH` can select another checkout. Rebuild the SDK after changing its
source; Vite serves the resulting distribution. Normal template builds use installed
npm packages. Test the packed artifact before publishing and use a new version for
every release. See `docs/template-rollout.md` in client-react for rollout order.
