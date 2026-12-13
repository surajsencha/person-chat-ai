import { chatModel, embeddings } from "../config/ollama.js";

async function testModels() {
  try {
    // Test embedding model
    console.log("\nTesting embedding model...");

    const vector = await embeddings.embedQuery(
      "I'm bored, let's go outside."
    );

    console.log("Embedding generated!");
    console.log("Vector dimensions:", vector.length);
    console.log("First 5 values:", vector.slice(0, 5));

    // Test LLM
    console.log("\nTesting chat model...");

    const response = await chatModel.invoke(
      "Reply casually to this: Bro, what are you doing?"
    );

    console.log("LLM response:", response.content);

  } catch (error) {
    console.error("Error:", error.message);
  }
}

testModels();