import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: string }) {
  const getVariant = (s: string) => {
    switch (s.toLowerCase()) {
      case 'active': return 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-emerald-200';
      case 'paused': return 'bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200';
      case 'archived': return 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getVariant(status)} capitalize transition-colors`}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
        status.toLowerCase() === 'active' ? 'bg-emerald-500' :
        status.toLowerCase() === 'paused' ? 'bg-amber-500' : 'bg-slate-400'
      }`} />
      {status.toLowerCase()}
    </div>
  );
}
