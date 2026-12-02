// The demo customers seeded by scripts/ensure-customers.mjs. All fictional; the password is 123 for every one.
export const DEMO_PASSWORD = '123';
export const DEMO_CUSTOMERS = [
  { email: 'jen@example.com', name: 'Jen Demo', type: 'Self-pay', detail: 'Pays for each appointment herself' },
  { email: 'priya.shah@example.com', name: 'Priya Shah', type: 'Medical insurance', detail: 'Bupa policy holder' },
  { email: 'marcus.reed@example.com', name: 'Marcus Reed', type: 'Gym member', detail: 'Nuffield Health member in Manchester' },
  { email: 'dana.whitfield@example.com', name: 'Dana Whitfield', type: 'Business', detail: 'Employer pays (ACME-LTD)' },
  { email: 'tariq.hussain@example.com', name: 'Tariq Hussain', type: 'Gym member + insurance', detail: 'In two groups, so he chooses which plan to book under' },
  { email: 'helen.brooks@example.com', name: 'Helen Brooks', type: 'Medical insurance', detail: 'Aviva policy holder, aged 68' },
];
