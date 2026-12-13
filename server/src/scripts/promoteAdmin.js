import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { store } from '../data/store.js';

async function runPromoteAdmin() {
  const emailArg = (process.argv[2] || '').trim().toLowerCase();
  if (!emailArg) {
    console.error('Usage: npm run promote-admin -- <user-email>');
    process.exit(1);
  }

  await connectDatabase();
  const user = await store.findUserByEmail(emailArg);
  if (!user) {
    console.error(`No user found with email "${emailArg}". Register the account first, then rerun this command.`);
    await disconnectDatabase();
    process.exit(1);
  }

  if (user.role === 'admin') {
    console.log(`User ${emailArg} is already an admin.`);
  } else {
    await store.updateUser(user.id, { role: 'admin' });
    console.log(`Promoted ${emailArg} to admin.`);
  }

  await disconnectDatabase();
}

runPromoteAdmin().catch(async (err) => {
  console.error('[promote-admin] Failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
