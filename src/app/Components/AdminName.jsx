// A name, with a small plain "admin" after it for admins
export default function AdminName({ role, name, className }) {
  if (role !== "admin") {
    return <span className={className}>{name}</span>;
  }

  return (
    <span className="inline-flex items-baseline gap-2">
      <span className={className}>{name}</span>
      <span className="film-edge text-xs font-normal text-slate-500 dark:text-fog">admin</span>
    </span>
  );
}
