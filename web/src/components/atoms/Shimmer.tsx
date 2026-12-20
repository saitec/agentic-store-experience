/** Shimmering label — signals the agent is processing.
 * Saitec: pulses opacity instead of a gradient sweep (no gradients rule). */
export function Shimmer({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-block text-ink ${className}`}
      style={{ animation: "shimmer-text 1.8s ease-in-out infinite" }}
    >
      {children}
    </span>
  );
}
