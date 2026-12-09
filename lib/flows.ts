/** Step diagrams for projects whose demo can't run in the browser yet (needs hardware, a phone, or private data). */

export type Flow = {
  label: string;
  steps: { title: string; detail: string; tags?: string[] }[];
  note?: string;
};

export const FLOWS: Record<string, Flow> = {
  "bottle-benchmark": {
    label: "Pipeline · every stage writes a CSV manifest",
    steps: [
      { title: "Crawl", detail: "Five public 3D sources, converted to one GLB format with license and SHA-256 per asset.", tags: ["Objaverse", "ABO", "GSO", "Sketchfab", "Thingiverse"] },
      { title: "Filter", detail: "CLIP scores renders, a reviewer checks the borderline ones, near-duplicates are confirmed and merged.", tags: ["CLIP", "manual review", "dedup"] },
      { title: "Normalize", detail: "Multi-object scenes are split, poses and scale are normalized, quality is scored and shapes are classified.", tags: ["trimesh", "Blender"] },
      { title: "Render", detail: "32 views per bottle at 512×512 with camera metadata, then a fixed train / val / test split.", tags: ["32 views"] },
      { title: "Train & infer", detail: "Adapters convert one dataset into each model's layout.", tags: ["OpenLRM", "PixelNeRF", "Splatter Image"] },
      { title: "Evaluate", detail: "Meshes are cleaned or extracted with marching cubes, then scored against ground truth.", tags: ["IoU", "Chamfer-L1", "normal consistency"] },
    ],
  },
  myrespondent: {
    label: "Architecture · one monorepo, shared TypeScript contracts",
    steps: [
      { title: "Import", detail: "Paste a Google Form link; its questions and validation rules are read into a schema.", tags: ["Google Forms"] },
      { title: "Set up", detail: "Choose 50–1000 responses and the Likert scale, then review the detected variables and indicators.", tags: ["Next.js"] },
      { title: "Generate & validate", detail: "A constraint-aware generator backtracks through every rule and targets a statistically reliable score.", tags: ["FastAPI"] },
      { title: "Pay & submit", detail: "Midtrans checkout, emails through Resend. Guest sessions work without an account.", tags: ["Midtrans", "Resend"] },
    ],
    note: "FastAPI checks authorization and ownership before touching Supabase Postgres; only the server can reach the database. Hosted on Vercel and Azure.",
  },
  fitfocus: {
    label: "How a session works · PC hub and phone on one LAN",
    steps: [
      { title: "Discover", detail: "The PC hub broadcasts itself over UDP; the phone finds it without typing an IP.", tags: ["UDP"] },
      { title: "Pair", detail: "Scan a QR code on the PC to pair the phone to the hub.", tags: ["QR", "Flutter"] },
      { title: "Focus", detail: "The session ticks live on both screens while the hub watches for blocked apps.", tags: ["Socket.IO", "FastAPI"] },
      { title: "Penalty", detail: "Open a blocked app and the phone switches to a penalty screen.", tags: ["realtime"] },
      { title: "Reps", detail: "ML Kit pose detection counts your reps; only then are you let back in.", tags: ["ML Kit", "pose"] },
    ],
  },
  recycraft: {
    label: "User flow · the frontend I built",
    steps: [
      { title: "Snap", detail: "Take a photo or import one from the gallery.", tags: ["camera"] },
      { title: "Verdict", detail: "Gemini names the item, estimates its size and decides whether it's recyclable.", tags: ["Gemini"] },
      { title: "Ideas", detail: "Simple and multi-item craft suggestions, each with a generated image and steps.", tags: ["image gen"] },
      { title: "Collect", detail: "Items you aren't ready to use are saved offline on the device.", tags: ["IndexedDB"] },
      { title: "Combine", detail: "Pick saved items together to unlock bigger crafts.", tags: ["React", "Tailwind"] },
    ],
  },
};
