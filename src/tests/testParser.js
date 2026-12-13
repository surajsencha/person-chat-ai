import { readFile } from "node:fs/promises";
import { parseWhatsAppChat } from "../services/whatsappParser.js";

async function testParser() {

  try {

    const rawText = await readFile(
      "data/chat.txt",
      "utf-8"
    );

    const messages = parseWhatsAppChat(rawText);

    const senders = [
      ...new Set(
        messages
          .filter(msg => msg.sender)
          .map(msg => msg.sender)
      )
    ];

    console.log("\n===== PARSER RESULTS =====");

    console.log("Total messages:", messages.length);
    console.log("Total senders:", senders.length);
    console.log("Senders:", senders);

    console.log("\nFirst 5 messages:");

    console.table(
      messages.slice(0, 5).map(msg => ({
        timestamp: msg.timestamp,
        sender: msg.sender ?? "SYSTEM",
        message: msg.text.slice(0, 60)
      }))
    );

  } catch (error) {

    console.error("Parser error:", error.message);

  }
}

testParser();