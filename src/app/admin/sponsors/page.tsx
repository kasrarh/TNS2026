"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminShell, { adminLogoutClass, adminNavLinkClass } from "@/components/admin/AdminShell";
import SponsorsPanel from "@/components/admin/SponsorsPanel";

export default function AdminSponsorsPage() {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  };

  return (
    <AdminShell
      subtitle="TNS2027 Sponsors and Sponsor Forms"
      actions={
        <>
          <Link href="/admin/dashboard" className={adminNavLinkClass()}>
            Abstracts
          </Link>
          <Link href="/admin/speakers" className={adminNavLinkClass()}>
            Speakers
          </Link>
          <Link href="/admin/tns2027-signups" className={adminNavLinkClass()}>
            TNS2027 Emails
          </Link>
          <button type="button" onClick={handleLogout} className={adminLogoutClass()}>
            Logout
          </button>
        </>
      }
    >
      <SponsorsPanel />
    </AdminShell>
  );
}
