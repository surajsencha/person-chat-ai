export function parseWhatsAppChat(rawText) {

  const lines = rawText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/);

  const messages = [];

  let currentMessage = null;

  const flushMessage = () => {
    if (currentMessage) {
      messages.push(currentMessage);
    }
  };

  for (const line of lines) {

    // Detect beginning of a new WhatsApp message
    const match = line.match(
      /^\u200e?\[?(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?)\]?\s*(?:-\s*)?(.*)$/
    );

    if (match) {

      flushMessage();

      const [, date, time, content] = match;

      // Separate sender and message
      const colonIndex = content.indexOf(":");

      if (colonIndex > 0) {

        const sender = content
          .slice(0, colonIndex)
          .replace(/^\u200e+/, "")
          .trim();

        const text = content
          .slice(colonIndex + 1)
          .trim();

        currentMessage = {
          timestamp: `${date} ${time}`,
          sender,
          text,
          isSystem: false
        };

      } else {

        // Group notifications and other system events
        currentMessage = {
          timestamp: `${date} ${time}`,
          sender: null,
          text: content.trim(),
          isSystem: true
        };

      }

    } else if (currentMessage) {

      // Preserve multiline messages
      currentMessage.text += "\n" + line;

    }
  }

  flushMessage();

  return messages;
}