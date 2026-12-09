import { Heart } from "lucide-react";
import { IconButton } from "@/components/ui/button/button";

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
    <IconButton
      label={`Favorite ${name}`}
      aria-pressed={pressed}
      onClick={onClick}
    >
      <Heart aria-hidden="true" fill={pressed ? "currentColor" : "none"} />
    </IconButton>
  );
}
