"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";

export function ContactSection() {
  const { t } = useLanguage();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          subject: formData.subject || "Demande d'information",
          message: formData.message,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Impossible d'envoyer le message.");
      }

      setSuccessMsg(data.message || "Votre message a été transmis avec succès à notre équipe.");
      setFormData({ fullName: "", email: "", phone: "", subject: "", message: "" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de transmission";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      id="contact"
      className="py-14 sm:py-24 bg-white dark:bg-[#0B0F14] border-t border-[#e6ebf2] dark:border-[#263241] transition-colors"
    >
      <div className="max-w-[540px] lg:max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="lg:grid lg:grid-cols-[340px_1fr] lg:items-start lg:gap-16">
          <div className="hidden lg:block pt-2 space-y-4">
            <h2 className="font-serif text-[42px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
              {t("nav_contact")}
            </h2>
            <p className="text-[16px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
              Une question sur les cours, l&apos;inscription ou les fascicules ? Écrivez directement à notre équipe.
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-xs font-semibold text-[#0e2643] dark:text-[#F5F7FA]">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Réponse rapide par email
            </div>
          </div>

          <div className="lg:max-w-[640px] sm:bg-white sm:dark:bg-[#111821] sm:border sm:border-[#e6ebf2] sm:dark:border-[#263241] sm:rounded-[24px] sm:p-8 lg:p-9 sm:shadow-[0_2px_10px_rgba(13,27,47,0.04)]">
            {/* En-tête mobile/tablette sans étiquette en majuscules */}
            <h2 className="lg:hidden font-serif text-[28px] sm:text-[32px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight mb-6">
              {t("nav_contact")}
            </h2>

          {/* Feedback */}
          {successMsg && (
            <div className="mb-6 p-4 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" strokeWidth={1.8} />
              <p className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200">
                {successMsg}
              </p>
            </div>
          )}
          {errorMsg && (
            <div className="mb-6 p-4 rounded-[12px] bg-red-50 dark:bg-rose-950/30 border border-red-200 dark:border-rose-900/50 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-rose-400 shrink-0 mt-0.5" strokeWidth={1.8} />
              <p className="text-xs sm:text-sm font-medium text-red-800 dark:text-rose-200">
                {errorMsg}
              </p>
            </div>
          )}

          {/* Formulaire */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 lg:gap-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Nom complet */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-name" className="text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                  {t("contact_fullname")} <span className="text-[#c2410c]" aria-hidden="true">*</span>
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  placeholder={t("contact_placeholder_name")}
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="block w-full h-12 lg:h-[50px] rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] px-4 text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80]/65 dark:placeholder-[#687585] focus:border-[#0e2643] dark:focus:border-[#6093cb] focus:bg-white dark:focus:bg-[#1a2431] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/30 transition-colors"
                />
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-email" className="text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                  {t("contact_email")} <span className="text-[#c2410c]" aria-hidden="true">*</span>
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  placeholder="amadou@exemple.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="block w-full h-12 lg:h-[50px] rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] px-4 text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80]/65 dark:placeholder-[#687585] focus:border-[#0e2643] dark:focus:border-[#6093cb] focus:bg-white dark:focus:bg-[#1a2431] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/30 transition-colors"
                />
              </div>
            </div>

            {/* Objet */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contact-subject" className="text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                {t("contact_subject")} <span className="text-[#c2410c]" aria-hidden="true">*</span>
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                placeholder={t("contact_placeholder_subject")}
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="block w-full h-12 lg:h-[50px] rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] px-4 text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80]/65 dark:placeholder-[#687585] focus:border-[#0e2643] dark:focus:border-[#6093cb] focus:bg-white dark:focus:bg-[#1a2431] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/30 transition-colors"
              />
            </div>

            {/* Message */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contact-message" className="text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                {t("contact_message")} <span className="text-[#c2410c]" aria-hidden="true">*</span>
              </label>
              <textarea
                id="contact-message"
                required
                rows={4}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder={t("contact_placeholder_message")}
                className="block w-full rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] px-4 py-3 text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80]/65 dark:placeholder-[#687585] focus:border-[#0e2643] dark:focus:border-[#6093cb] focus:bg-white dark:focus:bg-[#1a2431] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/30 transition-colors resize-none"
              />
            </div>

            {/* Bouton d'action */}
            <Button
              type="submit"
              variant="accent"
              size="lg"
              isLoading={isLoading}
              rightIcon={<Send className="w-4 h-4" strokeWidth={1.8} />}
              className="w-full justify-center mt-2 lg:min-h-[52px]"
            >
              {isLoading ? t("contact_sending") : t("contact_btn_send")}
            </Button>
          </form>
        </div>
        </div>
      </div>
    </section>
  );
}
