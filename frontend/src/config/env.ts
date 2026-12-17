import "server-only";

import { z } from "zod";

const schema = z.object({
  API_INTERNAL_URL: z.url().default("http://localhost:8080"),
});

export const env = schema.parse(process.env);
