"use client";

import { useRouter } from "next/navigation";

import { Box, Grid, Paper, Stack, Typography } from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";
import LayersIcon from "@mui/icons-material/Layers";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  muted: "#6b7280",
  success: "#1d9e75",
  successSoft: "#e1f5ee",
  warning: "#854f0b",
  warningSoft: "#faeeda",
  info: "#185fa5",
  infoSoft: "#e6f1fb",
};

const CARD_SX = {
  border: "1px solid",
  borderColor: THEME.divider,
  borderRadius: "8px",
  overflow: "hidden",
  bgcolor: "#fff",
};

const STRIP_SX = {
  px: 2,
  py: 1.25,
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  bgcolor: "#fcfcfd",
};

const TILES = [
  {
    title: "Dashboard",
    desc: "Overall + class-wise + month-wise collection",
    icon: DashboardIcon,
    href: "/admin/fees/dashboard",
    color: THEME.primary,
    bg: THEME.primarySoft,
  },
  {
    title: "Fee Structures",
    desc: "Define fee templates per class + year",
    icon: LayersIcon,
    href: "/admin/fees/structures",
    color: THEME.info,
    bg: THEME.infoSoft,
  },
  {
    title: "Assign Fee",
    desc: "Apply a structure to a class or student",
    icon: PersonAddIcon,
    href: "/admin/fees/assign",
    color: THEME.success,
    bg: THEME.successSoft,
  },
  {
    title: "Collect Fee",
    desc: "Browse a class roster and collect payment",
    icon: MonetizationOnIcon,
    href: "/admin/fees/collect",
    color: "#0e7490",
    bg: "#e2f4f7",
  },
  {
    title: "Due List",
    desc: "See who owes what, across classes",
    icon: WarningAmberIcon,
    href: "/admin/fees/due-list",
    color: THEME.warning,
    bg: THEME.warningSoft,
  },
  {
    title: "All Payments",
    desc: "Full collection audit trail",
    icon: ReceiptLongIcon,
    href: "/admin/fees/payments",
    color: "#4b5563",
    bg: "#f1f2f4",
  },
];

export default function FeesDashboardPage() {
  const router = useRouter();

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER */}
        <Box sx={STRIP_SX}>
          <Typography sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
            Fee Management
          </Typography>

          <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
            Structures, assignment, collection aur dues — sab ek jagah.
          </Typography>
        </Box>

        {/* TILES */}
        <Box sx={{ px: 2, py: 2 }}>
          <Grid container spacing={1.25}>
            {TILES.map((t) => (
              <Grid key={t.href} size={{ xs: 12, sm: 6, lg: 4 }}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => router.push(t.href)}
                  sx={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 1.25,
                    textAlign: "left",
                    cursor: "pointer",
                    px: 1.5,
                    py: 1.25,
                    border: "1px solid",
                    borderColor: THEME.divider,
                    borderRadius: "8px",
                    bgcolor: "#fff",
                    transition: "border-color .15s, background-color .15s",
                    "&:hover": {
                      borderColor: THEME.primary,
                      bgcolor: THEME.primarySoft,
                      "& .tile-arrow": { color: THEME.primary, transform: "translateX(2px)" },
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      flexShrink: 0,
                      borderRadius: "6px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: t.bg,
                      color: t.color,
                    }}
                  >
                    <t.icon sx={{ fontSize: "19px" }} />
                  </Box>

                  <Stack spacing={0.15} sx={{ minWidth: 0, flex: 1 }}>
                    <Typography
                      noWrap
                      sx={{ fontSize: "13px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
                    >
                      {t.title}
                    </Typography>

                    <Typography sx={{ fontSize: "11.5px", color: THEME.muted, lineHeight: 1.4 }}>
                      {t.desc}
                    </Typography>
                  </Stack>

                  <ChevronRightIcon
                    className="tile-arrow"
                    sx={{
                      fontSize: "18px",
                      flexShrink: 0,
                      color: "#c4c6ca",
                      transition: "color .15s, transform .15s",
                    }}
                  />
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Paper>
    </Box>
  );
}