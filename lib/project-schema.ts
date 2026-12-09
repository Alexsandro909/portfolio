import { z } from "zod";
import { domains, skills } from "./skills";

const domainId = z.enum(Object.keys(domains) as [keyof typeof domains, ...(keyof typeof domains)[]]);
const skillId = z.enum(Object.keys(skills) as [keyof typeof skills, ...(keyof typeof skills)[]]);

const words = (max: number) =>
  z.string().refine((s) => s.trim().split(/\s+/).length <= max, `must be ≤ ${max} words`);

export const projectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  tagline: z.string().max(90),
  year: z.number().int(),
  period: z.string(),
  tier: z.enum(["flagship", "featured", "lab"]),
  order: z.number().int(),
  status: z.array(z.enum(["live", "award", "research", "private", "in-progress", "experimental", "offline"])),
  domains: z.array(domainId).min(1),
  team: z.object({
    size: z.number().int().min(1),
    credits: z.array(z.object({ name: z.string(), url: z.url().optional() })).optional(),
  }),
  role: z.string(),
  built: z.array(words(20)).max(3),
  how: words(60),
  stack: z.array(z.string()),
  skills: z.array(skillId),
  metrics: z.array(z.object({ value: z.string(), label: z.string() })).max(3),
  links: z.object({
    live: z.url().optional(),
    repo: z.url().optional(),
    extraRepo: z.object({ label: z.string(), url: z.url() }).optional(),
    private: z.boolean().optional(),
  }),
  award: z.string().optional(),
  demo: z.object({
    kind: z.enum(["pose", "hands-math", "sign", "sentence", "text", "detections", "model-compare", "pipeline", "flow", "video", "none"]),
    note: z.string().optional(),
  }),
  underTheHood: z.array(z.string()).optional(),
});

export type Project = z.infer<typeof projectSchema>;
export type ProjectInput = z.input<typeof projectSchema>;
