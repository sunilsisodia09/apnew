"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";

export default function SiteNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const links = [{ href: "/", label: "होम" }, ...CATEGORIES.map((item) => ({ href: `/category/${item.slug}`, label: item.label }))];
  return (
    <nav className="main-nav" aria-label="मुख्य नेविगेशन">
      <div className="container nav-shell">
        <button className="nav-toggle" type="button" aria-expanded={open} aria-controls="primary-navigation" onClick={() => setOpen((value) => !value)}>
          <span aria-hidden="true">{open ? "✕" : "☰"}</span> {open ? "मेन्यू बंद करें" : "मेन्यू खोलें"}
        </button>
        <div id="primary-navigation" className={`nav-inner${open ? " is-open" : ""}`}>
          {links.map((item) => (
            <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} onClick={() => setOpen(false)}>{item.label}</Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
