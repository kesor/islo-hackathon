// Example artifact representing a codified intent check, not a production gate.
export const hasIntent = change => Boolean(change.intent?.trim());
