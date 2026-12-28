import { useState } from 'react';
import { ProtocolHubPage, type ProtocolHubTab } from './ProtocolHubPage';
/** Current V1 launchpad terminal; legacy percentage-based launch UI retired. */
export function LaunchpadPage() {
  const [tab, setTab] = useState<ProtocolHubTab>('launchpad');
  return <ProtocolHubPage activeTab={tab} onTabChange={setTab} />;
}
