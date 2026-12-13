import "dotenv/config";

import { pool } from "../config/db.js";

import {
  generatePersonaResponse
} from "../services/ragService.js";


async function testRag() {

  try {

    const targetSender = process.argv[2];

    const userMessage = process.argv.slice(3).join(" ");

    if (!targetSender || !userMessage) {
      throw new Error(
        'Usage: node src/tests/testRag.js "Tanisha" "Your message"'
      );
    }

    console.log("\n===== RAG TEST =====");

    console.log("Target person:", targetSender);
    console.log("Your message:", userMessage);

    // Generate response
    const result = await generatePersonaResponse(
      userMessage,
      targetSender
    );

    console.log("\n===== GENERATED RESPONSE =====");

    console.log(result.reply);

    console.log("\nRetrieved chunks:", result.retrievedChunks);

   

//    result.examples.forEach((chunk, index) => {

//   console.log(`\n========== EXAMPLE ${index + 1} ==========`);

//   console.log(
//     "Similarity:",
//     Number(chunk.similarity).toFixed(4)
//   );

//   console.log("\nIncoming message:");
//   console.log(chunk.query_text);

//   console.log("\nSurrounding context:");
//   console.log(chunk.context_text);

//   console.log("\nActual response:");
//   console.log(chunk.response_text);

// });
  } catch (error) {

    console.error("\nRAG test failed:", error.message);

  } finally {

    await pool.end();

  }
}

testRag();