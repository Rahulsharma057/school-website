
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Typography,
  Divider,
  Tooltip,
  IconButton,
} from "@mui/material";

import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import HomeIcon from "@mui/icons-material/Home";
import CollectionsIcon from "@mui/icons-material/Collections";
import NewspaperIcon from "@mui/icons-material/Newspaper";
import EventIcon from "@mui/icons-material/Event";
import PeopleIcon from "@mui/icons-material/People";
import SettingsIcon from "@mui/icons-material/Settings";
import SchoolIcon from "@mui/icons-material/School";
import ClassIcon from "@mui/icons-material/Class";
import PersonIcon from "@mui/icons-material/Person";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import QuizIcon from "@mui/icons-material/Quiz";
import GradeIcon from "@mui/icons-material/Grade";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import PaidOutlinedIcon from "@mui/icons-material/PaidOutlined";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import AssignmentIcon from "@mui/icons-material/Assignment";
import PaymentsIcon from "@mui/icons-material/Payments";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ChatOutlinedIcon from "@mui/icons-material/ChatOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import ViewListIcon from "@mui/icons-material/ViewList";

import { useAuth } from "@/context/AuthContext";

// =====================================================
// CONSTANTS
// =====================================================

const DRAWER_WIDTH = 192;
const DRAWER_WIDTH_COLLAPSED = 68;

const MOBILE_HEADER_HEIGHT = 44;
const TABLET_HEADER_HEIGHT = 46;
const DESKTOP_HEADER_HEIGHT = 48;

const STAFF_ALL = [
  "SUPER_ADMIN",
  "ADMIN",
  "PRINCIPAL",
];

const STAFF_WITH_ACCOUNTANT = [
  "SUPER_ADMIN",
  "ADMIN",
  "PRINCIPAL",
  "ACCOUNTANT",
];

// =====================================================
// MENU ITEM HELPER
// =====================================================

const menuItem = (title, path, icon, roles = STAFF_ALL) => ({
  title,
  path,
  icon,
  roles,
});

// =====================================================
// SIDEBAR GROUPS
// =====================================================

