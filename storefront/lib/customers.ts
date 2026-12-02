// Customer sign-in and profile lookup against commercetools. Server-side only.
import { ct } from './ct';
import type { Audience, Profile } from './types';

type CtCustomer = {
  id: string; email: string; title?: string; firstName?: string; lastName?: string; dateOfBirth?: string;
  customerGroup?: { obj?: { key?: string } };
  customerGroupAssignments?: { customerGroup?: { obj?: { key?: string } } }[];
  addresses?: { streetName?: string; city?: string; postalCode?: string; phone?: string }[];
  custom?: { fields?: Record<string, string> };
};

export function audienceFor(groupKey: string | undefined, custom: string | undefined): Audience {
  if (groupKey === 'cg-insurance' || groupKey?.startsWith('cg-ins-')) return 'insurance';
  if (groupKey === 'cg-gym-member') return 'gym';
  if (groupKey === 'cg-business') return 'business';
  if (!groupKey && (custom === 'insurance' || custom === 'gym' || custom === 'business')) return custom;
  return 'public';
}

const ddmmyyyy = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : '');

export function toProfile(c: CtCustomer): Profile {
  const f = c.custom?.fields ?? {};
  const groupKeys = Array.from(new Set([c.customerGroup?.obj?.key, ...(c.customerGroupAssignments ?? []).map((g) => g.customerGroup?.obj?.key)].filter((k): k is string => !!k)));
  const audiences = Array.from(new Set(groupKeys.map((k) => audienceFor(k, undefined))));
  if (!audiences.length) audiences.push(audienceFor(undefined, f.audience));
  const a = c.addresses?.[0];
  const first = c.firstName ?? '', last = c.lastName ?? '';
  return {
    id: c.id, name: `${first} ${last}`.trim() || c.email, first, last, title: c.title ?? '', email: c.email,
    dob: ddmmyyyy(c.dateOfBirth), sex: f.sexAtBirth ?? '', phone: a?.phone ?? '', postcode: a?.postalCode ?? '',
    address: a ? [a.streetName, a.city, a.postalCode].filter(Boolean).join(', ') : '',
    audiences, audience: audiences[0], groupKeys,
    insurer: f.insurer, policy: f.policyNumber, membership: f.membershipNumber, company: f.companyCode,
  };
}

/** Returns the profile when the credentials are right, null when they are not. Other failures throw. */
export async function loginCustomer(email: string, password: string): Promise<Profile | null> {
  try {
    const r = await ct<{ customer: { id: string } }>('POST', '/login', { email, password });
    return (await getProfile(r.customer.id)) ?? null;
  } catch (e) {
    const err = e as { status?: number; body?: { errors?: { code?: string }[] } };
    if (err.status === 400 && err.body?.errors?.some((x) => x.code === 'InvalidCredentials' || x.code === 'InvalidInput')) return null;
    throw e;
  }
}

export async function getProfile(id: string): Promise<Profile | null> {
  try {
    return toProfile(await ct<CtCustomer>('GET', `/customers/${encodeURIComponent(id)}?expand=customerGroup&expand=customerGroupAssignments%5B*%5D.customerGroup`));
  } catch (e) {
    if ((e as { status?: number }).status === 404) return null;
    throw e;
  }
}
