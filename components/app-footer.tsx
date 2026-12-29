import Image from "next/image";

/**
 * Minimal single-line footer crediting CreTech.
 */
export function AppFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface">
      <div className="mx-auto flex max-w-3xl items-center justify-center gap-2 px-4 py-4 text-xs text-ink-secondary sm:px-6">
        <span>Powered by</span>
        <Image
          src="/cretech-logo.png"
          alt="CreTech"
          width={96}
          height={32}
          className="h-4 w-auto object-contain"
        />
      </div>
    </footer>
  );
}
