/**
 * Three addresses in one project: domain (future public site), membership.domain (this page) and members.domain
 * (future dashboard). The name of the domain is a setting, because it has not been chosen yet.
 */
export type Area = 'membership' | 'members' | 'site';

type Environment = Record<string, string | undefined>;

const clean = (host: string): string => host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');

/** Without SITE_DOMAIN the project runs on a computer of a developer. Then every other address shows the membership page. */
export const readDomain = (env: Environment): string | null => clean(env.SITE_DOMAIN ?? '') || null;

/** The part of the project that belongs to a host, or null for a host that is not ours. */
export const areaOf = (host: string, domain: string | null): Area | null => {
  const name = clean(host);
  if (!domain) {
    if (name.startsWith('members.')) return 'members';
    if (name.startsWith('site.')) return 'site';
    return 'membership'; // localhost, membership.localhost, or the address of this computer in the local network
  }
  if (name === `membership.${domain}`) return 'membership';
  if (name === `members.${domain}`) return 'members';
  if (name === domain || name === `www.${domain}`) return 'site';
  return null;
};

const domain = readDomain(process.env);
export const addresses = {
  domain,
  membership: new URL(domain ? `https://membership.${domain}` : 'http://localhost:3000'),
  /** Search engines stay out until the founder approves publication. */
  indexable: Boolean(domain) && process.env.SITE_INDEXABLE === 'true',
};
