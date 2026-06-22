import { seedAdminUser } from '../services/auth/auth.service.js';

async function main(): Promise<void> {
  console.log('Seeding database...');
  await seedAdminUser();
  console.log('Seed complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
