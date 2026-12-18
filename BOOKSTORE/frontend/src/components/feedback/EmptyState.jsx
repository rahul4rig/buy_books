import { BookOpen } from 'lucide-react';

export function EmptyState({ icon: Icon = BookOpen, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate/20 bg-white/70 px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender text-violet">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-bold text-slate mb-1">{title}</h3>
      {description && <p className="text-sm text-slate-muted max-w-md mb-5">{description}</p>}
      {action}
    </div>
  );
}
