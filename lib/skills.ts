export const domains = {
  vision: "Vision",
  "3d": "3D",
  "voice-language": "Voice & Language",
  fullstack: "Full-stack",
} as const;

export type DomainId = keyof typeof domains;

/** Single source of truth for skills. "Used in N projects" is computed from project data. */
export const skills = {
  // Vision
  mediapipe: { label: "MediaPipe", domain: "vision" },
  opencv: { label: "OpenCV", domain: "vision" },
  yolo: { label: "YOLO", domain: "vision" },
  pytorch: { label: "PyTorch", domain: "vision" },
  tensorflow: { label: "TensorFlow / Keras", domain: "vision" },
  tfjs: { label: "TF.js", domain: "vision" },
  mlkit: { label: "ML Kit", domain: "vision" },
  "pose-estimation": { label: "Pose estimation", domain: "vision" },
  "sequence-models": { label: "GRU / Transformer", domain: "vision" },
  // 3D
  "3d-reconstruction": { label: "3D reconstruction", domain: "3d" },
  "mesh-processing": { label: "Mesh processing", domain: "3d" },
  blender: { label: "Blender rendering", domain: "3d" },
  clip: { label: "CLIP filtering", domain: "3d" },
  "data-pipelines": { label: "Data pipelines", domain: "3d" },
  // Voice & language
  whisper: { label: "Whisper", domain: "voice-language" },
  "voice-cloning": { label: "Voice cloning", domain: "voice-language" },
  "wake-word": { label: "Wake-word", domain: "voice-language" },
  ollama: { label: "Ollama", domain: "voice-language" },
  "classic-nlp": { label: "TF-IDF / SVM", domain: "voice-language" },
  gemini: { label: "Gemini API", domain: "voice-language" },
  // Full-stack
  nextjs: { label: "Next.js", domain: "fullstack" },
  react: { label: "React", domain: "fullstack" },
  typescript: { label: "TypeScript", domain: "fullstack" },
  fastapi: { label: "FastAPI", domain: "fullstack" },
  supabase: { label: "Supabase / Postgres", domain: "fullstack" },
  flutter: { label: "Flutter", domain: "fullstack" },
  websockets: { label: "WebSockets", domain: "fullstack" },
  esp32: { label: "ESP32 / C++", domain: "fullstack" },
} as const satisfies Record<string, { label: string; domain: DomainId }>;

export type SkillId = keyof typeof skills;
