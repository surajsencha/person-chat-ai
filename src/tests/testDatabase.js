import "dotenv/config";

import { readFile } from "node:fs/promises";

import { pool } from "../config/db.js";

import { parseWhatsAppChat } from "../services/whatsappParser.js";

import {
  createConversationChunks
} from "../services/conversationChunker.js";

import {
  generateEmbeddings
} from "../services/embeddingService.js";

import {
  initializeVectorStore,
  saveChunks
} from "../services/vectorStore.js";


async function testDatabase() {

  try {

    const targetSender = process.argv[2];

    if (!targetSender) {
      throw new Error(
        'Usage: node src/tests/testDatabase.js "Person A"'
      );
    }

    // 1. Initialize database
    await initializeVectorStore();

    // 2. Read WhatsApp chat
    const rawText = await readFile(
      "data/chat.txt",
      "utf-8"
    );

    // 3. Parse messages
    const messages = parseWhatsAppChat(rawText);

    // 4. Generate conversation chunks
    const chunks = createConversationChunks(
      messages,
      targetSender,
      2
    );

    console.log("Total chunks:", chunks.length);

    if (chunks.length === 0) {
      throw new Error("No conversation chunks generated.");
    }

    // 5. Generate embeddings
    const embeddedChunks = await generateEmbeddings(chunks);

    // 6. Store in PostgreSQL
    const inserted = await saveChunks(
      embeddedChunks,
      targetSender
    );

    // 7. Verify stored data
    const result = await pool.query(
      `
        SELECT COUNT(*)::int AS total
        FROM conversation_chunks
        WHERE target_sender = $1
      `,
      [targetSender]
    );

    console.log("\n===== DATABASE RESULTS =====");

    console.log("New chunks inserted:", inserted);
    console.log("Total chunks in database:", result.rows[0].total);

    console.log("\nIngestion completed!");

  } catch (error) {

    console.error("Database ingestion failed:", error.message);

  } finally {

    await pool.end();

  }
}

testDatabase();