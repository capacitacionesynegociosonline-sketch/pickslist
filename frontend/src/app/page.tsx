"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import styles from "./page.module.css";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  if (!loading && user) return null;

  return (
    <div className="bp-page">
      <main className={styles.main}>
        <section className={styles.hero}>
          <Image
            src="/logo.jpeg"
            alt="Bajos Placeres"
            width={96}
            height={96}
            className={styles.logo}
            priority
          />
          <p className={styles.kicker}>Bajos Placeres</p>
          <h1 className={styles.title}>
            Pronósticos deportivos con enfoque profesional
          </h1>
          <p className={styles.subtitle}>
            Accede a los picks del día, cuotas verificadas y links directos a
            cada apuesta. Todo en un solo lugar.
          </p>
          <div className={styles.ctas}>
            <Link href="/register" className={styles.primaryCta}>
              Crear cuenta
            </Link>
            <Link href="/login" className={styles.secondaryCta}>
              Ya tengo cuenta
            </Link>
          </div>
        </section>

        <section className={styles.features}>
          <article className={styles.featureCard}>
            <span className={styles.featureIcon}>⚡</span>
            <h3>Acceso rápido</h3>
            <p>Consulta la jornada del día con un solo click desde tu dashboard.</p>
          </article>
          <article className={styles.featureCard}>
            <span className={styles.featureIcon}>🎯</span>
            <h3>Picks verificados</h3>
            <p>Cada pronóstico incluye deporte, tipo de apuesta y cuota exacta.</p>
          </article>
          <article className={styles.featureCard}>
            <span className={styles.featureIcon}>🔗</span>
            <h3>Link directo</h3>
            <p>Abre la apuesta en la casa de apuestas sin perder tiempo buscando.</p>
          </article>
        </section>
      </main>
    </div>
  );
}
