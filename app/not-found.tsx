import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-page flex min-h-[60svh] flex-col justify-center py-24">
      <p className="type-label">404 · no detection</p>
      <h1 className="type-h1 mt-4">Nothing in frame.</h1>
      <p className="mt-4 text-muted">This page doesn&apos;t exist — or it moved.</p>
      <Link href="/" className="mt-8 text-sm underline underline-offset-4 hover:text-accent-text">
        ← Back home
      </Link>
    </section>
  );
}
