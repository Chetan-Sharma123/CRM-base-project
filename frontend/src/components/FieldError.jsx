export default function FieldError({ message }) {
  if (!message) return null;

  return <span className="text-danger small d-block mt-1">{message}</span>;
}
