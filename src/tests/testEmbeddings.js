import { readFile } from "node:fs/promises";

import { parseWhatsAppChat } from "../services/whatsappParser.js";

import {
  createConversationChunks
} from "../services/conversationChunker.js";

import {
  generateEmbeddings
} from "../services/embeddingService.js";


async function testEmbeddings() {

  try {

    // 1. Read chat file
    const rawText = await readFile(
      "data/chat.txt",
      "utf-8"
    );

    // 2. Parse messages
    const messages = parseWhatsAppChat(rawText);

    // 3. Get target sender
    const targetSender = process.argv[2];

    if (!targetSender) {
      throw new Error(
        'Usage: node src/tests/testEmbeddings.js "Person A"'
      );
    }

    // 4. Create conversation chunks
    const chunks = createConversationChunks(
      messages,
      targetSender,
      4
    );

    console.log("\nTotal chunks:", chunks.length);

    if (chunks.length === 0) {
      console.log("No conversation chunks found.");
      return;
    }

    // 5. Generate embeddings
    console.log("\nGenerating embeddings...");

    const embeddedChunks = await generateEmbeddings(chunks);

    console.log("\n===== EMBEDDING RESULTS =====");

    console.log("Total embedded chunks:", embeddedChunks.length);

    // Display first embedded chunk
    const first = embeddedChunks[0];

    console.log("\nOriginal conversation:");
    console.log(first.text);

    console.log("\nEmbedding information:");
    console.log("Vector dimensions:", first.embedding.length);

    console.log("First 5 vector values:");
    console.log(first.embedding.slice(0, 5));

    console.log("\nMetadata:");
    console.log(first.metadata);

  } catch (error) {

    console.error("\nEmbedding test failed:", error.message);

  }
}

testEmbeddings();