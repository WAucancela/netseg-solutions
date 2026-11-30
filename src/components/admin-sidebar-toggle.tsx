"use client";

import { MenuIcon, CloseIcon } from "./icons";

export function AdminSidebarToggle() {
  function toggle() {
    document.querySelector(".admin-shell")?.classList.toggle("sidebar-open");
  }

  return (
    <button
      type="button"
      className="admin-sidebar-toggle"
      aria-label="Abrir o cerrar el menú"
      aria-controls="admin-sidebar"
      onClick={toggle}
    >
      <span className="admin-sidebar-toggle-icon-open">
        <MenuIcon />
      </span>
      <span className="admin-sidebar-toggle-icon-close">
        <CloseIcon />
      </span>
    </button>
  );
}
