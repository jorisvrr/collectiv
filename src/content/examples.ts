import type { Picture } from './images';
import { pictures } from './images';

/**
 * Example businesses. All of them are invented, so `example` is a literal `true` and the card always shows VOORBEELD.
 * Real members get a type of their own, with written permission. Never mix both.
 */
export type ExampleBusiness = {
  example: true;
  id: string;
  trade: string;
  title: string;
  text: string;
  picture: Picture;
  /** The business it works with. That card responds when this one opens. */
  partner: string;
};

export const exampleBusinesses: ExampleBusiness[] = [
  {
    example: true,
    id: 'restaurant',
    trade: 'Restaurant',
    title: 'Maakt een menu met de wijnhandel',
    text: 'De wijnen zijn daarna in de winkel te koop.',
    picture: pictures.stolp,
    partner: 'wijnhandel',
  },
  {
    example: true,
    id: 'wijnhandel',
    trade: 'Wijnhandel',
    title: 'Raadt het restaurant aan',
    text: 'Klanten die iets te vieren hebben, vragen er vaak naar.',
    picture: pictures.wijn,
    partner: 'restaurant',
  },
  {
    example: true,
    id: 'kleermaker',
    trade: 'Kleermaker',
    title: 'Ontvangt bruidsparen samen met de juwelier',
    text: 'Op één middag kiezen ze het pak en de ringen.',
    picture: pictures.knoop,
    partner: 'juwelier',
  },
  {
    example: true,
    id: 'koffiebar',
    trade: 'Koffiebar',
    title: 'Vroeg de opticien om een goede accountant',
    text: 'Die had net zelf een nieuwe gevonden.',
    picture: pictures.kop,
    partner: 'opticien',
  },
  {
    example: true,
    id: 'juwelier',
    trade: 'Juwelier',
    title: 'Opent ’s avonds voor gasten van de kleermaker',
    text: 'Ze kunnen dan rustig ringen bekijken.',
    picture: pictures.juweel,
    partner: 'kleermaker',
  },
  {
    example: true,
    id: 'opticien',
    trade: 'Opticien',
    title: 'Stuurt wachtende klanten naar de koffiebar',
    text: 'Daar wachten ze tot hun glazen klaar zijn.',
    picture: pictures.bril,
    partner: 'koffiebar',
  },
];
