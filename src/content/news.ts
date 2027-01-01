import type { Picture } from './images';
import { pictures } from './images';

export type NewsKind = 'Uitnodiging' | 'Samenwerking' | 'Verhaal' | 'Nieuwe zaak';

/**
 * A message in the carousel. Replace the examples by real messages with permission of everybody in them:
 * set `example` to false and the label VOORBEELD disappears. At least three messages are needed.
 */
export type NewsItem = {
  example: boolean;
  id: string;
  kind: NewsKind;
  title: string;
  text: string;
  picture: Picture;
};

export const newsItems: NewsItem[] = [
  {
    example: true,
    id: 'diner',
    kind: 'Uitnodiging',
    title: 'Een diner van drie zaken',
    text: 'Een restaurant, een wijnhandel en een bloemist ontvangen samen twintig gasten aan één tafel. Leden mogen iemand meenemen.',
    picture: pictures.tafel,
  },
  {
    example: true,
    id: 'kop',
    kind: 'Samenwerking',
    title: 'Een kop van twee makers',
    text: 'Een keramist en een koffiebar ontwerpen samen een kop, die in beide zaken te koop is.',
    picture: pictures.samen,
  },
  {
    example: true,
    id: 'kleermaker',
    kind: 'Verhaal',
    title: 'Een middag bij de kleermaker',
    text: 'Over het maken van een pak en waarom de eerste afspraak vooral een gesprek is.',
    picture: pictures.kleermaker,
  },
  {
    example: true,
    id: 'collectie',
    kind: 'Uitnodiging',
    title: 'De collectie een avond eerder',
    text: 'Een modezaak opent voor leden en hun gasten, de avond voordat de collectie in de winkel hangt.',
    picture: pictures.zaak,
  },
  {
    example: true,
    id: 'bloemist',
    kind: 'Nieuwe zaak',
    title: 'Een bloemist sluit zich aan',
    text: 'Een kort portret van de eigenaar en de zaak.',
    picture: pictures.bloemist,
  },
  {
    example: true,
    id: 'boekverkoper',
    kind: 'Verhaal',
    title: 'Dertig jaar achter de toonbank',
    text: 'Een boekverkoper vertelt over de straat, de vaste klanten en wat er is veranderd.',
    picture: pictures.boek,
  },
];
