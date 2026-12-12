export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-gray-500 py-10 justify-center w-full" role="status">
      <span className="h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      {label}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="w-full rounded border border-red-300 bg-red-50 text-red-700 p-4 flex items-center justify-between gap-4" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="px-3 py-1 rounded bg-red-600 text-white hover:bg-red-700">
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <p className="w-full text-center text-gray-500 py-10">{message}</p>;
}
