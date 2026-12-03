"use client";

/**
 * Demande au gestionnaire de mots de passe du navigateur (Chrome / Google Password Manager,
 * Safari, Edge) d'enregistrer ou de mettre à jour les identifiants après un submit SPA.
 */
export async function saveBrowserCredential(
  identifier: string,
  password: string,
  displayName?: string
): Promise<void> {
  if (typeof window === "undefined") return;
  const cleanId = identifier.trim();
  if (!cleanId || !password) return;

  try {
    const PwdCred = (
      window as unknown as {
        PasswordCredential?: new (init: {
          id: string;
          password: string;
          name?: string;
        }) => Credential;
      }
    ).PasswordCredential;

    if (PwdCred && navigator.credentials?.store) {
      await navigator.credentials.store(
        new PwdCred({
          id: cleanId,
          password,
          name: displayName?.trim() || cleanId,
        })
      );
    }
  } catch {
    // Certains navigateurs (Safari, Firefox) ne supportent pas PasswordCredential
    // et s'appuient uniquement sur les attributs HTML autocomplete.
  }
}
