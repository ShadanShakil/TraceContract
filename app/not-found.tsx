import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center py-20 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 border border-rose-200">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-slate-900">
        Project Not Found
      </h1>
      <p className="mt-1.5 text-sm text-slate-500">
        The contract workspace you requested does not exist or may have been
        removed.
      </p>
      <Link
        href="/"
        className={cn(buttonVariants({ variant: "default" }), "mt-5")}
      >
        Return to Overview Dashboard
      </Link>
    </div>
  );
}
