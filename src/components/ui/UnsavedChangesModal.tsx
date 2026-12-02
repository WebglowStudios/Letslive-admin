"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Save, X } from "lucide-react";

interface GuardOptions {
  isDirty: boolean;
  onSave: () => Promise<boolean>;
  fallbackUrl?: string;
}

export function useUnsavedNavigationGuard({ isDirty, onSave, fallbackUrl = "/itineraries" }: GuardOptions) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  const allowNavigationRef = useRef(false);
  const guardPushedRef = useRef(false);
  const pendingHrefRef = useRef<string | null>(null);

  const navigateNow = useCallback(() => {
    allowNavigationRef.current = true;
    const href = pendingHrefRef.current;
    pendingHrefRef.current = null;
    setModalOpen(false);

    if (href) {
      guardPushedRef.current = false;
      router.push(href);
      return;
    }

    const stepsBack = guardPushedRef.current ? -2 : -1;
    guardPushedRef.current = false;
    if (typeof window !== "undefined" && window.history.length > Math.abs(stepsBack)) {
      window.history.go(stepsBack);
    } else {
      router.push(fallbackUrl);
    }
  }, [fallbackUrl, router]);

  // Reset allowNavigation flag when form becomes clean after saving
  useEffect(() => {
    if (!isDirty) {
      allowNavigationRef.current = false;
    }
  }, [isDirty]);

  // Push one sentinel history state while dirty so browser Back button triggers our modal
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isDirty && !guardPushedRef.current && !allowNavigationRef.current) {
      window.history.pushState({ __unsavedGuard: true }, "", window.location.href);
      guardPushedRef.current = true;
    }
  }, [isDirty]);

  // Intercept browser Back button (popstate), internal link clicks, and tab close (beforeunload)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyRef.current && !allowNavigationRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    const handlePopState = () => {
      if (allowNavigationRef.current || !isDirtyRef.current) {
        guardPushedRef.current = false;
        return;
      }
      // Keep user on current page until they choose Save or Discard
      window.history.pushState({ __unsavedGuard: true }, "", window.location.href);
      guardPushedRef.current = true;
      pendingHrefRef.current = null;
      setModalOpen(true);
    };

    const handleDocumentClick = (e: MouseEvent) => {
      if (allowNavigationRef.current || !isDirtyRef.current) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;

      try {
        const destUrl = new URL(anchor.href, window.location.origin);
        if (destUrl.origin !== window.location.origin) return;
        const currentFull = window.location.pathname + window.location.search;
        const destFull = destUrl.pathname + destUrl.search;
        if (currentFull === destFull) return;

        e.preventDefault();
        e.stopPropagation();
        pendingHrefRef.current = destFull;
        setModalOpen(true);
      } catch {
        // Ignore malformed URLs
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, []);

  const requestBack = useCallback(
    (explicitHref?: string) => {
      if (!isDirtyRef.current || allowNavigationRef.current) {
        if (explicitHref) {
          allowNavigationRef.current = true;
          router.push(explicitHref);
        } else {
          pendingHrefRef.current = null;
          navigateNow();
        }
        return;
      }
      pendingHrefRef.current = explicitHref || null;
      setModalOpen(true);
    },
    [navigateNow, router]
  );

  const handleSaveAndLeave = useCallback(async () => {
    setSaving(true);
    try {
      const ok = await onSave();
      if (ok) {
        navigateNow();
      } else {
        setModalOpen(false);
        pendingHrefRef.current = null;
      }
    } finally {
      setSaving(false);
    }
  }, [navigateNow, onSave]);

  const handleDiscardAndLeave = useCallback(() => {
    navigateNow();
  }, [navigateNow]);

  const handleCancel = useCallback(() => {
    pendingHrefRef.current = null;
    setModalOpen(false);
  }, []);

  const allowNextNavigation = useCallback(() => {
    allowNavigationRef.current = true;
  }, []);

  return {
    modalOpen,
    saving,
    requestBack,
    handleSaveAndLeave,
    handleDiscardAndLeave,
    handleCancel,
    allowNextNavigation,
    confirmLeave: navigateNow,
  };
}

interface UnsavedChangesModalProps {
  open: boolean;
  saving?: boolean;
  title?: string;
  message?: string;
  onSaveAndLeave: () => void;
  onDiscardAndLeave: () => void;
  onCancel: () => void;
}

export function UnsavedChangesModal({
  open,
  saving = false,
  title = "Save changes before leaving?",
  message = "You have unsaved changes in this custom itinerary. If you go back without saving, your changes will be lost.",
  onSaveAndLeave,
  onDiscardAndLeave,
  onCancel,
}: UnsavedChangesModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between p-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">{title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Unsaved edits detected</p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 pb-5">
          <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 flex-wrap">
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50"
          >
            Keep Editing
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onDiscardAndLeave}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50"
          >
            Don&apos;t Save
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSaveAndLeave}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-700 shadow-xs transition-colors disabled:opacity-50"
          >
            <Save size={13} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
