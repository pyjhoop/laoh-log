import type { ComponentPropsWithoutRef } from "react";

export function Container({ className = "", ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={`max-w-site mx-auto w-full px-4 sm:px-8 ${className}`} {...props} />;
}
