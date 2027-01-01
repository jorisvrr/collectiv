import { site } from '@/config/site';
import { menuLinks } from '@/content/links';
import { navigation } from '@/content/page';
import { Label, LabelButton, LabelLink } from '../ui/Label';
import styles from './Header.module.css';

/** Navigation, the menu of a phone and the two labels in the lower corners of the hero. */
export function Header() {
  return (
    <>
      <header className={styles.header}>
        <LabelLink text={site.name} href="#begin" className={styles.item} data-entrance="" />
        <nav className={styles.nav} aria-label={navigation.menuLabel}>
          {menuLinks.map(({ href, label }) => (
            <LabelLink key={href} text={label} href={href} quiet className={styles.item} data-entrance="" />
          ))}
          <LabelLink
            text={navigation.invite}
            href="#kennismaken"
            button
            className={styles.invite}
            data-part="invite"
            data-entrance=""
          />
        </nav>
        <LabelButton
          text={navigation.menu}
          quiet
          className={`${styles.item} ${styles.menu}`}
          data-part="menu"
          data-entrance=""
          aria-expanded="false"
          aria-controls="menu"
        />
      </header>
      <div id="menu" className={styles.sheet} data-part="sheet" hidden>
        {menuLinks.map(({ href, menu }) => (
          <a key={href} href={href}>
            {menu}
          </a>
        ))}
        <a href="#kennismaken">{navigation.inviteMenu}</a>
      </div>
      <div className={styles.corners}>
        <Label text={site.city} quiet data-entrance="" />
        <LabelLink text={navigation.invite} href="#kennismaken" button data-entrance="" />
      </div>
    </>
  );
}
