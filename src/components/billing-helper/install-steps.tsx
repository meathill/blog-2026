interface InstallStepsProps {
  title: string;
  steps: { title: string; desc: string }[];
}

export default function InstallSteps({ title, steps }: InstallStepsProps) {
  return (
    <div className="mt-14">
      <h3 className="mb-8 text-center text-xl font-bold md:text-2xl">{title}</h3>
      <ol className="grid gap-5 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="rounded-xl border border-border bg-card p-6">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-amber-500/10 font-semibold text-amber-700 dark:text-amber-300">
              {index + 1}
            </span>
            <h4 className="mb-2 mt-4 font-semibold">{step.title}</h4>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{step.desc}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
