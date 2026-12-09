import dotenv from 'dotenv';
dotenv.config();
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function initDb() {
  try {
    console.log("Enabling pgvector extension...");
    await sql`CREATE EXTENSION IF NOT EXISTS vector;`;
    console.log("pgvector enabled.");

    console.log("Creating resume_chunks table...");
    await sql`
      CREATE TABLE IF NOT EXISTS resume_chunks (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        embedding vector(768)
      );
    `;
    console.log("resume_chunks table created.");

    process.exit(0);
  } catch (error) {
    console.error("Error initializing DB:", error);
    process.exit(1);
  }
}

initDb();
