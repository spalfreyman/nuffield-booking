// Idempotent: creates the demo customers (one per customer-type profile) in the commercetools project.
// Usage: node scripts/ensure-customers.mjs [--env nuffield_presales_demo_claude.env]
// Password for every demo customer is 123. All data is fictional (example.com, Ofcom drama phone range).
import { readFileSync } from 'node:fs';

const i = process.argv.indexOf('--env');
const envFile = i >= 0 ? process.argv[i + 1] : 'nuffield_presales_demo_claude.env';
const env = {};
for (const l of readFileSync(new URL(`../${envFile}`, import.meta.url), 'utf8').split('\n')) {
  const k = l.indexOf('=');
  if (k > 0 && !l.trim().startsWith('#')) env[l.slice(0, k).trim()] = l.slice(k + 1).trim().replace(/^"|"$/g, '');
}
const P = env.CTP_PROJECT_KEY, API = env.CTP_API_URL;
let token;
async function auth() {
  const r = await fetch(env.CTP_AUTH_URL.replace(/\/$/, '') + '/oauth/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(`${env.CTP_CLIENT_ID}:${env.CTP_CLIENT_SECRET}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  token = (await r.json()).access_token;
  if (!token) throw new Error('auth failed');
}
async function ct(method, path, body) {
  const r = await fetch(`${API}/${P}${path}`, { method, headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  return { status: r.status, json: t ? JSON.parse(t) : null };
}

export const PASSWORD = '123';
// groups: customer group keys ([] = self-pay; two groups = the customer chooses which plan to book under). custom.audience is the customer type the storefront pre-selects.
export const CUSTOMERS = [
  { key: 'cust-jen-demo', email: 'jen@example.com', title: 'Ms', firstName: 'Jen', lastName: 'Demo', dob: '1990-05-12', sex: 'Female', phone: '07700 900101',
    street: '12 Demo Street', city: 'London', postcode: 'EC1A 1BB', groups: [], audience: 'public' },
  { key: 'cust-priya-shah', email: 'priya.shah@example.com', title: 'Mrs', firstName: 'Priya', lastName: 'Shah', dob: '1984-09-03', sex: 'Female', phone: '07700 900102',
    street: '8 Clerkenwell Road', city: 'London', postcode: 'EC1M 5PA', groups: ['cg-insurance'], audience: 'insurance', insurer: 'Bupa', policy: 'BUP-4821907' },
  { key: 'cust-marcus-reed', email: 'marcus.reed@example.com', title: 'Mr', firstName: 'Marcus', lastName: 'Reed', dob: '1991-02-17', sex: 'Male', phone: '07700 900103',
    street: '41 Oxford Road', city: 'Manchester', postcode: 'M1 5QA', groups: ['cg-gym-member'], audience: 'gym', membership: 'NH-558204' },
  { key: 'cust-dana-whitfield', email: 'dana.whitfield@example.com', title: 'Dr', firstName: 'Dana', lastName: 'Whitfield', dob: '1979-11-25', sex: 'Female', phone: '07700 900104',
    street: '3 Wellington Place', city: 'Leeds', postcode: 'LS1 4AP', groups: ['cg-business'], audience: 'business', company: 'ACME-LTD' },
  { key: 'cust-helen-brooks', email: 'helen.brooks@example.com', title: 'Mrs', firstName: 'Helen', lastName: 'Brooks', dob: '1957-06-30', sex: 'Female', phone: '07700 900105',
    street: '17 Montpellier Walk', city: 'Cheltenham', postcode: 'GL50 1SD', groups: ['cg-insurance'], audience: 'insurance', insurer: 'Aviva', policy: 'AVI-7730114' },
  { key: 'cust-tariq-hussain', email: 'tariq.hussain@example.com', title: 'Mr', firstName: 'Tariq', lastName: 'Hussain', dob: '1988-08-09', sex: 'Male', phone: '07700 900106',
    street: '22 Park Row', city: 'Bristol', postcode: 'BS1 5LJ', groups: ['cg-gym-member', 'cg-insurance'], audience: 'gym,insurance', insurer: 'AXA Health', policy: 'AXA-3391025', membership: 'NH-771342' },
];

const field = (name) => ({ name, label: { 'en-GB': name }, required: false, type: { name: 'String' }, inputHint: 'SingleLine' });
const fieldsFor = (c) => Object.fromEntries(Object.entries({
  audience: c.audience, sexAtBirth: c.sex, insurer: c.insurer, policyNumber: c.policy, membershipNumber: c.membership, companyCode: c.company,
}).filter(([, v]) => v));

const ref = (key) => ({ typeId: 'customer-group', key });
// one group uses the plain customerGroup; two or more use group assignments (commercetools allows only one of the two styles)
const groupDraft = (c) => c.groups.length > 1 ? { customerGroupAssignments: c.groups.map((k) => ({ customerGroup: ref(k) })) } : c.groups.length === 1 ? { customerGroup: ref(c.groups[0]) } : {};
const groupActions = (c) => c.groups.length > 1
  ? [{ action: 'setCustomerGroup', customerGroup: null }, { action: 'setCustomerGroupAssignments', customerGroupAssignments: c.groups.map((k) => ({ customerGroup: ref(k) })) }]
  : [{ action: 'setCustomerGroupAssignments', customerGroupAssignments: [] }, { action: 'setCustomerGroup', customerGroup: c.groups.length ? ref(c.groups[0]) : null }];

if (process.argv[1] && process.argv[1].endsWith('ensure-customers.mjs')) {
  await auth();
  // custom type for profile details
  const t = await ct('GET', '/types/key=nh-customer');
  if (t.status === 404) {
    const r = await ct('POST', '/types', { key: 'nh-customer', name: { 'en-GB': 'Nuffield customer profile' }, resourceTypeIds: ['customer'],
      fieldDefinitions: ['audience', 'sexAtBirth', 'insurer', 'policyNumber', 'membershipNumber', 'companyCode'].map(field) });
    if (r.status !== 201) throw new Error('type create failed: ' + JSON.stringify(r.json));
    console.log('created custom type nh-customer');
  }
  for (const c of CUSTOMERS) {
    const found = await ct('GET', `/customers?where=${encodeURIComponent(`email="${c.email}"`)}&limit=1`);
    const existing = found.json?.results?.[0];
    const address = { key: 'home', country: 'GB', streetName: c.street, city: c.city, postalCode: c.postcode, phone: c.phone, email: c.email, firstName: c.firstName, lastName: c.lastName };
    if (!existing) {
      const r = await ct('POST', '/customers', {
        key: c.key, email: c.email, password: PASSWORD, isEmailVerified: true, title: c.title, firstName: c.firstName, lastName: c.lastName, dateOfBirth: c.dob,
        ...groupDraft(c),
        addresses: [address], defaultBillingAddress: 0, defaultShippingAddress: 0,
        custom: { type: { typeId: 'type', key: 'nh-customer' }, fields: fieldsFor(c) },
      });
      console.log(r.status === 201 ? `created  ${c.email}` : `FAILED   ${c.email}: ${JSON.stringify(r.json?.errors?.[0] ?? r.json).slice(0, 200)}`);
    } else {
      // keep profile fields in sync on re-runs (password is left alone)
      const actions = [
        ...groupActions(c),
        { action: 'setCustomType', type: { typeId: 'type', key: 'nh-customer' }, fields: fieldsFor(c) },
      ];
      const r = await ct('POST', `/customers/${existing.id}`, { version: existing.version, actions });
      console.log(r.status === 200 ? `updated  ${c.email}` : `FAILED   ${c.email}: ${JSON.stringify(r.json?.errors?.[0] ?? r.json).slice(0, 200)}`);
    }
  }
}
