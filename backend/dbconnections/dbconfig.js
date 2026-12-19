const mongoose = require('mongoose');

/**
 * Connect to MongoDB using DATABASE_URL and DATABASE_NAME from environment.
 */
async function connectDB() {
  const baseUrl = (process.env.DATABASE_URL || '').replace(/\/+$/, '');
  const dbName = process.env.DATABASE_NAME || 'crm_db';

  if (!baseUrl) {
    throw new Error('DATABASE_URL is not defined in environment variables');
  }

  await mongoose.connect(baseUrl, { dbName });
  console.log(`Database connected successfully: ${dbName}`);
}

module.exports = connectDB;
