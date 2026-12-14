import type { Metadata } from "next";
import { StyleGuideView } from "@/features/styleguide/components/StyleGuideView";

export const metadata: Metadata = {
  title: "Style guide",
};

/** Living style guide for design system v2 ("Signal Glass"). */
export default function StyleGuidePage() {
  return <StyleGuideView />;
}
