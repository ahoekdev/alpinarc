import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button/button";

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
    <Button
      variant="icon"
      aria-pressed={pressed}
      aria-label={`Favorite ${name}`}
      onClick={onClick}
    >
      <Heart aria-hidden="true" fill={pressed ? "currentColor" : "none"} />
    </Button>
  );
}
