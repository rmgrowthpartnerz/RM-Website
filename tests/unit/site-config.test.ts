import { describe, expect, it } from 'vitest';
import { ctas, isActivePath, primaryNav, routes } from '@/lib/site/config';

describe('conversion map (Blueprint p.19)', () => {
  it('maps every approved CTA to its single destination', () => {
    expect(ctas.growthAudit).toEqual({ label: 'Get a Free Growth Audit', href: '/growth-audit' });
    expect(ctas.bookCall).toEqual({ label: 'Book a Growth Strategy Call', href: '/book-a-call' });
    expect(ctas.approach).toEqual({ label: 'See Our Approach', href: '/approach' });
    expect(ctas.results.href).toBe('/results');
  });

  it('keeps the portal out of public navigation', () => {
    expect(primaryNav.some((n) => n.href.startsWith(routes.portal))).toBe(false);
  });
});

describe('isActivePath', () => {
  it.each([
    ['/', '/', true],
    ['/services', '/', false],
    ['/services', '/services', true],
    ['/services/', '/services', true],
    ['/industries/home-cleaning', '/industries', true],
    ['/industries-other', '/industries', false],
    ['/about.html', '/about', true],
  ])('current %s vs %s → %s', (current, href, expected) => {
    expect(isActivePath(current, href)).toBe(expected);
  });
});
