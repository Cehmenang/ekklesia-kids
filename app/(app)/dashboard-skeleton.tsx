export default function DashboardSkeleton() {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-md bg-light-surface">
      <div className="h-80 rounded-b-[28px] bg-light-primary" />
      <div className="space-y-gutter-lg px-page-margin pt-gutter-xl">
        <div className="h-5 w-48 animate-pulse rounded-sm bg-light-surface-container" />
        <div className="h-14 animate-pulse rounded-sm bg-light-surface-container" />
        <div className="h-14 animate-pulse rounded-sm bg-light-surface-container" />
      </div>
    </div>
  );
}