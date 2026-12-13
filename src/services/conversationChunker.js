export function createConversationChunks(
  messages,
  targetSender,
  contextTurns = 2
) {
  // Remove system messages and empty messages
  const cleanMessages = messages.filter(
    msg =>
      !msg.isSystem &&
      msg.sender &&
      msg.text?.trim()
  );

  // Step 1: Group consecutive messages from the same sender
  const turns = [];

  for (const message of cleanMessages) {

    const lastTurn = turns[turns.length - 1];

    if (lastTurn && lastTurn.sender === message.sender) {
      lastTurn.messages.push(message);
    } else {
      turns.push({
        sender: message.sender,
        messages: [message]
      });
    }
  }

  const chunks = [];

  // Step 2: Find every turn belonging to the target person
  for (let i = 1; i < turns.length; i++) {

    const targetTurn = turns[i];

    if (targetTurn.sender !== targetSender) {
      continue;
    }

    // Previous turn is the message the target was responding to
    const incomingTurn = turns[i - 1];

    if (incomingTurn.sender === targetSender) {
      continue;
    }

    // Step 3: Get surrounding conversational context
    const context = turns.slice(
      Math.max(0, i - contextTurns),
      i
    );

    const formatTurn = turn => {

      const text = turn.messages
        .map(msg => msg.text)
        .join("\n");

      return `${turn.sender}: ${text}`;
    };

    const contextText = context
      .map(formatTurn)
      .join("\n");

    // Important: Embed only the last incoming message
    const lastIncomingMessage =
      incomingTurn.messages[incomingTurn.messages.length - 1];

    const queryText = lastIncomingMessage.text.trim();

    // Target person's actual response
    const responseText = targetTurn.messages
      .map(msg => msg.text)
      .join("\n");

    const text = `
${contextText}

${targetSender}: ${responseText}
`.trim();

    chunks.push({

      // This will be embedded
      queryText,

      // This provides additional context to the LLM
      contextText,

      // This is the target person's original response
      responseText,

      // Full historical conversation
      text,

      metadata: {
        targetSender,
        sourceSender: incomingTurn.sender,
        timestamp:
          targetTurn.messages[
            targetTurn.messages.length - 1
          ].timestamp,
        response: responseText,
        contextTurnCount: context.length
      }

    });
  }

  return chunks;
}