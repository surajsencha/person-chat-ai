import { pool } from "../config/db.js";

const STOP_WORDS = new Set([
  "the", "is", "am", "are", "was", "were",
  "a", "an", "to", "of", "in", "on", "at",
  "and", "or", "but", "for", "with", "this",
  "that", "it", "i", "you", "he", "she",
  "we", "they", "me", "my", "your", "so",
  "just", "not", "be", "do", "did", "have"
]);

const HINGLISH_MARKERS = new Set([
  "hai", "hain", "hu", "ho", "tha", "thi",
  "the", "kya", "kyu", "kyun", "nahi", "nai",
  "haan", "han", "acha", "accha", "achha",
  "bhai", "yaar", "arey", "arre", "toh",
  "mujhe", "mera", "meri", "tum", "tera",
  "teri", "aap", "abhi", "kal", "aaj",
  "kuch", "kaise", "kaisa", "kaisi",
  "kahan", "kidhar", "bas", "sahi",
  "chal", "chalo", "bata", "bta"
]);

function percentage(part, total) {
  return total ? Number((part / total * 100).toFixed(2)) : 0;
}

function getMedian(numbers) {
  if (!numbers.length) return 0;

  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function getTopItems(map, limit = 10) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value, count]) => ({ value, count }));
}


export function buildCommunicationProfile(messages, targetSender) {

  const userMessages = messages.filter(
    msg =>
      msg.sender === targetSender &&
      !msg.isSystem &&
      msg.text?.trim()
  );

  if (!userMessages.length) {
    throw new Error(
      `No messages found for ${targetSender}`
    );
  }

  const lengths = [];
  const wordCounts = [];

  const wordFrequency = new Map();
  const phraseFrequency = new Map();
  const hinglishFrequency = new Map();
  const emojiFrequency = new Map();

  let questionCount = 0;
  let exclamationCount = 0;
  let emojiMessageCount = 0;
  let shortMessageCount = 0;
  let lowercaseStartCount = 0;

  let latinCount = 0;
  let devanagariCount = 0;
  let otherLetterCount = 0;
  let totalLetters = 0;

  let totalWords = 0;
  let totalHinglishMarkers = 0;

  for (const message of userMessages) {

    const text = message.text.trim();

    const tokens = (
      text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
    );

    const words = tokens.length;

    lengths.push(text.length);
    wordCounts.push(words);
    totalWords += words;

    // Message patterns
    if (text.length <= 25) shortMessageCount++;

    if (text.includes("?")) questionCount++;
    if (text.includes("!")) exclamationCount++;

    if (/^[a-z]/.test(text)) lowercaseStartCount++;

    // Script usage
    const latin = (text.match(/[A-Za-z]/g) || []).length;

    const devanagari = (
      text.match(/[\u0900-\u097F]/g) || []
    ).length;

    const letters = (
      text.match(/\p{L}/gu) || []
    ).length;

    latinCount += latin;
    devanagariCount += devanagari;
    totalLetters += letters;

    // Count remaining letters in other scripts
    otherLetterCount += Math.max(
      0,
      letters - latin - devanagari
    );

    // Hinglish markers
    for (const word of tokens) {

      if (HINGLISH_MARKERS.has(word)) {

        totalHinglishMarkers++;

        hinglishFrequency.set(
          word,
          (hinglishFrequency.get(word) || 0) + 1
        );

      }

      if (
        word.length > 2 &&
        !STOP_WORDS.has(word)
      ) {

        wordFrequency.set(
          word,
          (wordFrequency.get(word) || 0) + 1
        );

      }
    }

    // Repeated 2-word and 3-word phrases
    for (const size of [2, 3]) {

      for (let i = 0; i <= tokens.length - size; i++) {

        const phrase = tokens
          .slice(i, i + size)
          .join(" ");

        phraseFrequency.set(
          phrase,
          (phraseFrequency.get(phrase) || 0) + 1
        );

      }
    }

    // Emoji detection
    const emojis = text.match(/\p{Extended_Pictographic}/gu) || [];

    if (emojis.length > 0) emojiMessageCount++;

    for (const emoji of emojis) {

      emojiFrequency.set(
        emoji,
        (emojiFrequency.get(emoji) || 0) + 1
      );

    }
  }

  const messageCount = userMessages.length;

  const profile = {
    schemaVersion: 1,
    targetSender,

    messageCount,

    statistics: {
      averageMessageLength: Number(
        (lengths.reduce((a, b) => a + b, 0) / messageCount).toFixed(2)
      ),

      medianMessageLength: getMedian(lengths),

      averageWordsPerMessage: Number(
        (totalWords / messageCount).toFixed(2)
      ),

      shortMessagePercentage: percentage(
        shortMessageCount,
        messageCount
      ),

      questionPercentage: percentage(
        questionCount,
        messageCount
      ),

      exclamationPercentage: percentage(
        exclamationCount,
        messageCount
      ),

      emojiPercentage: percentage(
        emojiMessageCount,
        messageCount
      ),

      lowercaseStartPercentage: percentage(
        lowercaseStartCount,
        messageCount
      )
    },

    languageSignals: {
      latinPercentage: percentage(latinCount, totalLetters),

      devanagariPercentage: percentage(
        devanagariCount,
        totalLetters
      ),

      otherScriptPercentage: percentage(
        otherLetterCount,
        totalLetters
      ),

      hinglishMarkerPercentage: percentage(
        totalHinglishMarkers,
        totalWords
      ),

      frequentHinglishMarkers: getTopItems(
        hinglishFrequency,
        15
      )
    },

    commonWords: getTopItems(wordFrequency, 15),

    commonPhrases: getTopItems(phraseFrequency, 10)
      .filter(item => item.count >= 2),

    commonEmojis: getTopItems(emojiFrequency, 10),

    generatedAt: new Date().toISOString()
  };

  return profile;
}


// Create profile storage table
export async function initializeProfileStore() {

  await pool.query(`
    CREATE TABLE IF NOT EXISTS persona_profiles (

      target_sender TEXT PRIMARY KEY,

      profile JSONB NOT NULL,

      updated_at TIMESTAMPTZ DEFAULT NOW()

    );
  `);

}


// Save or update profile
export async function saveCommunicationProfile(profile) {

  await pool.query(
    `
      INSERT INTO persona_profiles (
        target_sender,
        profile,
        updated_at
      )

      VALUES ($1, $2, NOW())

      ON CONFLICT (target_sender)

      DO UPDATE SET
        profile = EXCLUDED.profile,
        updated_at = NOW();
    `,
    [
      profile.targetSender,
      JSON.stringify(profile)
    ]
  );

}


// Retrieve profile
export async function getCommunicationProfile(targetSender) {

  const result = await pool.query(
    `
      SELECT profile
      FROM persona_profiles
      WHERE target_sender = $1;
    `,
    [targetSender]
  );

  return result.rows[0]?.profile ?? null;

}