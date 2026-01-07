// Scopes are now managed via environment variables only
// This makes the app serverless-compatible (no file system writes)

export function getStoredScopes(): string[] {
    const scopes = process.env.SCOPES || "";
    return scopes.split(",").map(s => s.trim()).filter(Boolean);
}

// Note: Dynamic scope updates are not supported with environment variables
// To update scopes, you must update the SCOPES environment variable and redeploy
export function storeScopes(scopes: string[]) {
    console.warn("Dynamic scope updates are not supported with environment variables.");
    console.warn("To update scopes, set the SCOPES environment variable and redeploy.");
    console.warn("Requested scopes:", scopes.join(", "));
}
