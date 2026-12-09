import Link from "next/link";
import { byTier, projects, skillUsage, teamLabel } from "@/lib/content";
import { domains, type DomainId } from "@/lib/skills";
import { site } from "@/lib/site";
import { ProjectCard, frameLabel, posterTransition } from "@/components/work/ProjectCard";
import { Viewfinder } from "@/components/work/Viewfinder";
import { Hero } from "@/components/hero/Hero";
import { HeroPoster } from "@/components/hero/HeroPoster";
import { VisionHeroButton } from "@/components/vision/VisionHeroButton";
import { Chip, StatusChips } from "@/components/ui/Chip";
import { Poster } from "@/components/posters/Poster";

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.url,
  jobTitle: site.title,
  description: site.description,
  affiliation: { "@type": "CollegeOrUniversity", name: "BINUS University" },
  sameAs: [site.links.linkedin, site.links.github, site.links.github2],
  knowsAbout: ["Computer vision", "3D reconstruction", "Speech recognition", "Machine learning", "Full-stack development"],
};

const tryIt = [
  { slug: "permafit", label: "Count your squats", input: "camera" },
  { slug: "math-gesture", label: "Answer with your fingers", input: "camera" },
  { slug: "ai-news-detector", label: "Is this article AI?", input: "text" },
];

export default function Home() {
  const flagships = byTier("flagship");
  const lab = byTier("lab");
  const usage = skillUsage();
  const proof = [
    { value: "2nd", label: "National hackathon" },
    { value: String(projects.length), label: "Projects" },
    { value: "1", label: "Research paper submitted" },
    { value: "500+", label: "Commits on one product" },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      <Hero poster={<HeroPoster />}>
        <p className="type-label">{site.heroLabel}</p>
        <h1 className="type-display mt-6">{site.name}</h1>
        <p className="mt-6 max-w-xl text-xl leading-8 text-muted md:text-2xl md:leading-9">{site.heroLine}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/work/"
            className="inline-flex h-11 items-center rounded-sm bg-accent px-5 font-medium text-accent-ink transition-opacity duration-150 hover:opacity-90"
          >
            View work →
          </Link>
          <VisionHeroButton />
        </div>
        <p className="type-label mt-10 flex items-center gap-2 lg:mt-16">
          <span className="inline-block size-1.5 rounded-full bg-accent" aria-hidden />
          {site.status}
        </p>
      </Hero>

      {/* Proof strip */}
      <section className="border-y border-line">
        <dl className="container-page grid grid-cols-2 md:grid-cols-4">
          {proof.map((p, i) => (
            <div
              key={p.label}
              className={`flex flex-col-reverse py-8 md:py-10 ${i % 2 === 1 ? "pl-6 md:pl-8" : ""} ${i > 0 ? "md:border-l md:border-line md:pl-8" : ""}`}
            >
              <dt className="type-label mt-2">{p.label}</dt>
              <dd className="type-metric">{p.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Selected work: pinned viewfinder on desktop, card grid below lg */}
      <section data-reveal className="container-page mt-40">
        <div className="flex items-end justify-between">
          <h2 className="type-label">Selected work</h2>
          <Link href="/work/" className="text-sm text-muted hover:text-text">
            All {projects.length} projects →
          </Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:hidden">
          {flagships.map((p) => (
            <ProjectCard key={p.slug} project={p} size="lg" />
          ))}
        </div>
        <div className="hidden lg:block">
          <Viewfinder
            items={flagships.map((p) => ({
              slug: p.slug,
              href: `/work/${p.slug}/`,
              title: p.title,
              label: frameLabel(p),
              transition: posterTransition(p.slug),
              poster: <Poster slug={p.slug} title={p.title} />,
              body: (
                <>
                  <h3 className="type-h2 mt-4">{p.title}</h3>
                  <p className="mt-4 max-w-md text-lg leading-7 text-muted">{p.tagline}</p>
                  {p.metrics[0] && (
                    <p className="mt-6 flex items-baseline gap-3">
                      <span className="font-mono text-2xl">{p.metrics[0].value}</span>
                      <span className="type-label">{p.metrics[0].label}</span>
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap gap-2">
                    <StatusChips status={p.status} />
                    <Chip>{teamLabel(p)}</Chip>
                  </div>
                  <Link
                    href={`/work/${p.slug}/`}
                    className="mt-8 inline-flex w-fit items-center gap-2 text-sm underline-offset-4 hover:underline"
                  >
                    Case study →
                  </Link>
                </>
              ),
            }))}
          />
        </div>
      </section>

      {/* Try it */}
      <section data-reveal className="container-page mt-40">
        <div className="flex items-end justify-between">
          <h2 className="type-label">Try it — runs in your browser</h2>
          <Link href="/play/" className="text-sm text-muted hover:text-text">
            All demos →
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {tryIt.map((t) => (
            <li key={t.slug}>
              <Link
                href="/play/"
                className="group block rounded-sm border border-line bg-surface p-4 transition-colors duration-300 hover:border-line-strong"
              >
                <div className="aspect-[16/10] overflow-hidden rounded-sm bg-surface-2">
                  <Poster slug={t.slug} title={t.label} />
                </div>
                <p className="mt-4 flex items-baseline justify-between gap-4">
                  <span className="font-medium">{t.label}</span>
                  <span className="type-label">{t.input}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Capabilities */}
      <section data-reveal className="container-page mt-40">
        <h2 className="type-label">Capabilities</h2>
        <div className="mt-8 grid gap-px overflow-hidden rounded-sm border border-line bg-line md:grid-cols-4">
          {(Object.keys(domains) as DomainId[]).map((d) => (
            <div key={d} className="bg-bg p-6">
              <h3 className="type-h3">{domains[d]}</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {usage
                  .filter((s) => s.domain === d)
                  .map((s) => (
                    <li key={s.id} className="rounded-sm border border-line px-2 py-1 text-sm text-muted">
                      {s.label} <span className="font-mono text-xs text-dim">×{s.projects.length}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Now building */}
      {lab.length > 0 && (
        <section data-reveal className="container-page mt-40">
          <h2 className="type-label">Now building</h2>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {lab.map((p) => (
              <li key={p.slug} className="flex flex-col gap-1 py-5 md:flex-row md:items-baseline md:gap-6">
                <span className="flex items-center gap-2 font-medium">
                  <span className="inline-block size-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
                  {p.title}
                </span>
                <span className="text-muted">{p.tagline}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
