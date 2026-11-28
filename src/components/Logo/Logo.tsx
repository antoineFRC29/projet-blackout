import sign from "../../assets/logo-blackout.webp";
import styles from "./Logo.module.css";

interface LogoProps {
  /** "wordmark": brass lettering, readable small. "sign": the creator's illustrated tavern sign. */
  variant?: "wordmark" | "sign";
  /** Font size of the wordmark, in px (the sign sizes itself to the screen). */
  height?: number;
}

export function Logo({ variant = "wordmark", height = 44 }: LogoProps) {
  if (variant === "sign") {
    return <img src={sign} alt="Blackout" className={styles.sign} width={1200} height={416} />;
  }
  return (
    <h1 className={styles.wordmark} style={{ fontSize: height }}>
      Blackout
    </h1>
  );
}
