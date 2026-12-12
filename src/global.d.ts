// The Pendo install script in src/app/layout.tsx defines `pendo` on window.
// clearSession isn't stubbed by that script, so it's missing until the agent
// has loaded (or if the agent is blocked); call it with ?.().

type PendoMetadataValue = string | number | boolean | null;

type PendoLocationTransform = {
  attr: 'search';
  action: 'ExcludeKeys';
  data: (search: string, url: { pathname: string }) => string[];
};

type PendoOptions = {
  buildId?: string;
  visitor: { id: string } & Record<string, PendoMetadataValue>;
  location?: { transforms: PendoLocationTransform[] };
};

declare const pendo: {
  initialize: (options: PendoOptions) => void;
  identify: (options: PendoOptions) => void;
  clearSession?: () => void;
};
