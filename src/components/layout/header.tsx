export default function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="glass-panel border-b border-white/10 px-6 py-4 flex items-center justify-between">
      <div>
        <h1 className="text-xl font-bold text-white">{title}</h1>
        <p className="text-[10px] font-mono text-[#00f5ff]">{subtitle}</p>
      </div>
      <button className="p-2 text-slate-400 hover:text-white transition-colors z-50" title="System Parameters">
        <span className="material-symbols-outlined">settings</span>
      </button>
    </header>
  );
}
