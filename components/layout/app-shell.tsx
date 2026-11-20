"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import { useState } from "react";

import { BookmarksProvider } from "@/components/bookmarks/bookmarks-provider";
import { ToastProvider } from "@/components/toast-provider";
import { Button } from "@/components/ui/button";

import { Header } from "./header";
import { SidebarContent } from "./sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <ToastProvider>
      <BookmarksProvider>
        <div className="flex min-h-dvh">
          <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r bg-sidebar lg:block">
            <SidebarContent />
          </aside>

          {/* Mobile and tablet: the sidebar slides in as a drawer. */}
          <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogPrimitive.Portal>
              <DialogPrimitive.Backdrop className="fixed inset-0 z-40 bg-black/30 duration-200 data-closed:animate-out data-closed:fade-out-0 data-open:animate-in data-open:fade-in-0 lg:hidden" />
              <DialogPrimitive.Popup
                aria-label="Navigation"
                className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r bg-sidebar shadow-xl duration-200 outline-none data-closed:animate-out data-closed:slide-out-to-left data-open:animate-in data-open:slide-in-from-left lg:hidden"
              >
                <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
                <SidebarContent onNavigate={() => setMenuOpen(false)} />
                <DialogPrimitive.Close
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-4 right-3"
                      aria-label="Close navigation"
                    />
                  }
                >
                  <XIcon />
                </DialogPrimitive.Close>
              </DialogPrimitive.Popup>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>

          <div className="flex min-w-0 flex-1 flex-col">
            <Header onOpenMenu={() => setMenuOpen(true)} />
            <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
          </div>
        </div>
      </BookmarksProvider>
    </ToastProvider>
  );
}
