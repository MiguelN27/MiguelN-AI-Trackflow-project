import Image from "next/image";

/**
 * Tracky's face: the van from the TrackFlow logo, cropped into a white disc. Sized by the
 * caller (`className`, e.g. `h-14 w-14`); the crop scales with it. Decorative: whatever
 * holds it carries the words.
 */
export function TrackyMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-[color:var(--hairline)] ${className}`}
    >
      <Image
        src="/trackflow-logo.png"
        alt=""
        width={1536}
        height={1024}
        sizes="96px"
        className="absolute top-[15%] left-[-19%] h-auto w-[140%] max-w-none"
      />
    </span>
  );
}
