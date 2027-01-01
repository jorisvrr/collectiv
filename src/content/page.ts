/**
 * All text of the membership page, copied literally from the approved text (D-84 to D-91).
 * Do not rewrite, shorten or translate it here. New visible text is a proposal until the founder approves it.
 */

import { site } from '@/config/site';

export const navigation = {
  menuLabel: 'Hoofdmenu',
  menu: 'MENU',
  skip: 'Direct naar het lidmaatschap',
  invite: 'KENNISMAKEN',
  inviteMenu: 'Kennismaken',
  links: [
    { href: '#lidmaatschap', label: 'LIDMAATSCHAP', menu: 'Lidmaatschap' },
    { href: '#nieuws', label: 'NIEUWS', menu: 'Nieuws' },
    { href: '#vragen', label: 'VRAGEN', menu: 'Vragen' },
  ],
} as const;

/** The introduction is set line by line. An empty line is half a line of space. */
export const introduction = {
  wide: [
    `${site.name} is een lidmaatschap`,
    'voor zelfstandige ondernemers',
    'uit verschillende vakgebieden.',
    '',
    'Je leert andere eigenaren persoonlijk',
    'kennen, werkt samen en kunt je',
    'gasten ook bij hen uitnodigen.',
  ],
  narrow: [
    `${site.name} is een lidmaatschap`,
    'voor zelfstandige ondernemers',
    'uit verschillende vakgebieden.',
    '',
    'Je leert andere eigenaren',
    'persoonlijk kennen, werkt samen',
    'en kunt je gasten ook bij hen',
    'uitnodigen.',
  ],
};
export const introductionText = introduction.wide.filter(Boolean).join(' ');

export const membership = {
  title: 'Het lidmaatschap',
  benefits: [
    {
      title: 'Direct contact met andere eigenaren',
      text: 'Je leert ze persoonlijk kennen. Voor advies over personeel, een goede leverancier of een plan waar je over twijfelt, kun je terecht bij iemand die zelf ook een zaak heeft.',
    },
    {
      title: 'Samenwerkingen',
      text: 'Denk aan een menu met een wijnhandel, een product dat je samen ontwikkelt of een avond waarop twee zaken hun gasten ontvangen.',
    },
    {
      title: 'Uitnodigingen',
      text: 'Leden nodigen elkaar uit in hun eigen zaak, bijvoorbeeld voor een diner, een proeverij of een nieuwe collectie. Sommige uitnodigingen kun je doorgeven aan een gast.',
    },
    {
      title: 'Nieuwe gasten',
      text: 'Leden raden elkaar aan bij hun eigen gasten. Je ziet hoeveel mensen er op die manier bij je zijn gekomen.',
    },
  ],
} as const;

export const situation = [
  'Veel van je vaste gasten ken je waarschijnlijk bij naam. De eigenaar van een goede zaak twee straten verderop ken je misschien alleen van gezicht, terwijl je vaak met dezelfde vragen bezig bent.',
  `Met ${site.name} brengen we die eigenaren bij elkaar. We kiezen iedere zaak zelf en beginnen met een kleine groep, zodat je elkaar echt leert kennen.`,
];

/** The large text. Words with a star remain at the end, indent is a multiple of the text size. */
export const largeText = {
  lines: ['Hoeveel ondernemers', 'ken je *goed *genoeg', '*om *te *bellen?'],
  indents: [0, 1.5, 0.5],
  below: 'Voor advies, een nieuwe samenwerking of simpelweg om iets voor een van je gasten te regelen.',
};
export const largeTextPlain = largeText.lines.join(' ').replace(/\*/g, '');

/** A paragraph starts with a light part, the rest is grey. */
export type Emphasised = { strong?: string; text: string };

export const example = 'VOORBEELD';

export const members = {
  title: 'Wie we zoeken',
  hint: { mouse: 'Beweeg over een kaartje', touch: 'Tik op een kaartje' },
  text: [
    {
      strong:
        'We zoeken eigenaren die zelf in hun zaak werken en zelf beslissen wat er gebeurt, zoals een restauranthouder, kleermaker, wijnhandelaar of juwelier.',
      text: 'Als een ander lid belt met een vraag of een idee, krijgt die jou aan de lijn en niet een hoofdkantoor.',
    },
    {
      text: 'We letten op de kwaliteit van je werk, hoe je met gasten omgaat en of je andere ondernemers iets gunt. Uit ieder vak laten we maar een paar zaken toe, zodat leden elkaar aanvullen.',
    },
  ] satisfies Emphasised[],
};

export const news = { title: 'Uit het netwerk', previous: 'VORIGE', next: 'VOLGENDE' };

