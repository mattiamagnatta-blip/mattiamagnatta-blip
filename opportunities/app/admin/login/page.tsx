import type { Metadata } from "next";
import { Page } from "@/components/bits";
import { LoginForm } from "@/components/admin-forms";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false } };

export default function Login() {
  return <Page title="Admin sign-in"><LoginForm /></Page>;
}
