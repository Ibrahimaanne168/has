import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/service-role";
import { passwordRegex, passwordRequirementsMessage } from "@/lib/validators";
import { sendTelegramAdminNotification } from "@/lib/telegram";

const oauthCompleteSchema = z
  .object({
    fullName: z.string().min(3, "Le nom complet doit comporter au moins 3 caractères").max(100),
    username: z
      .string()
      .min(3, "L'identifiant doit comporter au moins 3 caractères")
      .max(30, "L'identifiant ne peut dépasser 30 caractères")
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        "L'identifiant ne peut contenir que des lettres, chiffres, points, tirets"
      ),
    password: z.string().regex(passwordRegex, passwordRequirementsMessage),
    confirmPassword: z.string(),
    filiere: z.enum(["MPI", "SML", "MIASS"]).optional(),
    niveau: z.enum(["L1", "L2", "NB"]).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: sessionError,
    } = await supabase.auth.getUser();

    if (sessionError || !user || !user.email) {
      return NextResponse.json(
        { error: "Session OAuth expirée ou absente. Veuillez vous reconnecter." },
        { status: 401 }
      );
    }

    if (
      user.user_metadata?.is_active === true &&
      user.user_metadata?.statut_inscription === "valide"
    ) {
      return NextResponse.json(
        { error: "Ce compte est déjà validé. Connectez-vous directement à l'ENT." },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parseResult = oauthCompleteSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues[0]?.message || "Données invalides" },
        { status: 400 }
      );
    }

    const { fullName, username, password, filiere, niveau } = parseResult.data;
    const cleanUsername = username.toLowerCase().trim();
    const cleanEmail = user.email.toLowerCase().trim();

    const supabaseAdmin = createAdminClient();

    // Vérification unicité du username dans profiles
    try {
      const { data: existingProfile } = await supabaseAdmin
        .from("profiles")
        .select("id, statut_inscription")
        .eq("username", cleanUsername)
        .maybeSingle();

      if (
        existingProfile &&
        existingProfile.id !== user.id &&
        existingProfile.statut_inscription !== "refuse"
      ) {
        const base = cleanUsername.replace(/[^a-z0-9]/g, "");
        const year = new Date().getFullYear().toString().slice(-2);
        const r = () => Math.floor(10 + Math.random() * 90);
        const suggestions = [
          ...new Set([`${base}${year}`, `${base}${r()}`, `${base}_has`, `${base}${r()}`]),
        ].slice(0, 4);
        return NextResponse.json(
          { error: `L'identifiant « ${cleanUsername} » est déjà pris.`, suggestions },
          { status: 409 }
        );
      }
    } catch {}

    const { data: allUsers } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
    const usersList = allUsers?.users || [];

    const usernameTakenByActive = usersList.some((u) => {
      if (u.id === user.id) return false;
      const meta = u.user_metadata || {};
      if (meta.statut_inscription === "refuse") return false;
      return (meta.username || "").toLowerCase() === cleanUsername;
    });

    if (usernameTakenByActive) {
      const base = cleanUsername.replace(/[^a-z0-9]/g, "");
      const year = new Date().getFullYear().toString().slice(-2);
      const r = () => Math.floor(10 + Math.random() * 90);
      const suggestions = [
        ...new Set([`${base}${year}`, `${base}${r()}`, `${base}_has`, `${base}${r()}`]),
      ].slice(0, 4);
      return NextResponse.json(
        { error: `L'identifiant « ${cleanUsername} » est déjà pris.`, suggestions },
        { status: 409 }
      );
    }

    // Calcul séquentiel du matricule étudiant officiel (ETU001, ETU002...)
    let maxEtudiantNum = 0;
    for (const u of usersList) {
      if (u.user_metadata?.role === "etudiant") {
        const m = (u.user_metadata?.matricule || "").trim();
        const match = m.match(/^ETU(\d+)$/i);
        if (match) {
          const num = parseInt(match[1], 10);
          if (!isNaN(num) && num > maxEtudiantNum) maxEtudiantNum = num;
        }
      }
    }

    try {
      const { data: dbProfiles } = await supabaseAdmin
        .from("profiles")
        .select("matricule")
        .eq("role", "etudiant");
      if (dbProfiles) {
        for (const p of dbProfiles) {
          const m = (p.matricule || "").trim();
          const match = m.match(/^ETU(\d+)$/i);
          if (match) {
            const num = parseInt(match[1], 10);
            if (!isNaN(num) && num > maxEtudiantNum) maxEtudiantNum = num;
          }
        }
      }
    } catch {}

    const matricule = `ETU${String(maxEtudiantNum + 1).padStart(3, "0")}`;
    const filiereChoice = filiere || "MPI";
    const niveauChoice = niveau || "L1";
    const classeChoice = `${niveauChoice}-${filiereChoice}`;

    const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
      user_metadata: {
        ...user.user_metadata,
        full_name: fullName.trim(),
        username: cleanUsername,
        role: "etudiant",
        filiere: filiereChoice,
        niveau: niveauChoice,
        classe: classeChoice,
        matricule,
        is_active: false,
        statut_inscription: "en_attente",
      },
    });

    if (updateErr) {
      return NextResponse.json(
        { error: `Erreur de mise à jour du compte : ${updateErr.message}` },
        { status: 400 }
      );
    }

    const baseProfileData = {
      id: user.id,
      email: cleanEmail,
      username: cleanUsername,
      full_name: fullName.trim(),
      role: "etudiant",
      matricule,
      telephone: null,
      is_active: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
      ...baseProfileData,
      statut_inscription: "en_attente",
    });

    if (profileError) {
      await supabaseAdmin.from("profiles").upsert(baseProfileData);
    }

    try {
      await sendTelegramAdminNotification({
        studentId: user.id,
        fullName: fullName.trim(),
        filiere: filiereChoice,
        niveau: niveauChoice,
        username: cleanUsername,
        phone: null,
      });
    } catch {}

    try {
      const ip = request.headers.get("x-forwarded-for") || "local";
      await supabaseAdmin.from("audit_logs").insert({
        user_id: user.id,
        action: "DEMANDE_INSCRIPTION_ETUDIANT_OAUTH",
        details: {
          email: cleanEmail,
          matricule,
          username: cleanUsername,
          filiere: filiereChoice,
          niveau: niveauChoice,
        },
        ip_address: ip,
      });
    } catch {}

    // Déconnexion immédiate : le compte reste en attente de validation admin
    await supabase.auth.signOut();

    return NextResponse.json({
      success: true,
      pendingApproval: true,
      user: {
        id: user.id,
        email: cleanEmail,
        fullName: fullName.trim(),
        username: cleanUsername,
        matricule,
        filiere: filiereChoice,
        niveau: niveauChoice,
        role: "etudiant",
        is_active: false,
        statut_inscription: "en_attente",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur interne";
    console.error("[OAUTH-COMPLETE-ERROR]", message);
    return NextResponse.json(
      { error: "Impossible de finaliser la demande d'inscription." },
      { status: 500 }
    );
  }
}
