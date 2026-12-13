import { readFile } from "node:fs/promises";

import { parseWhatsAppChat } from "../services/whatsappParser.js";

import {
  createConversationChunks
} from "../services/conversationChunker.js";

async function testChunker() {
  try {

    const rawText = await readFile(
      "data/chat.txt",
      "utf-8"
    );

    const messages = parseWhatsAppChat(rawText);

    // Replace with the exact sender name from parser output
    const targetSender = process.argv[2];

    if (!targetSender) {
      throw new Error(
        'Usage: node src/tests/testChunker.js "Person A"'
      );
    }

    const chunks = createConversationChunks(
      messages,
      targetSender,
      4
    );

    console.log("\n===== CHUNKING RESULTS =====");

    console.log("Target:", targetSender);
    console.log("Total messages:", messages.length);
    console.log("Total chunks:", chunks.length);

    console.log("\nFirst 3 chunks:");

    chunks.slice(0, 3).forEach((chunk, index) => {

      console.log(`\n--- CHUNK ${index + 1} ---`);

      console.log(chunk.text);

      console.log("\nMetadata:");
      console.log(chunk.metadata);

    });

  } catch (error) {
    console.error("Error:", error.message);
  }
}

testChunker();