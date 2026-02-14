export function FeatureCards() {
  const features = [
    {
      title: "Be Relentlessly Curious",
      description:
        "Cross boundaries. Challenge assumptions. Expand your mental map.",
    },
    {
      title: "Engage Fully",
      description:
        "Commit to depth. Build mastery through immersion.",
    },
    {
      title: "Think From First Principles",
      description:
        "Strip ideas to their core. Build upward with precision.",
    },
  ];

  return (
    <section className="px-4 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-2xl font-semibold text-white sm:text-3xl">
          Be curious and connected
        </h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6"
            >
              <h3 className="font-medium text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-zinc-400">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
