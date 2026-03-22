import { useState, type ReactNode } from "react";

type Props = {
  src?: string | null;
  alt: string;
  className?: string;
  fallback: ReactNode;
};

export function SafeImage({ src, alt, className, fallback }: Props) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <>{fallback}</>;
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
