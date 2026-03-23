export function ActiveBadge({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
      Active
    </span>
  );
}

export function FavoriteBadge({ favorite }: { favorite: boolean }) {
  if (!favorite) return null;
  return (
    <span className="rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-100">
      Favorite
    </span>
  );
}