const menuGroups = [
  {
    title: "ACADEMIC SETUP",
    items: [
      menuItem("Users", "/admin/users", <PeopleIcon />, ["SUPER_ADMIN"]),
      menuItem("School", "/admin/school", <SchoolIcon />),
      menuItem("Academic Sessions", "/admin/academic-sessions", <CalendarTodayIcon />),
      menuItem("Classes", "/admin/classes", <ClassIcon />),
      menuItem("Sections", "/admin/sections", <ViewListIcon />),
      menuItem("Student Enrollments", "/admin/student-enrollments", <AccountTreeIcon />),
    ],
  },

  {
    title: "PEOPLE MANAGEMENT",
    items: [
      menuItem("Students", "/admin/students", <PersonIcon />),
      menuItem("Teachers", "/admin/teachers", <PeopleIcon />),
      menuItem("Subjects", "/admin/subjects", <ClassIcon />),
    ],
  },

  {
    title: "EXAMINATION",
    items: [
      menuItem("Exams", "/admin/exams", <QuizIcon />),
      menuItem("Results", "/admin/results", <GradeIcon />),
      menuItem("Final Results", "/admin/final-results", <PeopleIcon />),
      menuItem("Final Results Download", "/admin/final-results/download", <GradeIcon />),
    ],
  },

  {
    title: "ATTENDANCE & LEAVE",
    items: [
      menuItem("Attendance", "/admin/attendance", <FactCheckIcon />),
      menuItem("Teacher Attendance", "/admin/teacher-attendance", <FactCheckIcon />, STAFF_WITH_ACCOUNTANT),
      menuItem("Holidays", "/admin/holidays", <EventAvailableIcon />, STAFF_WITH_ACCOUNTANT),
      menuItem("Leave Requests", "/admin/leave-requests", <EventBusyIcon />),
    ],
  },

  {
    title: "TIMETABLE",
    items: [
      menuItem("Period Slots", "/admin/period-slots", <ScheduleOutlinedIcon />),
      menuItem("Timetable", "/admin/timetable", <CalendarMonthOutlinedIcon />),
      menuItem("Assign Teachers to Classes", "/admin/teacher-assignments", <AssignmentIndIcon />),
    ],
  },

  {
    title: "FEE MANAGEMENT",
    items: [
      menuItem("Fee Dashboard", "/admin/fees/dashboard", <AccountBalanceWalletIcon />, STAFF_WITH_ACCOUNTANT),
      menuItem("Fees", "/admin/fees", <ReceiptLongIcon />, STAFF_WITH_ACCOUNTANT),
      menuItem("Fee Structures", "/admin/fees/structures", <AssignmentIcon />, STAFF_WITH_ACCOUNTANT),
      menuItem("Assign Fees", "/admin/fees/assign", <PaymentsIcon />, STAFF_WITH_ACCOUNTANT),
      menuItem("Collect Fee", "/admin/fees/collect", <MonetizationOnIcon />, STAFF_WITH_ACCOUNTANT),
      menuItem("Fee Payments", "/admin/fees/payments", <PaymentsIcon />, STAFF_WITH_ACCOUNTANT),
      menuItem("Due Fees", "/admin/fees/due-list", <WarningAmberIcon />, STAFF_WITH_ACCOUNTANT),
    ],
  },

  {
    title: "STAFF MANAGEMENT",
    items: [
      menuItem("Salary", "/admin/salary", <PaidOutlinedIcon />, STAFF_WITH_ACCOUNTANT),
    ],
  },

  {
    title: "COMMUNICATION",
    items: [
      menuItem("Tasks", "/admin/tasks", <AssignmentOutlinedIcon />),
      menuItem("Chat", "/admin/chat", <ChatOutlinedIcon />),
    ],
  },

  {
    title: "WEBSITE MANAGEMENT",
    items: [
      menuItem("Home-slider", "/admin/home-slider", <HomeIcon />),
      menuItem("Custom-pages", "/admin/custom-pages", <CollectionsIcon />),
      menuItem("Navbar", "/admin/navbar", <DashboardIcon />),
      menuItem("Forms", "/admin/forms", <AssignmentIcon />),
      menuItem("Syllabus", "/admin/syllabus", <SchoolIcon />),
      menuItem("Quotes", "/admin/quotes", <GradeIcon />),
      menuItem("News", "/admin/news", <NewspaperIcon />),
      menuItem("Contact-pages", "/admin/contact-pages", <PeopleIcon />),
      menuItem("Announcements", "/admin/announcements", <EventIcon />),
      menuItem("All Form Entries", "/admin/entries", <FactCheckIcon />),
      menuItem("Footer", "/admin/footer", <SettingsIcon />),
      menuItem("Gallery", "/admin/gallery", <CollectionsIcon />),
    ],
  },
];

// =====================================================
// ROLE FILTER
// =====================================================

const getVisibleGroups = (groups, role) => {
  if (!role) return [];

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.roles || item.roles.includes(role)
      ),
    }))
    .filter((group) => group.items.length > 0);
};

// =====================================================
// SCROLLBAR STYLE
// =====================================================

const scrollAreaSx = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  overflowX: "hidden",
  overscrollBehavior: "contain",
  WebkitOverflowScrolling: "touch",

  scrollbarWidth: "thin",
  scrollbarColor: "#cbd5e1 transparent",

  "&::-webkit-scrollbar": {
    width: "4px",
  },

  "&::-webkit-scrollbar-thumb": {
    backgroundColor: "#cbd5e1",
    borderRadius: "10px",
  },

  "&::-webkit-scrollbar-thumb:hover": {
    backgroundColor: "#94a3b8",
  },

  "&::-webkit-scrollbar-track": {
    backgroundColor: "transparent",
  },
};

