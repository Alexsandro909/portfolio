import { site } from "@/lib/site";
import { CopyEmail } from "./CopyEmail";
import { ThemeToggle } from "./ThemeToggle";

const external = [
  { href: site.links.linkedin, label: "LinkedIn" },
  { href: site.links.github, label: "GitHub · machinesr" },
  { href: site.links.github2, label: "GitHub · Alexsandro909" },
];

export function Footer() {
  return (
    <footer className="mt-40 border-t border-line">
      <div className="container-page py-16 md:py-24">
        <p className="type-label">Contact</p>
        <h2 className="type-h1 mt-4">Let&apos;s talk.</h2>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href={`mailto:${site.email}`}
            className="inline-flex h-11 items-center rounded-sm bg-accent px-5 font-medium text-accent-ink transition-opacity duration-150 hover:opacity-90"
          >
            Email me
          </a>
          <CopyEmail email={site.email} />
        </div>
        <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2">
          {external.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-muted transition-colors duration-150 hover:text-text"
              >
                {l.label} ↗
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex h-14 items-center justify-between">
          <p className="type-label">© {new Date().getFullYear()} {site.name}</p>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
