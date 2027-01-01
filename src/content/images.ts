import type { StaticImageData } from 'next/image';
import beurs from '@/assets/images/beurs.webp';
import beursSmall from '@/assets/images/beurs-480.webp';
import bloemist from '@/assets/images/bloemist.webp';
import bloemistSmall from '@/assets/images/bloemist-480.webp';
import boek from '@/assets/images/boek.webp';
import boekSmall from '@/assets/images/boek-480.webp';
import bril from '@/assets/images/bril.webp';
import brilSmall from '@/assets/images/bril-480.webp';
import juweel from '@/assets/images/juweel.webp';
import juweelSmall from '@/assets/images/juweel-480.webp';
import kleermaker from '@/assets/images/kleermaker.webp';
import kleermakerSmall from '@/assets/images/kleermaker-480.webp';
import knoop from '@/assets/images/knoop.webp';
import knoopSmall from '@/assets/images/knoop-480.webp';
import kop from '@/assets/images/kop.webp';
import kopSmall from '@/assets/images/kop-480.webp';
import objectRest from '@/assets/images/object-rest.webp';
import objectStart from '@/assets/images/object-start.webp';
import portret from '@/assets/images/portret-1024.webp';
import portretMedium from '@/assets/images/portret-800.webp';
import portretSmall from '@/assets/images/portret-480.webp';
import samen from '@/assets/images/samen.webp';
import samenSmall from '@/assets/images/samen-480.webp';
import stolp from '@/assets/images/stolp.webp';
import stolpSmall from '@/assets/images/stolp-480.webp';
import tafel from '@/assets/images/tafel.webp';
import tafelSmall from '@/assets/images/tafel-480.webp';
import telefoon from '@/assets/images/telefoon.webp';
import telefoonSmall from '@/assets/images/telefoon-480.webp';
import webserver from '@/assets/images/webserver.webp';
import webserverSmall from '@/assets/images/webserver-480.webp';
import wijn from '@/assets/images/wijn.webp';
import wijnSmall from '@/assets/images/wijn-480.webp';
import winkel from '@/assets/images/winkel.webp';
import winkelSmall from '@/assets/images/winkel-480.webp';
import zaak from '@/assets/images/zaak.webp';
import zaakSmall from '@/assets/images/zaak-480.webp';

/** The same picture in several widths, largest first. */
export type Picture = readonly [StaticImageData, ...StaticImageData[]];

export const pictures = {
  winkel: [winkel, winkelSmall],
  beurs: [beurs, beursSmall],
  telefoon: [telefoon, telefoonSmall],
  webserver: [webserver, webserverSmall],
  stolp: [stolp, stolpSmall],
  wijn: [wijn, wijnSmall],
  knoop: [knoop, knoopSmall],
  kop: [kop, kopSmall],
  juweel: [juweel, juweelSmall],
  bril: [bril, brilSmall],
  tafel: [tafel, tafelSmall],
  samen: [samen, samenSmall],
  kleermaker: [kleermaker, kleermakerSmall],
  zaak: [zaak, zaakSmall],
  bloemist: [bloemist, bloemistSmall],
  boek: [boek, boekSmall],
  portret: [portret, portretMedium, portretSmall],
} as const satisfies Record<string, Picture>;

/** Still pictures of the object, used while WebGL is unavailable. */
export const stills = { rest: objectRest, start: objectStart };
