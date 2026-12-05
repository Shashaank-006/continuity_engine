import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { ROLES } from "../../context/RoleContext";

export default function MainLayout({ portal = ROLES.ADMIN }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar
        portal={portal}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="main-column">
        <Header
          portal={portal}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
