export function PlaceholderPage({ title }: { title: string }) {
  return (
    <section className="rounded-lg border border-border-default bg-surface-default p-6">
      <h2 className="text-h1 text-text-primary">{title}</h2>
      <p className="mt-2 text-body text-text-secondary">قريباً</p>
    </section>
  );
}
