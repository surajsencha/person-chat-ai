import "dotenv/config";

import { pool } from "../config/db.js";

import {
  searchSimilarChunks
} from "../services/retrievalService.js";


async function testSearch() {

  try {

    const targetSender = process.argv[2];

    const query = process.argv.slice(3).join(" ");

    if (!targetSender || !query) {
      throw new Error(
        'Usage: node src/tests/testSearch.js "Tanisha" "Your question"'
      );
    }

    console.log("\nSearching for:", query);

    // Retrieve similar conversations
    const results = await searchSimilarChunks(
      query,
      targetSender,
      5
    );

    console.log("\n===== SEARCH RESULTS =====");

    console.log("Results found:", results.length);

    results.forEach((item, index) => {

      console.log(`\n--- RESULT ${index + 1} ---`);

      console.log(
        "Similarity:",
        Number(item.similarity).toFixed(4)
      );

      console.log("\nConversation:");
      console.log(item.chunk_text);

      console.log("\nOriginal response:");
      console.log(item.response_text);

    });

  } catch (error) {

    console.error("Search failed:", error.message);

  } finally {

    await pool.end();

  }
}

testSearch();