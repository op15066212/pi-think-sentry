/** Runtime snapshot is synchronized from session-doctor; unknown protocols are protected. */
export function canCleanSignature(message: unknown): boolean;
export function hasThinkingSignature(content: unknown): content is Record<string, unknown>[];
export function stripThinkingSignatures(content: unknown): unknown;
export function effectiveContent(entry: unknown, edit?: unknown): unknown;
