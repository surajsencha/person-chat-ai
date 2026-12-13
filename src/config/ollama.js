import { ChatOllama, OllamaEmbeddings } from "@langchain/ollama";

const baseUrl = "http://localhost:11434";

export const chatModel = new ChatOllama({
  model: "qwen3.5:4b",
  baseUrl,

  temperature: 0.5,
  numCtx: 4096,
  numPredict: 150,
  repeatPenalty: 1.1,
  think: false
});

export const embeddings = new OllamaEmbeddings({
  model: "nomic-embed-text",
  baseUrl
});