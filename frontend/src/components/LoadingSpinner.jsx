export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5" role="status">
      <span className="brand-loader" aria-hidden="true" />
      <p className="text-muted small fw-medium mt-3 mb-0">{label}</p>
    </div>
  );
}
