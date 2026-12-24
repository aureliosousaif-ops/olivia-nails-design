import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "link" | "inverse";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background,color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[.98] disabled:opacity-40 disabled:pointer-events-none select-none";

const variants: Record<Variant, string> = {
  primary: "bg-plum text-pearl hover:bg-plum-dark shadow-[0_6px_18px_-8px_rgb(91_58_99/.7)]",
  secondary: "border-[1.5px] border-plum text-plum hover:bg-plum/5",
  ghost: "text-ink hover:bg-ink/5",
  danger: "border-[1.5px] border-danger text-danger hover:bg-danger-bg",
  link: "!rounded-none !px-0 !h-auto text-rose underline-offset-4 hover:underline",
  inverse: "bg-pearl text-plum hover:bg-white",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[15px]",
  lg: "h-13 px-7 text-base",
};

type Common = { variant?: Variant; size?: Size; loading?: boolean; className?: string; children: React.ReactNode };

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  ...rest
}: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={loading || rest.disabled}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  href,
  ...rest
}: Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const external = href.startsWith("http");
  if (external)
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cn(base, variants[variant], sizes[size], className)} {...rest}>
        {children}
      </a>
    );
  return (
    <Link href={href} className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </Link>
  );
}
