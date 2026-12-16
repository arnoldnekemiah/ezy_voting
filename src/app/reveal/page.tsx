import type { Metadata } from "next";
import { RevealShow } from "@/components/RevealShow";

export const metadata: Metadata = {
  title: "Reveal · EzyAgric Christmas Awards",
  robots: { index: false, follow: false },
};

export default function RevealPage() {
  return <RevealShow />;
}
