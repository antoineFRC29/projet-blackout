import map from "../../assets/board/map.webp";
import styles from "./BoardScene.module.css";

/** The aged paper, and on it the cobbled road from the tavern to the castle, engraved from the creator's own cards. */
export function BoardScene() {
  return (
    <>
      <div className={styles.paper} />
      <img src={map} alt="" className={styles.map} />
    </>
  );
}
