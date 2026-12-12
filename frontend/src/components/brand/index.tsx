import { HeartPulse } from "lucide-react";

export function LogoMark({ size = "md" }: { size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-12 w-12 rounded-2xl" : "h-9 w-9 rounded-xl";
  const icon = size === "lg" ? 26 : 20;
  return (
    <span className={`${box} inline-flex items-center justify-center bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-600/30`}>
      <HeartPulse size={icon} strokeWidth={2.25} aria-hidden />
    </span>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex flex-col leading-tight">
        <span className="text-[15px] font-semibold tracking-tight">
          CareNote <span className="text-brand-600 dark:text-brand-400">AI</span>
        </span>
        <span className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">Care summaries for families</span>
      </span>
    </span>
  );
}
