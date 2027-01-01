/**
 * Everything that may change when the name, the domain or the contact details are decided.
 * Values that are still missing stay empty. The page then shows what is true today and never an invented detail.
 */
export const site = {
  /** Working name (D-68, P-72). Always in capitals. */
  name: 'COLLECTIV',
  language: 'nl',
  city: 'DEN HAAG',
  founder: { name: 'Joris van Rijn', role: 'Oprichter' },

  /** Proposal until the founder approves title and description. */
  title: 'COLLECTIV',
  description: 'Een lidmaatschap voor zelfstandige ondernemers uit verschillende vakgebieden.',

  /** Public contact details. Empty until the founder supplies them. */
  contact: { email: '', phone: '', instagram: '' },

  /** Each section can be switched off with one setting. Turning a section off also removes its links. */
  sections: {
    members: true,
    news: true,
    letter: true,
    questions: true,
  },
} as const;

export type SectionId =
  | 'begin'
  | 'lidmaatschap'
  | 'zo'
  | 'tijdlijn'
  | 'woorden'
  | 'leden'
  | 'nieuws'
  | 'brief'
  | 'kennismaken'
  | 'vragen'
  | 'voet';
