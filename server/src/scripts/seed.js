import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { SEED_PRODUCTS } from '../data/seedData.js';
import { store } from '../data/store.js';

async function runSeed() {
  const storageMode = await connectDatabase();
  console.log(`[seed] Connected (${storageMode})`);

  const inserted = await store.seedProducts(SEED_PRODUCTS);
  console.log(`[seed] Inserted ${inserted} new products (${SEED_PRODUCTS.length} catalog items checked).`);

  // Optionally create a local demo admin ONLY if explicitly supplied via environment variables
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = (process.env.SEED_ADMIN_PASSWORD || '').trim();

  if (adminEmail && adminPassword) {
    if (adminPassword.length < 8) {
      console.warn('[seed] Skipped SEED_ADMIN_EMAIL creation: SEED_ADMIN_PASSWORD must be >= 8 characters.');
    } else {
      const existingAdmin = await store.findUserByEmail(adminEmail);
      if (!existingAdmin) {
        await store.createUser({
          name: 'ShopNest Admin',
          email: adminEmail,
          password: adminPassword,
          role: 'admin'
        });
        console.log(`[seed] Created local demo admin account for ${adminEmail}`);
      } else if (existingAdmin.role !== 'admin') {
        await store.updateUser(existingAdmin.id, { role: 'admin' });
        console.log(`[seed] Promoted ${adminEmail} to admin`);
      } else {
        console.log(`[seed] Admin account ${adminEmail} already exists`);
      }
    }
  } else {
    console.log(
      '[seed] No SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD set. Register normally in the UI and run `npm run promote-admin -- <email>` to grant admin access locally.'
    );
  }

  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  console.error('[seed] Failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
