import styles from "@/components/home-styles.json";

export function MobileLogo({ dark = false }: { dark?: boolean }) {
  return <span className={dark ? "m-logo m-logoDark" : "m-logo"}>transport<i>in</i>paris</span>;
}

export function DesktopLogo({ dark = false }: { dark?: boolean }) {
  const className = dark ? `${styles.wordmark} ${styles.wordmarkDark}` : styles.wordmark;
  return <span className={className}>transport<i>in</i>paris</span>;
}
