/**
 * CLI Bootstrap script for Initial Head Administrator
 * Usage: node backend/scripts/seedHead.js --name="Master Head" --email="admin@agrivedam.com" --password="YourStrongPassword"
 */
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { connectDB } = require('../config/db');
const Storage = require('../services/storage');

function getArg(flag) {
  const prefix = `--${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : '';
}

async function main() {
  await connectDB();
  const name = getArg('name') || process.env.HEAD_ADMIN_NAME || 'Agrivedam Head';
  const email = getArg('email') || process.env.HEAD_ADMIN_EMAIL || '';
  const password = getArg('password') || process.env.HEAD_ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error('Missing --email= and --password= (or HEAD_ADMIN_EMAIL / HEAD_ADMIN_PASSWORD env vars).');
    process.exit(1);
  }

  const created = await Storage.createHeadAdministrator(
    { name, email, password, employeeId: getArg('employeeId') || 'HEAD-001' },
    { name: 'CLI Bootstrap', role: 'head' }
  );
  console.log(`Initial Head Administrator created: ${created.email} (id: ${created._id})`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed Head error:', err.message);
  process.exit(1);
});
