"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Activity } from "lucide-react";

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
    <nav className="border-b border-[rgba(255,255,255,0.06)] bg-[#09090b]/90 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div className="w-9 h-9 rounded-lg bg-[#f59e0b] flex items-center justify-center transition-all duration-300 group-hover:shadow-[0_0_20px_rgba(245,158,11,0.4)]">
                <Activity className="w-[18px] h-[18px] text-[#09090b]" strokeWidth={2.5} />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-[15px] font-semibold text-[#fafafa] tracking-tight">RoboTrader</span>
              <span className="text-[10px] text-[#71717a] font-medium tracking-widest uppercase">Terminal</span>
            </div>
          </Link>

          {/* Center Navigation */}
          <div className="flex items-center gap-1 bg-[#111113] border border-[rgba(255,255,255,0.06)] rounded-lg p-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-4 py-1.5 text-[13px] font-medium rounded-md transition-all duration-200",
                  pathname === link.href
                    ? "text-[#09090b] bg-[#f59e0b] shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                    : "text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[rgba(255,255,255,0.05)]"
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
              variant="ghost"
              className="h-9 px-4 text-[13px]"
            >
              Sign In
            </Button>
            <Button
              onClick={() => router.push("/marketplace")}
              className="h-9 px-4 text-[13px]"
            >
              Get Started
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
