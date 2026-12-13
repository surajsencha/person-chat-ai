import "dotenv/config";

import { readFile } from "node:fs/promises";

import { pool } from "../config/db.js";

import {
  parseWhatsAppChat
} from "../services/whatsappParser.js";

import {
  buildCommunicationProfile,
  initializeProfileStore,
  saveCommunicationProfile,
  getCommunicationProfile
} from "../services/personaProfileService.js";


async function testProfile() {

  try {

    const targetSender = process.argv[2];

    if (!targetSender) {
      throw new Error(
        'Usage: node src/tests/testPersonaProfile.js "Tanisha"'
      );
    }

    // Read chat
    const rawText = await readFile(
      "data/chat.txt",
      "utf-8"
    );

    // Parse messages
    const messages = parseWhatsAppChat(rawText);

    // Generate communication profile
    const profile = buildCommunicationProfile(
      messages,
      targetSender
    );

    // Initialize profile table
    await initializeProfileStore();

    // Save profile
    await saveCommunicationProfile(profile);

    // Verify saved profile
    const savedProfile = await getCommunicationProfile(
      targetSender
    );

    console.log("\n===== COMMUNICATION PROFILE =====");

    console.log(
      JSON.stringify(savedProfile, null, 2)
    );

    console.log("\nProfile saved successfully!");

  } catch (error) {

    console.error("Profile generation failed:", error.message);

  } finally {

    await pool.end();

  }
}

testProfile();