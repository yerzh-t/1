export function LoadingState({ message = 'Loading workspace data...' }: { message?: string }) {
  return (
    <div className="state-panel">
      <div className="loading-spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
