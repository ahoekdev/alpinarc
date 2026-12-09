import { Heart } from "lucide-react";
import styles from "./favorite-button.module.css";

type FavoriteButtonProps = {
  name: string;
  pressed: boolean;
  onClick: () => void;
};

/** A heart toggle for marking `name` as a favorite: filled when pressed. */
export function FavoriteButton({
  name,
  pressed,
  onClick,
}: FavoriteButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-pressed={pressed}
      aria-label={`Favorite ${name}`}
      onClick={onClick}
    >
      <Heart aria-hidden="true" fill={pressed ? "currentColor" : "none"} />
    </button>
  );
}
