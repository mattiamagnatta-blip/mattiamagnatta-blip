import Link from "next/link";
import { Page } from "@/components/bits";

export default function NotFound() {
  return (
    <Page title="This page isn’t available" intro={<p>If you followed a link to a listing, its deadline may have passed. We hide listings once they close.</p>}>
      <Link href="/" className="btn">See open opportunities</Link>
    </Page>
  );
}
