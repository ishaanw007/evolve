import type { ReactNode } from "react";
import { PageHero } from "./PageHero";
import { Reveal } from "./Reveal";

export type LegalSection = {
  heading: string;
  body: ReactNode;
};

export function LegalPage({
  eyebrow,
  title,
  subtitle,
  lastUpdated,
  sections,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} subtitle={subtitle} />

      <section className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-20">
        <Reveal>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Last updated:</span> {lastUpdated}
          </p>
        </Reveal>

        <div className="mt-10 space-y-10">
          {sections.map((section, i) => (
            <Reveal key={section.heading}>
              <article>
                <h2 className="text-xl font-semibold tracking-tight">
                  {i + 1}. {section.heading}
                </h2>
                <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline [&_li]:ml-5 [&_ul]:list-disc [&_ul]:space-y-2">
                  {section.body}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
