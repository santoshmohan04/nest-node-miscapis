const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const CONFIG = {
  database: 'test',
  collection: 'users',
  tokenCollection: 'passwordResetTokens',
  saltRounds: 10,
};

const EXPECTED_EMAILS = [
  'test@example.com',
  'testuser@example.com',
  'santoshmohan04@gmail.com',
  'tagore412@gmail.com',
  'stamire@example.com',
  'jhonmark@example.com',
  'jhonmark@gmail.com',
  'markrayn@gmail.com',
];

async function resetUsersPassword() {
  const uri = process.env.MONGODB_URI;
  const newPassword = process.env.RESET_PASSWORD;
  const apply = process.env.APPLY_PASSWORD_RESET === 'YES';

  if (!uri) {
    throw new Error('MONGODB_URI is missing.');
  }

  if (apply && (!newPassword || newPassword.length < 12)) {
    throw new Error('RESET_PASSWORD must be at least 12 characters.');
  }

  if (EXPECTED_EMAILS.length !== 8) {
    throw new Error('Unexpected target account configuration.');
  }

  await mongoose.connect(uri);
  let session;

  try {
    const db = mongoose.connection.db;

    if (db.databaseName !== CONFIG.database) {
      throw new Error(
        `Expected database ${CONFIG.database}; found ${db.databaseName}.`,
      );
    }

    const users = db.collection(CONFIG.collection);
    const tokens = db.collection(CONFIG.tokenCollection);
    const targetUsers = await users
      .find(
        { email: { $in: EXPECTED_EMAILS } },
        { projection: { _id: 1, email: 1 } },
      )
      .toArray();
    const actualEmails = new Set(targetUsers.map((user) => user.email));
    const allEmailsMatch =
      targetUsers.length === EXPECTED_EMAILS.length &&
      EXPECTED_EMAILS.every((email) => actualEmails.has(email));
    const totalUsers = await users.countDocuments({});

    if (!allEmailsMatch || totalUsers !== EXPECTED_EMAILS.length) {
      throw new Error(
        `Account verification failed. Expected 8 specified accounts and 8 total documents; ` +
          `found ${targetUsers.length} matches and ${totalUsers} total documents. No changes made.`,
      );
    }

    console.log('Database:', db.databaseName);
    console.log('Collection:', CONFIG.collection);
    console.log('Verified accounts:', targetUsers.length);
    console.log('Target emails:', EXPECTED_EMAILS);

    if (!apply) {
      console.log('\nDRY RUN: No database changes made.');
      console.log('Set APPLY_PASSWORD_RESET=YES to execute the reset.');
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, CONFIG.saltRounds);
    const userIds = targetUsers.map((user) => user._id);
    session = await mongoose.startSession();
    let updatedCount = 0;
    let invalidatedCount = 0;

    await session.withTransaction(async () => {
      const result = await users.updateMany(
        { _id: { $in: userIds } },
        { $set: { password: passwordHash } },
        { session },
      );

      if (
        result.matchedCount !== EXPECTED_EMAILS.length ||
        result.modifiedCount !== EXPECTED_EMAILS.length
      ) {
        throw new Error(
          `Unexpected password update: matched=${result.matchedCount}, ` +
            `modified=${result.modifiedCount}.`,
        );
      }

      updatedCount = result.modifiedCount;

      const tokenResult = await tokens.updateMany(
        { userId: { $in: userIds }, used: false },
        { $set: { used: true } },
        { session },
      );
      invalidatedCount = tokenResult.modifiedCount;
    });

    console.log('\nTRANSACTION COMMITTED');
    console.log('Passwords updated:', updatedCount);
    console.log('Reset tokens invalidated:', invalidatedCount);
    console.log('Target collection: test.users');
    console.log('Other collections untouched.');
  } catch (error) {
    console.error('\nRESET OPERATION FAILED:', error.message);
    console.error(
      'If commit outcome is uncertain due to a network error, verify both collections before retrying.',
    );
    throw error;
  } finally {
    if (session) {
      await session.endSession();
    }
    await mongoose.disconnect();
  }
}

resetUsersPassword().catch((error) => {
  console.error('Password reset script failed:', error.message);
  process.exitCode = 1;
});
