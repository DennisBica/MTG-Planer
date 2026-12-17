export function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            MTG-Planer är inofficiellt Fan Content tillåtet under Wizards of the
            Coast Fan Content Policy. Inte godkänt eller sponsrat av Wizards.
            Delar av det material som används tillhör Wizards of the Coast.
            &copy;Wizards of the Coast LLC.
          </p>
          <p className="shrink-0 sm:text-right">
            Kortdata och kortbilder via{" "}
            <a
              href="https://scryfall.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline decoration-border-subtle underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              Scryfall
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
