import { createHash } from "node:crypto";

import pgvector from "pgvector/pg";
import { pool } from "../config/db.js";

export async function initializeVectorStore() {

  // Enable pgvector extension
  await pool.query(`
    CREATE EXTENSION IF NOT EXISTS vector;
  `);

  // Create conversation table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS conversation_chunks (

      id BIGSERIAL PRIMARY KEY,

      chunk_hash TEXT NOT NULL UNIQUE,

      target_sender TEXT NOT NULL,

      chunk_text TEXT NOT NULL,

      response_text TEXT NOT NULL,

      message_timestamp TEXT,

      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

      embedding vector(768) NOT NULL,

      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
    await pool.query(`
  ALTER TABLE conversation_chunks
  ADD COLUMN IF NOT EXISTS query_text TEXT;
`);

await pool.query(`
  ALTER TABLE conversation_chunks
  ADD COLUMN IF NOT EXISTS context_text TEXT;
`);
  // Create vector similarity index
  await pool.query(`
    CREATE INDEX IF NOT EXISTS conversation_chunks_embedding_idx
    ON conversation_chunks
    USING hnsw (embedding vector_cosine_ops);
  `);

  console.log("Vector store initialized!");
}


export async function saveChunks(chunks, targetSender) {

  if (!chunks.length) {
    throw new Error("No chunks to save");
  }

  const client = await pool.connect();

  let inserted = 0;

  try {

    await client.query("BEGIN");

    // Remove old chunks for this sender.
    // We're performing a complete re-ingestion.
    await client.query(
      "DELETE FROM conversation_chunks WHERE target_sender = $1",
      [targetSender]
    );

    for (const chunk of chunks) {

      if (!chunk.queryText || !chunk.embedding) {
        throw new Error("Missing query text or embedding");
      }

      if (chunk.embedding.length !== 768) {
        throw new Error("Invalid embedding dimensions");
      }

      const { createHash } = await import("node:crypto");

      const chunkHash = createHash("sha256")
        .update(
          `${targetSender}|${chunk.metadata.timestamp}|${chunk.queryText}|${chunk.responseText}`
        )
        .digest("hex");

      const result = await client.query(
        `
          INSERT INTO conversation_chunks (
            chunk_hash,
            target_sender,
            chunk_text,
            query_text,
            context_text,
            response_text,
            message_timestamp,
            metadata,
            embedding
          )

          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)

          ON CONFLICT (chunk_hash) DO NOTHING
        `,
        [
          chunkHash,
          targetSender,
          chunk.text,
          chunk.queryText,
          chunk.contextText,
          chunk.responseText,
          chunk.metadata.timestamp,
          JSON.stringify(chunk.metadata),
          pgvector.toSql(chunk.embedding)
        ]
      );

      inserted += result.rowCount;
    }

    await client.query("COMMIT");

    return inserted;

  } catch (error) {

    await client.query("ROLLBACK");
    throw error;

  } finally {

    client.release();

  }
}