// =====================================================
// MENU ITEM
// =====================================================

function MenuItem({
  item,
  pathname,
  collapsed,
  isMobile,
  handleDrawerToggle,
}) {
  const isActive =
    pathname === item.path ||
    (item.path === "/admin/fees"
      ? pathname.startsWith("/admin/fees")
      : pathname.startsWith(`${item.path}/`));

  const button = (
    <ListItemButton
      component={Link}
      href={item.path}
      onClick={isMobile ? handleDrawerToggle : undefined}
      selected={isActive}
      sx={{
        minHeight: 32,
        borderRadius: "7px",
        px: collapsed ? 0 : 1.2,
        py: 0.25,

        justifyContent: collapsed ? "center" : "flex-start",

        color: isActive ? "#2563eb" : "#64748b",

        backgroundColor: isActive ? "#eff6ff" : "transparent",

        transition: "all 0.15s ease",

        "&:hover": {
          backgroundColor: isActive ? "#eff6ff" : "#f8fafc",
          color: isActive ? "#2563eb" : "#334155",
        },

        "&.Mui-selected": {
          backgroundColor: "#eff6ff",
          color: "#2563eb",
        },

        "&.Mui-selected:hover": {
          backgroundColor: "#eff6ff",
        },

        "&.Mui-selected::before": {
          content: '""',
          position: "absolute",
          left: 0,
          top: "7px",
          bottom: "7px",
          width: "3px",
          borderRadius: "0 4px 4px 0",
          backgroundColor: "#2563eb",
        },
      }}
    >
      <ListItemIcon
        sx={{
          minWidth: collapsed ? "auto" : 29,
          color: "inherit",
          justifyContent: "center",

          "& .MuiSvgIcon-root": {
            fontSize: 17,
          },
        }}
      >
        {item.icon}
      </ListItemIcon>

      {!collapsed && (
        <ListItemText
          primary={item.title}
          primaryTypographyProps={{
            fontSize: "0.78rem",
            fontWeight: isActive ? 650 : 500,
            noWrap: true,
            lineHeight: 1.3,
            letterSpacing: "-0.1px",
          }}
          sx={{
            my: 0,
            minWidth: 0,
          }}
        />
      )}
    </ListItemButton>
  );

  return (
    <ListItem
      disablePadding
      sx={{
        mb: 0.25,
      }}
    >
      {collapsed ? (
        <Tooltip title={item.title} placement="right" arrow>
          {button}
        </Tooltip>
      ) : (
        button
      )}
    </ListItem>
  );
}

// =====================================================
// GROUPED MENU
// =====================================================

function GroupedMenu({
  groups,
  pathname,
  collapsed,
  isMobile,
  handleDrawerToggle,
}) {
  return (
    <Box>
      {groups.map((group, index) => (
        <Box
          key={group.title}
          sx={{
            px: collapsed ? 0.75 : 1,
            pt: index === 0 ? 0.6 : 0.9,
            pb: 0.6,
          }}
        >
          {/* GROUP HEADING */}

          {!collapsed && (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                px: 1,
                mb: 0.55,
                mt: 0.2,
                minHeight: 17,
              }}
            >
              <Typography
                sx={{
                  fontSize: 9,
                  fontWeight: 750,
                  color: "#94a3b8",
                  letterSpacing: "0.65px",
                  lineHeight: 1.3,
                  whiteSpace: "nowrap",
                }}
              >
                {group.title}
              </Typography>

              <Box
                sx={{
                  flex: 1,
                  height: "1px",
                  ml: 0.8,
                  bgcolor: "#f1f5f9",
                }}
              />
            </Box>
          )}

          {/* GROUP ITEMS */}

          <List disablePadding>
            {group.items.map((item) => (
              <MenuItem
                key={item.path}
                item={item}
                pathname={pathname}
                collapsed={collapsed}
                isMobile={isMobile}
                handleDrawerToggle={handleDrawerToggle}
              />
            ))}
          </List>
        </Box>
      ))}
    </Box>
  );
}

