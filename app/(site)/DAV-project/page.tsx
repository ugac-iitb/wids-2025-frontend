import { Metadata } from "next";
import DAVProjectPage from "@/components/DAVProject";

export const metadata: Metadata = {
  title: "DAV WiDS Project | WiDS 2026",
  description:
    "Explore the Beginner (ML Odyssey) and Advanced (Build Your Own DSA Tutor) tracks offered by DAV under WiDS 2026.",
};

export default function Page() {
  return <DAVProjectPage />;
}
