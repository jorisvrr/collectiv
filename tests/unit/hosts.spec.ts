import { expect, test } from '@playwright/test';
import { areaOf, readDomain } from '@/lib/hosts';
import { securityHeaders } from '@/lib/security-headers';

test('on a computer of a developer every address works', () => {
  expect(areaOf('localhost:3000', null)).toBe('membership');
  expect(areaOf('membership.localhost:3000', null)).toBe('membership');
  expect(areaOf('192.168.1.20:3000', null)).toBe('membership');
  expect(areaOf('members.localhost:3000', null)).toBe('members');
  expect(areaOf('site.localhost:3000', null)).toBe('site');
});

test('with a domain only its own addresses work', () => {
  const domain = readDomain({ SITE_DOMAIN: ' Example.NL. ' });
  expect(domain).toBe('example.nl');
  expect(areaOf('membership.example.nl', domain)).toBe('membership');
  expect(areaOf('MEMBERS.example.nl:443', domain)).toBe('members');
  expect(areaOf('example.nl', domain)).toBe('site');
  expect(areaOf('www.example.nl', domain)).toBe('site');
  for (const host of ['', 'localhost', 'membership.other.nl', 'membership.example.nl.other.nl', 'xexample.nl'])
    expect(areaOf(host, domain)).toBeNull();
});

test('security headers', () => {
  const local = securityHeaders({ development: false, secure: false, indexable: false });
  expect(local['Content-Security-Policy']).not.toContain('unsafe-eval');
  expect(local['Content-Security-Policy']).not.toContain('upgrade-insecure-requests');
  expect(local['X-Robots-Tag']).toContain('noindex');
  expect(local['Strict-Transport-Security']).toBeUndefined();
  const live = securityHeaders({ development: false, secure: true, indexable: true });
  expect(live['Strict-Transport-Security']).toBeDefined();
  expect(live['X-Robots-Tag']).toBeUndefined();
});
