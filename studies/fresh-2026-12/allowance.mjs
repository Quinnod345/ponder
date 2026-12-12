// Subscription limit messages appear in stderr, final text, and rate-limit events.
const limitMessage = /usage limit|rate limit|hit your (?:\d+-hour |weekly |daily )?limit|limit reached|quota exceeded|too many requests|\b429\b/i;

export function isAllowanceError(...messages) {
  return messages.some((message) => typeof message === 'string' && limitMessage.test(message));
}
