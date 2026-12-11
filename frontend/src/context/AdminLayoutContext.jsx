"use client";

import { createContext, useContext } from "react";

// Lets any admin page read the sidebar's current width (it changes when
// collapsed) so their own fixed-position elements — e.g. a sticky save
// bar — can offset correctly instead of hardcoding the drawer width.
export const AdminLayoutContext = createContext({
  sidebarWidth: 180,
  collapsed: false,
  toggleCollapse: () => {},
});

export const useAdminLayout = () => useContext(AdminLayoutContext);
