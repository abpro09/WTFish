export default function Footer() {
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-6 text-sm text-zinc-400 sm:px-8">
        <p>© {new Date().getFullYear()} <span className="font-semibold text-zinc-200">WTFish.site</span></p>
        <p>For educational practice. Independent of the National Testing Agency.</p>
      </div>
    </footer>
  );
}
