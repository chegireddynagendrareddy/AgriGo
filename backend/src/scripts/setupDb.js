const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Direct connection string to Supabase PostgreSQL DB
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ Error: DATABASE_URL environment variable is missing in backend/.env!');
  console.log('Please copy your Connection URI from Supabase: Project Settings ➔ Database ➔ Connection String (URI)');
  process.exit(1);
}

async function runSetup() {
  console.log('⏳ Connecting to Supabase PostgreSQL database...');
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false } // standard for Supabase connections
  });

  try {
    await client.connect();
    console.log('✅ Connected successfully!');

    // 1. Execute schema.sql
    console.log('⏳ Reading schema.sql...');
    const schemaPath = path.join(__dirname, '../../../supabase/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    console.log('⏳ Executing database schema tables and triggers...');
    await client.query(schemaSql);
    console.log('✅ Database schema and RLS policies created successfully!');

    // 2. Execute seed.sql
    console.log('⏳ Reading seed.sql...');
    const seedPath = path.join(__dirname, '../../../supabase/seed.sql');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    console.log('⏳ Seeding crop categories and mock accounts...');
    await client.query(seedSql);
    console.log('✅ Demo categories, users, and crop products seeded successfully!');

    console.log('\n🎉 AgriGo database setup completed successfully! Ready for launch.');
  } catch (err) {
    console.error('❌ Database setup failed:', err);
  } finally {
    await client.end();
    console.log('🔌 Connection closed.');
  }
}

runSetup();
