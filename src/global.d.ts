// window.pendo exists only on pages where the signed-in layout loaded the agent
// (src/app/(app)/pendo-agent.tsx). Call it with ?. everywhere else.

type PendoMetadataValue = string | number | boolean | null;

type PendoLocationTransform = {
  attr: 'search';
  action: 'ExcludeKeys';
  data: (search: string, url: { pathname: string }) => string[];
};

type PendoOptions = {
  buildId?: string;
  visitor: { id: string } & Record<string, PendoMetadataValue>;
  account?: { id: string } & Record<string, PendoMetadataValue>;
  excludeAllText?: boolean;
  location?: { transforms: PendoLocationTransform[] };
};

type PendoStub = { _q: unknown[][]; [method: string]: unknown };

interface Window {
  pendo?: {
    initialize: (options: PendoOptions) => void;
    identify: (options: Omit<PendoOptions, 'buildId' | 'location' | 'excludeAllText'>) => void;
    clearSession?: () => void;
  };
}
