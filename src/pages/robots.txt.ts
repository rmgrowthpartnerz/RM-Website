import type { APIRoute } from 'astro';

// Private routes are disallowed here AND protected by authentication + RLS.
// robots.txt / noindex are never treated as access control.
export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL('sitemap-index.xml', site).toString();
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /portal',
    'Disallow: /api/',
    'Disallow: /thank-you',
    '',
    `Sitemap: ${sitemap}`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
