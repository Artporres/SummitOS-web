import { routeSources } from '../data/routeSources';

/** Data services whose address shows nothing useful in a browser */
const SERVICE_SITES: Record<string, string> = {
  'api.open-meteo.com': 'open-meteo.com',
  'geocoding-api.open-meteo.com': 'open-meteo.com',
  'api.opentopodata.org': 'opentopodata.org',
  'overpass-api.de': 'openstreetmap.org',
};

/** One link per website: many routes were checked against several pages of the same one */
export function sourceSites(routeId: string): { site: string; url: string }[] {
  const sites = new Map<string, string>();
  for (const url of routeSources[routeId] ?? []) {
    const { hostname } = new URL(url);
    const service = SERVICE_SITES[hostname];
    const site = service ?? hostname.replace(/^www\./, '');
    if (!sites.has(site)) sites.set(site, service ? `https://${service}` : url);
  }
  return [...sites].map(([site, url]) => ({ site, url }));
}
