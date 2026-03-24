"use client";

import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import styles from "./page.module.css";

export default function RegisterPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  if (!loading && user) return null;

  return (
    <div className="bp-page">
      <main className={styles.main}>
        <div className={styles.card}>
          <h1 className={styles.heading}>Registro cerrado</h1>
          <p className={styles.sub}>
            El acceso a esta plataforma es por invitación. Si adquiriste una
            suscripción a través de Hotmart, tu cuenta se crea automáticamente.
          </p>

          <Link href="/login" className={styles.submit} style={{ textAlign: "center" }}>
            Iniciar sesión
          </Link>
        </div>
      </main>
    </div>
  );
}
