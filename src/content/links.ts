import { site } from '@/config/site';
import { navigation } from './page';

/** Links of the menu. A section that is switched off disappears from it. */
export const menuLinks = navigation.links.filter(
  ({ href }) => !(href === '#nieuws' && !site.sections.news) && !(href === '#vragen' && !site.sections.questions),
);
