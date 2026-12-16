import type { SVGProps } from "react";
import type { AwardIcon as AwardIconName } from "@/lib/awards";
import { HeartHandshakeIcon, StarIcon, TrophyIcon } from "./icons";

const ICONS = { trophy: TrophyIcon, heart: HeartHandshakeIcon, star: StarIcon } as const;

/** The icon for an award (Game Changer: trophy, People's Champion: handshake, EzyAgric Star: star). */
export function AwardIcon({ icon, ...props }: { icon: AwardIconName } & SVGProps<SVGSVGElement>) {
  const Icon = ICONS[icon];
  return <Icon {...props} />;
}
