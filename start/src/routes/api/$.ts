import { createFileRoute } from "@tanstack/react-router";
import { forward } from "@/lib/api/forward";

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      GET: forward,
      HEAD: forward,
      POST: forward,
      PUT: forward,
      PATCH: forward,
      DELETE: forward,
      OPTIONS: forward,
    },
  },
});
