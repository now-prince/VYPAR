interface PlaceholderScreenProps {
  title: string;
  description: string;
}

export function PlaceholderScreen({ title, description }: PlaceholderScreenProps) {
  return (
    <section className="placeholder-card">
      <h1 className="placeholder-title">{title}</h1>
      <p className="placeholder-copy">{description}</p>
    </section>
  );
}
