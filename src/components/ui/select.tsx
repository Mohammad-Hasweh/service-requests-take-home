import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "~/lib/utils";

type Props = SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, Props>(function Select(
  { className, children, ...rest },
  ref,
) {
  return (
    <select
      ref={ref}
      className={cn(
        "block w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm",
        "text-neutral-900",
        "focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600",
        "disabled:cursor-not-allowed disabled:bg-neutral-50",
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
});
