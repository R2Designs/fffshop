import type { Metadata } from "next";
import { PageFrame } from "@/components/PageFrame";
import { SavedView } from "@/components/SavedView";

export const metadata: Metadata = {
  title: "Saved",
  description: "Everything you’ve hearted on goshopp, ready to share.",
  robots: { index: false, follow: false },
};

export default function SavedPage() {
  return (
    <PageFrame>
      <SavedView />
    </PageFrame>
  );
}
