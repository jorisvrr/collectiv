import { NextResponse, type NextRequest } from 'next/server';
import { addresses, areaOf } from '@/lib/hosts';
import { securityHeaders } from '@/lib/security-headers';

const headers = Object.entries(
  securityHeaders({
    development: process.env.NODE_ENV === 'development',
    secure: Boolean(addresses.domain),
    indexable: addresses.indexable,
  }),
);

/** Shows the part of the project that belongs to the address, and adds the security headers to every document. */
export function proxy(request: NextRequest): NextResponse {
  const response = route(request);
  for (const [name, value] of headers) response.headers.set(name, value);
  return response;
}

const route = (request: NextRequest): NextResponse => {
  const url = request.nextUrl.clone();
  const area = areaOf(request.headers.get('host') ?? '', addresses.domain);
  if (!area) return new NextResponse(null, { status: 404 });
  const [, first] = url.pathname.split('/');
  if (area === 'membership' && first === 'membership') {
    // one page, one address
    url.pathname = url.pathname.slice('/membership'.length) || '/';
    return NextResponse.redirect(url, 308);
  }
  url.pathname = `/${area}${url.pathname === '/' ? '' : url.pathname}`;
  return NextResponse.rewrite(url);
};

/* Everything except files: those have a dot in their name or come from Next.js */
export const config = { matcher: ['/((?!_next/|.*\\..*).*)'] };
