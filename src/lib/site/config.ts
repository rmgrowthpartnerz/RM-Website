/**
 * Site-wide configuration. Every route and CTA destination lives here so the
 * conversion map (Blueprint p.19) is defined once and tested once.
 */

export const site = {
  name: 'RM Growth Partners',
  domain: 'rmgrowthpartners.com',
  url: 'https://rmgrowthpartners.com',
  positioning: 'An audit-led growth partner for home and local service businesses.',
  emails: {
    rafay: 'rafay@rmgrowthpartners.com',
    marketing: 'marketing@rmgrowthpartners.com',
    team: 'teams@rmgrowthpartners.com',
  },
} as const;

export const routes = {
  home: '/',
  services: '/services',
  results: '/results',
  approach: '/approach',
  growthAudit: '/growth-audit',
  industries: '/industries',
  homeCleaning: '/industries/home-cleaning',
  about: '/about',
  contact: '/contact',
  bookACall: '/book-a-call',
  thankYou: '/thank-you',
  privacy: '/privacy',
  terms: '/terms',
  portal: '/portal',
} as const;

/** Approved CTA labels and their single destination (Blueprint p.7, p.19). */
export const ctas = {
  growthAudit: { label: 'Get a Free Growth Audit', href: routes.growthAudit },
  bookCall: { label: 'Book a Growth Strategy Call', href: routes.bookACall },
  approach: { label: 'See Our Approach', href: routes.approach },
  results: { label: 'See Results', href: routes.results },
  services: { label: 'Explore Services', href: routes.services },
  homeCleaning: { label: 'Explore Home Cleaning', href: routes.homeCleaning },
  similarChallenge: { label: 'Discuss a Similar Growth Challenge', href: routes.bookACall },
} as const;

/** Primary navigation (Blueprint p.6 recommendation). Resources deferred. */
export const primaryNav = [
  { label: 'Home', href: routes.home },
  { label: 'Services', href: routes.services },
  { label: 'Results', href: routes.results },
  { label: 'Our Approach', href: routes.approach },
  { label: 'Industries', href: routes.industries },
  { label: 'About', href: routes.about },
  { label: 'Contact', href: routes.contact },
] as const;

export const footerNav = {
  company: [
    { label: 'About', href: routes.about },
    { label: 'Our Approach', href: routes.approach },
    { label: 'Results', href: routes.results },
    { label: 'Contact', href: routes.contact },
  ],
  services: [
    { label: 'All Services', href: routes.services },
    { label: 'Free Growth Audit', href: routes.growthAudit },
    { label: 'Industries', href: routes.industries },
    { label: 'Home Cleaning Marketing', href: routes.homeCleaning },
  ],
  legal: [
    { label: 'Privacy Policy', href: routes.privacy },
    { label: 'Terms', href: routes.terms },
  ],
} as const;

/** True when `current` is the nav item's page or a child of it. */
export function isActivePath(current: string, href: string): boolean {
  const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '').replace(/\.html$/, '') : p);
  const c = norm(current);
  const h = norm(href);
  if (h === '/') return c === '/';
  return c === h || c.startsWith(`${h}/`);
}
