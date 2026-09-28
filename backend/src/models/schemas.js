// Zod schemas for request validation. Node/Express equivalent of Pydantic
// models. Every route imports its request schema from here - one source of
// truth for shapes, same as schemas.py was in the FastAPI version.


import { z } from "zod";

export const GenerateRequestSchema = z.object({
  repo_url: z.string().refine((val) => val.includes("github.com"), {
    message: "URL must be a github.com repository URL",
  }),
});
