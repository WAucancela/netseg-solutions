"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandMarkIcon, MenuIcon, CloseIcon } from "./icons";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "#servicios", label: "Servicios" },
  { href: "#productos", label: "Productos" },
  { href: "#proceso", label: "Proceso" },
  { href: "#nosotros", label: "Nosotros" },
  { href: "#contacto", label: "Contacto" },
];

export function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="nav">
      <div className="wrap nav-row">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <BrandMarkIcon />
          </span>
          NetSeg Solutions
        </div>
        <div id="nav-links" className={`nav-links${open ? " open" : ""}`}>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </div>
        <div className="nav-actions">
          <ThemeToggle />
          <Link href="#contacto" className="btn btn-primary btn-sm nav-cta">
            Solicitar cotización
          </Link>
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="nav-links"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
    </nav>
  );
}