export const letter: Emphasised[] = [
  {
    strong:
      'Ik vind het ontzettend leuk om mensen met elkaar in contact te brengen, iets voor iemand te regelen of een plek aan te raden waar ik enthousiast over ben.',
    text: 'Het heeft me altijd geïnteresseerd hoeveel je kunt bereiken als je de juiste mensen kent.',
  },
  {
    text: `Als je iedere dag in je eigen zaak staat, komt het er vaak niet van om andere ondernemers op te zoeken. In het begin kom ik daarom zelf bij iedereen langs en stel ik mensen aan elkaar voor als ik denk dat ze iets aan elkaar hebben. Uiteindelijk wil ik dat de ondernemers binnen ${site.name} elkaar net zo makkelijk bellen als iemand die ze al jaren kennen.`,
  },
  {
    strong: `Ik wil ${site.name} opbouwen met ondernemers die ik zelf zou aanbevelen.`,
    text: 'We beginnen in Den Haag. Later wil ik dat je als lid ook in een andere stad iemand hebt om te bellen.',
  },
];

export const invitation = {
  title: 'We beginnen met vijf ondernemers',
  text: 'Samen vormen zij de eerste proefgroep. Je leert elkaar vanaf het begin kennen, merkt in de praktijk wat het lidmaatschap je brengt en denkt mee over hoe het eruit gaat zien. Heb je een eigen zaak in Den Haag en wil je erbij zijn? Dan kom ik graag bij je langs.',
  open: 'KENNISMAKEN',
  send: 'VERSTUUR',
  fields: {
    naam: 'Je naam',
    zaak: 'Je zaak',
    contact: 'Je telefoonnummer of e-mailadres',
    wens: 'Welke ondernemer zou je graag leren kennen?',
  },
  optional: '(niet verplicht)',
  messages: {
    /* approved */
    incomplete: 'Vul de eerste drie velden in, dan weet ik hoe ik je kan bereiken.',
    sent: 'Bedankt voor je bericht. Ik neem snel contact met je op.',
    failed: 'Het versturen is niet gelukt. Probeer het nog een keer, of bel of mail me direct.',
    /* approved for as long as nothing is sent */
    test: 'Bedankt voor je bericht. Dit is een prototype, er is dus niets verstuurd.',
    /* proposals, not yet approved by the founder */
    contact: 'Controleer je telefoonnummer of e-mailadres.',
    tooLong: 'Deze tekst is te lang.',
    sending: 'Je bericht wordt verstuurd.',
  },
};

export const questions = {
  title: 'Vragen',
  items: [
    {
      question: 'Is het een betaald lidmaatschap?',
      answer:
        'Ja. De eerste groep begint met een proefperiode. Daarna kies je zelf of je betaald lid wordt. De voorwaarden krijg je vooraf op papier.',
    },
    {
      question: 'Wie doen er al mee?',
      answer:
        'Er zijn nog geen leden. Zodra de eerste ondernemers meedoen en het goed vinden dat we hun naam noemen, staan ze op deze website.',
    },
    {
      question: 'Wat wordt er van me verwacht?',
      answer:
        'Dat je de andere leden leert kennen, reageert als iemand je iets vraagt en hun gasten goed ontvangt. Zelf iets organiseren mag, maar hoeft niet. Hoeveel tijd het kost en hoe je bereikbaar wilt zijn, bespreken we voordat je begint.',
    },
    {
      question: 'Hoe kiezen jullie wie er meedoet?',
      answer:
        'We komen bij je langs en kijken of je zaak past bij de andere ondernemers. Je hoort altijd wat we besluiten en waarom.',
    },
    {
      question: 'Hoe werkt een aanbeveling?',
      answer:
        'Je geeft een gast een kaartje of link van een ander lid, met de naam van iemand om naar te vragen. Je vertelt erbij dat jullie allebei lid zijn. De gast beslist zelf.',
    },
    {
      question: 'Worden gegevens van mijn gasten gedeeld?',
      answer:
        'Nee. Tijdens de proefperiode bewaren we geen namen of contactgegevens van gasten. Ze reserveren rechtstreeks bij de zaak.',
    },
  ],
};

export const footer = {
  instagram: 'INSTAGRAM',
  contact: 'CONTACT',
  privacy: 'PRIVACY',
  images: 'BEELDEN',
  top: 'TERUG NAAR BOVEN',
  /** Shown while there is no destination yet. Text of the approved prototype. */
  later: {
    instagram: 'Instagram volgt zodra het account bestaat.',
    privacy: 'De privacyverklaring volgt voordat de website online gaat.',
  },
};

/** Proposal, not yet approved by the founder. */
export const notFoundPage = { title: 'Deze pagina bestaat niet', back: 'Terug naar het begin' };
