export default function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-5">
      <div className="h-10 w-56 rounded bg-line" />
      <div className="h-24 rounded bg-line" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-72 rounded bg-line" />
        <div className="h-72 rounded bg-line" />
      </div>
    </div>
  );
}
