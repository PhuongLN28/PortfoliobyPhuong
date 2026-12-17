import {
  Button,
  Chip,
  Container,
  ExperienceItem,
  LinkCard,
  ProjectCard,
  Section,
  StatCard,
  TerminalCard,
} from '@phuong/ui';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import {
  about,
  contact,
  experience,
  hero,
  projects,
  skills,
  stats,
  terminal,
} from '@/content/profile';

export default function HomePage() {
  return (
    <>
      <SiteNav onHome />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden pb-16 pt-12 lg:pb-24 lg:pt-[120px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 mx-auto max-w-page"
          >
            <div className="absolute -right-20 top-[62px] size-[440px] rounded-full bg-violet/10 blur-[90px]" />
            <div className="absolute right-[60px] top-[-258px] size-[520px] rounded-full bg-accent/10 blur-[90px]" />
          </div>
          <Container className="relative grid items-center gap-12 lg:grid-cols-[1fr_500px] lg:gap-[72px]">
            <div className="flex flex-col items-start gap-7">
              <span className="inline-flex items-center gap-[10px] rounded-chip border border-accent/35 bg-accent/[0.08] px-4 py-2 font-mono text-[13px] font-medium text-accent">
                <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
                {hero.badge}
              </span>
              <h1 className="font-display text-[52px] font-bold leading-[100%] tracking-[-0.03em] text-text sm:text-[64px] lg:text-display-xl">
                {hero.name}
              </h1>
              <p className="font-display text-[22px] font-medium leading-[135%] tracking-[-0.01em] text-text sm:text-[26px] lg:text-lead">
                {hero.lead.map((part, i) =>
                  'accent' in part ? (
                    <span key={i} className="text-accent">
                      {part.text}
                    </span>
                  ) : (
                    part.text
                  ),
                )}
              </p>
              <p className="font-sans text-body-lg text-muted">{hero.body}</p>
              <div className="flex flex-wrap items-center gap-4">
                <Button href={hero.primaryCta.href}>{hero.primaryCta.label}</Button>
                <Button href={hero.secondaryCta.href} variant="secondary">
                  {hero.secondaryCta.label}
                </Button>
              </div>
            </div>
            <TerminalCard filename={terminal.filename} lines={terminal.lines} />
          </Container>
        </section>

        {/* Stats */}
        <Container className="grid grid-cols-1 gap-6 pb-16 sm:grid-cols-2 lg:grid-cols-4 lg:pb-24">
          {stats.map((s) => (
            <StatCard key={s.value} value={s.value} label={s.label} />
          ))}
        </Container>

        {/* About */}
        <Section id="about" eyebrow={about.eyebrow} title={about.title}>
          <div className="grid gap-10 lg:grid-cols-[1fr_440px] lg:gap-[72px]">
            <p className="font-sans text-[18px] leading-[170%] text-text lg:text-body-xl">
              {about.body}
            </p>
            <ul>
              {about.focus.map((f) => (
                <li key={f.title} className="flex gap-4 border-b border-border py-5">
                  <span className="font-mono text-[18px] text-accent" aria-hidden="true">
                    →
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-h3-sm text-text">{f.title}</h3>
                    <p className="font-sans text-body-sm leading-[1.2] text-muted">
                      {f.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* Experience */}
        <Section id="experience" eyebrow={experience.eyebrow} title={experience.title}>
          <div>
            {experience.items.map((item) => (
              <ExperienceItem key={item.company} {...item} />
            ))}
          </div>
        </Section>

        {/* Projects */}
        <Section id="projects" eyebrow={projects.eyebrow} title={projects.title} alt>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.items.map((item, i) => (
              <ProjectCard key={item.title} no={String(i + 1).padStart(2, '0')} {...item} />
            ))}
          </div>
        </Section>

        {/* Skills */}
        <Section id="skills" eyebrow={skills.eyebrow} title={skills.title}>
          <div className="grid gap-6 md:grid-cols-2">
            {skills.groups.map((g) => (
              <div
                key={g.title}
                className="flex flex-col gap-5 rounded-card border border-border bg-surface p-7 shadow-card"
              >
                <h3 className="font-display text-h3-md text-text">{g.title}</h3>
                <ul className="flex flex-wrap gap-[10px]">
                  {g.items.map((item) => (
                    <li key={item}>
                      <Chip>{item}</Chip>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        {/* Contact */}
        <section
          id="contact"
          className="relative scroll-mt-nav overflow-hidden border-t border-border py-20 lg:py-[120px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[120px] h-[320px] w-[700px] max-w-full -translate-x-1/2 rounded-full bg-accent/10 blur-[80px]"
          />
          <Container className="relative flex flex-col items-center gap-7 text-center">
            <p className="font-mono text-eyebrow uppercase text-accent">{contact.eyebrow}</p>
            <h2 className="max-w-[900px] font-display text-[40px] font-bold leading-[105%] tracking-[-0.03em] text-text sm:text-[56px] lg:text-display-lg">
              {contact.title}
            </h2>
            <p className="max-w-[640px] font-sans text-body-lg leading-[165%] text-muted">
              {contact.body}
            </p>
            <div className="flex w-full flex-col items-stretch justify-center gap-4 sm:w-auto sm:flex-row sm:flex-wrap">
              {contact.links.map((l) => (
                <div key={l.label} className="text-left sm:w-[280px]">
                  <LinkCard {...l} />
                </div>
              ))}
            </div>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
