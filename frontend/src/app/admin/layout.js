"use client";

import { useState, useEffect } from "react";

import Sidebar from "@/components/admin/Sidebar";
import Header from "@/components/admin/Header";
import { AdminLayoutContext } from "@/context/AdminLayoutContext";

import { Box } from "@mui/material";

const DRAWER_WIDTH = 192;
const DRAWER_WIDTH_COLLAPSED = 68;
const COLLAPSE_STORAGE_KEY = "admin-sidebar-collapsed";

export default function AdminLayout({
  children,
}) {
  const [mobileOpen, setMobileOpen] =
    useState(false);

  const [collapsed, setCollapsed] = useState(false);

  // Restore the admin's last choice — localStorage only, so it's purely
  // a per-browser convenience and never breaks if blocked/unavailable.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(COLLAPSE_STORAGE_KEY) === "1") {
        setCollapsed(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;

      try {
        window.localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }

      return next;
    });
  };

  const sidebarWidth = collapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH;

  return (
    <AdminLayoutContext.Provider value={{ sidebarWidth, collapsed, toggleCollapse }}>
      <Box
        sx={{
          width: "100%",

          minHeight: "100vh",

          bgcolor: "#f8fafc",

          overflowX: "hidden",
        }}
      >
        {/* =================================================
            HEADER
        ================================================= */}

        <Header
          handleDrawerToggle={
            handleDrawerToggle
          }
        />

        {/* =================================================
            SIDEBAR
        ================================================= */}

        <Sidebar
          mobileOpen={mobileOpen}
          handleDrawerToggle={
            handleDrawerToggle
          }
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
        />

        {/* =================================================
            MAIN CONTENT
        ================================================= */}

        <Box
          component="main"
          sx={{
            boxSizing: "border-box",

            width: "100%",

            minHeight: "100vh",

            pt: {
              xs: "67px",
              sm: "70px",
              md: "75px",
            },

            px: {
              xs: 1.5,
              sm: 1,
              md: 1,
            },

            overflowX: "hidden",

            transition: "margin-left 0.2s ease, width 0.2s ease",

            /* ================================
               DESKTOP
            ================================= */

            "@media (min-width: 900px)": {
              ml: `${sidebarWidth}px`,

              width: `calc(100% - ${sidebarWidth}px)`,
            },
          }}
        >
          {children}
        </Box>
      </Box>
    </AdminLayoutContext.Provider>
  );
}
