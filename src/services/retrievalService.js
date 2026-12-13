import pgvector from "pgvector/pg";

import { pool } from "../config/db.js";
import { embeddings } from "../config/ollama.js";


export async function searchSimilarChunks(
  queryText,
  targetSender,
  limit = 5,
  minSimilarity = 0.50
) {

  if (!queryText?.trim()) {
    throw new Error("Query cannot be empty");
  }

  // Embed only the incoming message
  const queryVector = await embeddings.embedQuery(queryText);

  const result = await pool.query(
    `
      SELECT
        id,
        target_sender,
        query_text,
        context_text,
        response_text,
        metadata,

        1 - (embedding <=> $1::vector) AS similarity

      FROM conversation_chunks

      WHERE target_sender = $2

      AND 1 - (embedding <=> $1::vector) >= $4

      ORDER BY embedding <=> $1::vector ASC

      LIMIT $3
    `,
    [
      pgvector.toSql(queryVector),
      targetSender,
      limit,
      minSimilarity
    ]
  );

  return result.rows;
}