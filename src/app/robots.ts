import type { MetadataRoute } from 'next';
import { addresses } from '@/lib/hosts';

/**
 * Crawlers may read the page, because only then they see that it asks them not to index it.
 * Blocking them here would hide that request.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    host: addresses.indexable ? addresses.membership.origin : undefined,
  };
}
