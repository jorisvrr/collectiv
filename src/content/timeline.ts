import type { Picture } from './images';
import { pictures } from './images';

type Base = { year: string; text: string; caption: string };
export type Moment = Base &
  (
    | { kind: 'photo'; picture: Picture; alt: string }
    | { kind: 'dial'; label: string }
    | { kind: 'search'; label: string; examples: string[] }
    | { kind: 'bars'; total: number; columns: number; upright?: number }
  );

export const timeline = {
  title: 'Hoe we met elkaar in contact komen',
  subtitle: 'Van de beurs in 1611 tot vandaag.',
  opening: {
    picture: pictures.winkel as Picture,
    alt: 'Een kruidenier in de deuropening van zijn winkel',
    caption: 'Kruidenierswinkel Zijlstra in 1948',
  },
  today: {
    title: 'Vandaag',
    // proposal, it leads to the large text. Not yet approved by the founder
    text: 'Bijna iedere ondernemer staat online. Toch komen nieuwe gasten nog vaak op aanraden van iemand die ze kennen.',
  },
};

/** Exactly seven moments: every plate of the object becomes one of them. */
export const moments: Moment[] = [
  {
    kind: 'photo',
    year: '1611',
    text: 'In Amsterdam opent de beurs van Hendrick de Keyser. Iedere handel heeft er een vaste plek tussen de pilaren.',
    caption: 'De beurs in 1653, geschilderd door Emanuel de Witte',
    picture: pictures.beurs,
    alt: 'Schilderij van kooplieden op de binnenplaats van de Amsterdamse beurs',
  },
  {
    kind: 'photo',
    year: '1881',
    text: 'In Amsterdam gaat het eerste telefoonnet van Nederland open, met 49 aansluitingen. Een telefoniste verbindt je door.',
    caption: 'Telefoondienst in 1946',
    picture: pictures.telefoon,
    alt: 'Telefonistes achter een schakelbord',
  },
  {
    // A primary source is needed before publication
    kind: 'dial',
    year: '1962',
    text: 'In het Groningse Warffum gaat de laatste telefooncentrale met een telefoniste over op automatisch. Vanaf nu draai je in heel Nederland zelf het nummer.',
    caption: 'Je kunt hier zelf een nummer draaien',
    label: 'Draaischijf van een telefoon',
  },
  {
    kind: 'photo',
    year: '1993',
    text: 'Onderzoeksinstituut CERN geeft het World Wide Web vrij. Iedereen mag het gebruiken.',
    caption: 'De computer waarop Tim Berners-Lee het web maakte',
    picture: pictures.webserver,
    alt: 'Computer, toetsenbord en papieren van Tim Berners-Lee bij CERN',
  },
  {
    kind: 'search',
    year: '1998',
    text: 'Google begint in een garage in Californië.',
    caption: 'Je kunt hier zelf iets typen',
    label: 'Probeer de zoekbalk',
    examples: ['restaurant den haag', 'kleermaker in de buurt', 'bloemist noordeinde'],
  },
  {
    // A primary source is needed before publication
    kind: 'bars',
    year: '2004',
    text: 'Hyves wordt opgericht. Zes jaar later zijn er ruim tien miljoen accounts.',
    caption: 'Ieder streepje staat voor 10.000 accounts',
    total: 1030,
    columns: 50,
  },
  {
    kind: 'bars',
    year: '2021',
    text: 'Nielsen vraagt ruim 40.000 mensen in 56 landen wat ze vertrouwen. Voor 88 procent gaat een aanbeveling van een bekende boven ieder ander kanaal.',
    caption: '88 van de 100 mensen',
    total: 100,
    columns: 20,
    upright: 88,
  },
];
