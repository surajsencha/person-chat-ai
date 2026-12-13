import { embeddings } from "../config/ollama.js";

export async function generateEmbeddings(chunks, batchSize = 8) {

  if (!Array.isArray(chunks)) {
    throw new Error("Chunks must be an array");
  }

  const results = [];

  for (let i = 0; i < chunks.length; i += batchSize) {

    const batch = chunks.slice(i, i + batchSize);
    const texts = batch.map(chunk => chunk.queryText);

    console.log(
      `Processing batch ${Math.floor(i / batchSize) + 1}: ` +
      `${i + 1}-${i + batch.length} / ${chunks.length}`
    );

    let vectors;

    try {

      vectors = await embeddings.embedDocuments(texts);

    } catch (batchError) {

      console.error("Batch failed. Identifying problematic input...");

      // Test each input individually to isolate the failure
      for (let j = 0; j < texts.length; j++) {

        try {

          await embeddings.embedQuery(texts[j]);

        } catch (singleError) {

          const badChunk = batch[j];

          throw new Error(
            `Oversized or invalid embedding input detected!\n` +
            `Chunk: ${i + j + 1}\n` +
            `Characters: ${texts[j]?.length ?? 0}\n` +
            `Timestamp: ${badChunk.metadata?.timestamp}\n` +
            `Preview: ${String(texts[j]).slice(0, 150)}\n` +
            `Original error: ${singleError.message}`
          );

        }

      }

      // Individual inputs worked, but the batch failed
      throw new Error(
        `Batch ${Math.floor(i / batchSize) + 1} failed, ` +
        `although individual inputs worked. Try a smaller batch size. ` +
        batchError.message
      );

    }

    if (vectors.length !== batch.length) {
      throw new Error("Embedding count mismatch");
    }

    batch.forEach((chunk, index) => {

      results.push({
        ...chunk,
        embedding: vectors[index]
      });

    });

    console.log(
      `Embedded ${Math.min(i + batchSize, chunks.length)} / ${chunks.length} chunks`
    );

  }

  return results;
}