// A relative URL only resolves in the browser; on the server the API is called directly.
export const apiBaseUrl =
  typeof window === "undefined" ? process.env.API_URL : "/api";
