import type { Metadata } from "next";
import Link from "next/link";
import { DecodeText } from "@/components/motion/DecodeText";

export const metadata: Metadata = { title: "Not found", robots: { index: false } };

export default function NotFound() {
  return (
    <section className="container-page flex min-h-[60svh] flex-col justify-center py-24">
      <p className="type-label">404 · no detection</p>
      <DecodeText as="h1" className="type-h1 mt-4" text="Nothing in frame." />
      <p className="mt-4 text-muted">This page doesn&apos;t exist — or it moved.</p>
      <Link href="/" className="mt-8 text-sm underline underline-offset-4 hover:text-accent-text">
        ← Back home
      </Link>
    </section>
  );
}
