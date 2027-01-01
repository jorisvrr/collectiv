/** Credits of the historical images: the approved sentence, cut into parts so sources and licences can be links. */
export type CreditPart = { text: string; href?: string };

const commons = 'https://commons.wikimedia.org/wiki/File:';

export const credits: CreditPart[] = [
  { text: 'Kruidenierswinkel: ' },
  {
    text: 'Ben Merk, Anefo, Nationaal Archief',
    href: `${commons}Winkel_Zijlstra_voor_de_kruidenier,_Bestanddeelnr_902-8970.jpg`,
  },
  { text: ', ' },
  { text: 'CC0', href: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  { text: '. Beurs: ' },
  {
    text: 'Emanuel de Witte, 1653',
    href: `${commons}The_courtyard_of_the_Beurs_in_Amsterdam,_by_Emanuel_de_Witte.jpg`,
  },
  { text: ', publiek domein. Telefoondienst: ' },
  { text: 'Ben van Meerendonk, AHF, collectie IISG', href: `${commons}10-24-1946_00451_Telefoondienst.jpg` },
  { text: ', ' },
  { text: 'CC BY-SA 2.0', href: 'https://creativecommons.org/licenses/by-sa/2.0/' },
  { text: '. Computer bij CERN: ' },
  { text: 'Robert Scoble', href: `${commons}Tim_Berners-Lee%27s_computer_at_CERN.jpg` },
  { text: ', ' },
  { text: 'CC BY 2.0', href: 'https://creativecommons.org/licenses/by/2.0/' },
  { text: ". Alle foto's via Wikimedia Commons, bijgesneden en in zwart-wit getoond." },
];

export const creditsText = credits.map((part) => part.text).join('');