// =====================================================
// SIDEBAR
// =====================================================

export default function Sidebar({
  mobileOpen,
  handleDrawerToggle,
  collapsed,
  onToggleCollapse,
}) {
  const pathname = usePathname();
  const { user } = useAuth();

  const visibleGroups = getVisibleGroups(
    menuGroups,
    user?.role
  );

  const desktopDrawerWidth = collapsed
    ? DRAWER_WIDTH_COLLAPSED
    : DRAWER_WIDTH;

  // =====================================================
  // DRAWER CONTENT
  // =====================================================

  const drawerContent = (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        bgcolor: "#ffffff",
      }}
    >
      <Box sx={scrollAreaSx}>
        <GroupedMenu
          groups={visibleGroups}
          pathname={pathname}
          collapsed={false}
          isMobile={true}
          handleDrawerToggle={handleDrawerToggle}
        />

        <Box sx={{ height: 15 }} />
      </Box>
    </Box>
  );

  return (
    <>
      {/* =================================================
          MOBILE / TABLET DRAWER
      ================================================= */}

      <Drawer
        variant="temporary"
        anchor="left"
        open={Boolean(mobileOpen)}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          display: {
            xs: "block",
            md: "none",
          },

          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,

            top: {
              xs: MOBILE_HEADER_HEIGHT,
              sm: TABLET_HEADER_HEIGHT,
            },

            height: {
              xs: `calc(100dvh - ${MOBILE_HEADER_HEIGHT}px)`,
              sm: `calc(100dvh - ${TABLET_HEADER_HEIGHT}px)`,
            },

            boxSizing: "border-box",
            borderRight: "1px solid #e8edf3",
            overflow: "hidden",
            bgcolor: "#ffffff",
            boxShadow: "4px 0 18px rgba(15,23,42,0.05)",
          },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* =================================================
          DESKTOP DRAWER
      ================================================= */}

      <Drawer
        variant="permanent"
        sx={{
          display: {
            xs: "none",
            md: "block",
          },

          width: desktopDrawerWidth,
          flexShrink: 0,
          transition: "width 0.2s ease",

          "& .MuiDrawer-paper": {
            width: desktopDrawerWidth,

            top: DESKTOP_HEADER_HEIGHT,

            height: `calc(100dvh - ${DESKTOP_HEADER_HEIGHT}px)`,

            boxSizing: "border-box",
            borderRight: "1px solid #e8edf3",
            overflow: "hidden",

            display: "flex",
            flexDirection: "column",

            bgcolor: "#ffffff",

            transition: "width 0.2s ease",
          },
        }}
      >
        <Box
          sx={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            bgcolor: "#ffffff",
          }}
        >
          {/* SCROLLABLE GROUPS */}

          <Box sx={scrollAreaSx}>
            <GroupedMenu
              groups={visibleGroups}
              pathname={pathname}
              collapsed={collapsed}
              isMobile={false}
              handleDrawerToggle={handleDrawerToggle}
            />

            <Box sx={{ height: 12 }} />
          </Box>

          {/* COLLAPSE / EXPAND */}

          <Box
            sx={{
              borderTop: "1px solid #edf0f4",
              display: "flex",
              justifyContent: collapsed ? "center" : "flex-end",
              alignItems: "center",
              px: 1,
              py: 0.65,
              bgcolor: "#ffffff",
            }}
          >
            <Tooltip
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              placement="right"
              arrow
            >
              <IconButton
                size="small"
                onClick={onToggleCollapse}
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: "7px",
                  color: "#64748b",

                  "&:hover": {
                    bgcolor: "#f1f5f9",
                    color: "#2563eb",
                  },
                }}
              >
                {collapsed ? (
                  <ChevronRightIcon sx={{ fontSize: 18 }} />
                ) : (
                  <ChevronLeftIcon sx={{ fontSize: 18 }} />
                )}
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Drawer>
    </>
  );
}
