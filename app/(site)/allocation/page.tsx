import { Metadata } from "next";
import Allocation from "@/components/Allocation";

export const metadata: Metadata = {
  title: "WiDS - Final Allocation",
  description: "View your final WiDS 6.0 project allocation and WhatsApp group link.",
};

const AllocationPage = () => {
  return (
    <div>
      <Allocation />
    </div>
  );
};

export default AllocationPage;
