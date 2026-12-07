"use client";

import React, { useState, useEffect } from "react";
import { AlertCircle, Calendar, Clock, X } from "lucide-react";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { getPaymentWarningState, getStudentPaymentStatus, StudentPaymentStatus } from "@/lib/paymentValidation";

interface PaymentReminderBannerProps {
  className?: string;
  forceShow?: boolean;
}

/**
 * Petite bande discrète et élégante affichant le rappel de renouvellement
 * sur l'accueil de l'espace étudiant : "Paiement à renouveler avant le ....."
 */
export function PaymentReminderBanner({ className = "", forceShow = false }: PaymentReminderBannerProps) {
  const { user, loading } = useCurrentUser();
  const [dismissed, setDismissed] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<StudentPaymentStatus | null>(null);

  useEffect(() => {
    if (!user || loading) return;
    if (user.role && user.role !== "etudiant") return;

    const status = getStudentPaymentStatus(user);
    setPaymentStatus(status);
  }, [user, loading]);

  if (loading || !paymentStatus) return null;
  if (dismissed && !forceShow) return null;
  if (user && getPaymentWarningState(user).isWarningActive) return null;

  const shouldShowReminder = paymentStatus.isReminderActive || forceShow;
  const isExpired = paymentStatus.isExpired;

  if (!shouldShowReminder && !isExpired) {
    return null;
  }

  return (
    <div
      role="alert"
      className={`w-full rounded-[16px] transition-colors border px-3.5 py-2.5 sm:px-4 sm:py-2.5 flex items-center justify-between gap-3 text-xs bg-white dark:bg-[#111821] ${
        isExpired
          ? "border-rose-300 dark:border-rose-900/60 text-rose-800 dark:text-rose-200"
          : "border-[#e6ebf2] dark:border-[#263241] text-[#0e2643] dark:text-[#F5F7FA]"
      } ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`w-7 h-7 rounded-[10px] flex items-center justify-center shrink-0 ${
            isExpired
              ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
              : "bg-[#fdf1eb] dark:bg-[#151D27] text-[#e0511b] dark:text-[#f69562]"
          }`}
        >
          {isExpired ? <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.8} /> : <Clock className="w-3.5 h-3.5" strokeWidth={1.8} />}
        </span>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
          <span className="font-semibold text-xs leading-tight">
            {isExpired ? (
              <>
                <span className="font-bold">Accès expiré :</span> Paiement à renouveler auprès de l&apos;administration
              </>
            ) : (
              <span className="font-semibold text-[#0e2643] dark:text-[#F5F7FA]">
                {paymentStatus.reminderMessage}
              </span>
            )}
          </span>

          {!isExpired && paymentStatus.daysRemaining > 0 && (
            <span className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0]">
              ({paymentStatus.daysRemaining} jour{paymentStatus.daysRemaining > 1 ? "s" : ""} restant{paymentStatus.daysRemaining > 1 ? "s" : ""})
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {!isExpired && (
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#AAB4C0]">
            <Calendar className="w-2.5 h-2.5" strokeWidth={1.8} />
            {paymentStatus.shortExpirationDate}
          </span>
        )}

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Masquer le rappel"
          className="p-1 rounded-md hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] text-[#5a6a80] hover:text-[#0e2643] transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
