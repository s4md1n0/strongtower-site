import { defineConfig } from "astro/config";

export default defineConfig({
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
        "object-src 'none'",
        "font-src 'self' https://fonts.gstatic.com",
      ],
      styleDirective: { resources: ["'self'", "https://fonts.googleapis.com"] },
    },
  },
});
