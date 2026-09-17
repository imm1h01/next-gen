"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  House,
  List,
  RocketLaunch,
  SignIn,
  UsersThree,
  X,
} from "@phosphor-icons/react";

const navItems = [
  { href: "/", label: "Acasă", icon: House },
  { href: "/echipa", label: "Echipa", icon: UsersThree },
  { href: "/oferte", label: "Oferte", icon: RocketLaunch },
];

function Brand() {
  return (
    <span className="brand">
      <Image
        src="/brand/logo.png"
        alt=""
        width={52}
        height={52}
        className="brand__logo"
      />
      <span className="brand__copy"><b>NEXT GEN</b><small>SCIENCE CLUB</small></span>
    </span>
  );
}

function isActive(pathname, href) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuClass = "site-header__mobile" + (open ? " site-header__mobile--open" : "");

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Navigație principală">
        <Link href="/" className="site-nav__brand" onClick={() => setOpen(false)} aria-label="NEXT GEN Science Club — Acasă">
          <Brand />
        </Link>

        <div className="site-nav__dock">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            const itemClass = "site-nav__item" + (active ? " site-nav__item--active" : "");
            return (
              <Link key={item.href} className={itemClass} href={item.href}>
                <Icon size={17} weight={active ? "fill" : "duotone"} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="site-nav__actions">
          <Link className="site-nav__auth" href="/autentificare">
            <SignIn size={17} weight="duotone" aria-hidden="true" />
            <span>Autentificare</span>
          </Link>
          <button
            type="button"
            className="site-nav__menu"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Închide meniul" : "Deschide meniul"}
            aria-expanded={open}
          >
            {open ? <X size={21} weight="bold" /> : <List size={21} weight="bold" />}
          </button>
        </div>
      </nav>

      <div className={menuClass}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          const itemClass = "site-header__mobile-item" + (active ? " site-header__mobile-item--active" : "");
          return (
            <Link key={item.href} className={itemClass} href={item.href} onClick={() => setOpen(false)}>
              <Icon size={18} weight={active ? "fill" : "duotone"} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <Link className="site-header__mobile-auth" href="/autentificare" onClick={() => setOpen(false)}>
          <SignIn size={18} weight="duotone" aria-hidden="true" />
          <span>Autentificare</span>
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <Brand />
          <p>Învățăm să gândim clar, să întrebăm curajos și să privim mai departe.</p>
        </div>
        <div className="site-footer__links">
          {navItems.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          <Link href="/autentificare">Autentificare</Link>
        </div>
        <small>© 2026 NEXT GEN Science Club</small>
      </div>
    </footer>
  );
}
