type PlaceholderPageProps = {
  title: string;
  description?: string;
};

export default function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <section className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-primary">{title}</h2>
          <p className="text-sm text-muted">{description ?? 'Esta vista está en migración.'}</p>
        </div>
      </div>
      <div className="card text-sm text-muted">
        Contenido pendiente de migración desde el frontend actual.
      </div>
    </section>
  );
}
