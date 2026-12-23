import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BusinessForm } from "@/components/forms";
import { SimplePage } from "@/components/simple-page";
import { getBusiness, requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Set up your business" };

export default async function Setup() {
  const user = await requireUser();
  if (await getBusiness(user.id)) redirect("/dashboard");
  return (
    <SimplePage>
      <h1 className="mb-6">Set up your business</h1>
      <BusinessForm initial={{}} submit="Create my link and sign" />
    </SimplePage>
  );
}
