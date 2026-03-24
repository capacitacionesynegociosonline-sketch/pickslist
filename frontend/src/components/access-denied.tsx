import Link from "next/link";
import styles from "./access-denied.module.css";

type AccessDeniedProps = {
  title: string;
  description: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
};

export default function AccessDenied({
  title,
  description,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: Readonly<AccessDeniedProps>) {
  return (
    <div className="bp-page">
      <main className={styles.main}>
        <section className={styles.card}>
          <span className={styles.code}>403</span>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>

          <div className={styles.actions}>
            <Link href={primaryHref} className={styles.primaryAction}>
              {primaryLabel}
            </Link>
            <Link href={secondaryHref} className={styles.secondaryAction}>
              {secondaryLabel}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}