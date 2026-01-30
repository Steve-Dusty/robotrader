"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Layers } from "lucide-react";

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: "/marketplace", label: "Marketplace" },
    { href: "/deck", label: "My Deck" },
    { href: "/publisher", label: "Publish" },
    { href: "/live", label: "Live Map" },
  ];

  return (
    <nav className="border-b border-white/[0.08] bg-[#0a0a0a]/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center shadow-lg shadow-purple-500/25 group-hover:shadow-purple-500/40 transition-all">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">RoboTrader</span>
          </Link>

          {/* Center Navigation */}
          <div className="flex gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200",
                  pathname === link.href
                    ? "text-white bg-white/10"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-3">
            <Button
              onClick={() => router.push("/marketplace")}
              variant="outline"
              className="h-10 px-5 text-sm font-medium border border-white/10 hover:border-white/20 hover:bg-white/5 text-white transition-all duration-200 rounded-lg bg-transparent"
            >
              Sign In
            </Button>
            <Button
              onClick={() => router.push("/marketplace")}
              className="h-10 px-5 text-sm font-semibold bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white rounded-lg transition-all"
            >
              Get Started
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
