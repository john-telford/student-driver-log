// Starting and stopping Pendo's browser agent, and what its URLs may hold.
// Used by pendo-agent.tsx, which decides when.

// Pendo's install snippet: a stub that queues calls until the agent loads.
export function loadPendo(apiKey: string) {
  if (window.pendo) return;
  const stub: PendoStub = { _q: [] };
  for (const m of ['initialize', 'identify', 'updateOptions', 'pageLoad', 'track', 'trackAgent'] as const) {
    stub[m] = (...args: unknown[]) => {
      stub._q[m === 'initialize' ? 'unshift' : 'push']([m, ...args]);
    };
  }
  window.pendo = stub as unknown as Window['pendo'];
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://cdn.pendo.io/agent/static/${apiKey}/pendo.js`;
  document.head.appendChild(script);
}

// Halts all collection in this tab. The agent outlives the component that
// loaded it, because the app navigates without a page load: without this, it
// would keep recording after a parent turns usage data off, and on the public
// pages after sign-out. A later initialize() starts it again.
export function stopPendo() {
  const pendo = window.pendo;
  if (!pendo) return;
  // Still the stub, or calls the agent hasn't run yet: drop them, so a script
  // that finishes loading later has nothing to start.
  if (pendo._q) pendo._q.length = 0;
  // The stub has no teardown; the loaded agent does.
  pendo.teardown?.();
}

// A trip's page carries its database id (/trips/123/edit), and Pendo must
// never get a raw id (INV-7).
export function maskIds(pathname: string): string {
  return pathname.replace(/\/\d+(?=\/|$)/g, '/:id');
}

// Applied by the agent to what it records; the browser's URL doesn't change.
export const locationTransforms: PendoLocationTransform[] = [
  {
    // Password reset links carry a single-use token in the query string
    // (/reset-password?token=...). Keep it out of the URLs Pendo records.
    attr: 'search',
    action: 'ExcludeKeys',
    data: (_search, url) => (url.pathname === '/reset-password' ? ['token'] : []),
  },
  {
    attr: 'pathname',
    action: 'Replace',
    data: (pathname) => maskIds(pathname),
    // 'both': the page URL, and the href of a clicked link (the trip list's Edit).
    target: 'both',
  },
];
