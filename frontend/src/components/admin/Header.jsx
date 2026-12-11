"use client";

import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Box,
  Avatar,
  Tooltip,
  alpha,
  Divider,
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";

import { useAuth } from "@/context/AuthContext";

export default function Header({
  handleDrawerToggle,
}) {
  const auth = useAuth();

  if (!auth) return null;

  const { user, logout } = auth;

  const userName = user?.name || "Admin User";
  const userInitial =
    userName.charAt(0).toUpperCase();

  return (
    <AppBar
      position="fixed"
      sx={{
        zIndex: (theme) =>
          theme.zIndex.drawer + 1,

        bgcolor: alpha("#ffffff", 0.95),
        backdropFilter: "blur(10px)",

        color: "#1e293b",

        boxShadow: "none",

        borderBottom:
          "1px solid #e2e8f0",

        height: {
          xs: 48,
          sm: 51,
          md: 56,
        },
      }}
    >
      <Toolbar
        sx={{
          minHeight: {
            xs: "48px !important",
            sm: "51px !important",
            md: "56px !important",
          },

          px: {
            xs: 1.5,
            sm: 2,
            md: 3,
          },

          display: "flex",
          justifyContent: "space-between",

          gap: 1,

          width: "100%",

          boxSizing: "border-box",
        }}
      >
        {/* =========================
            LEFT SIDE
        ========================= */}

        <Box
          sx={{
            display: "flex",
            alignItems: "center",

            minWidth: 0,

            flex: 1,
          }}
        >
          {/* MOBILE / TABLET MENU */}

          <IconButton
            color="inherit"
            aria-label="open navigation menu"
            onClick={handleDrawerToggle}
            sx={{
              display: {
                xs: "flex",
                md: "none",
              },

              mr: {
                xs: 0.5,
                sm: 1,
              },

              color: "#475569",

              width: 34,
              height: 34,

              "&:hover": {
                bgcolor: "#f1f5f9",
              },
            }}
          >
            <MenuIcon />
          </IconButton>

          {/* TITLE */}

          <Typography
            variant="h6"
            noWrap
            sx={{
              fontWeight: 700,

              fontSize: {
                xs: "1rem",
                sm: "1.1rem",
                md: "1.2rem",
              },

              letterSpacing: "-0.5px",

              overflow: "hidden",

              textOverflow: "ellipsis",
            }}
          >
            School{" "}
            <Box
              component="span"
              sx={{
                color: "#3b82f6",
              }}
            >
              Admin
            </Box>
          </Typography>
        </Box>

        {/* =========================
            RIGHT SIDE
        ========================= */}

        <Box
          sx={{
            display: "flex",
            alignItems: "center",

            gap: {
              xs: 0.5,
              sm: 1,
              md: 1.5,
            },

            flexShrink: 0,
          }}
        >
          {/* NOTIFICATION */}

          <Tooltip title="Notifications">
            <IconButton
              sx={{
                color: "#64748b",

                width: {
                  xs: 30,
                  sm: 32,
                },

                height: {
                  xs: 30,
                  sm: 32,
                },

                "&:hover": {
                  bgcolor: "#f1f5f9",
                },
              }}
            >
              <NotificationsNoneIcon
                fontSize="small"
              />
            </IconButton>
          </Tooltip>

          {/* DIVIDER */}

          <Divider
            orientation="vertical"
            flexItem
            sx={{
              my: 1.2,

              display: {
                xs: "none",
                sm: "block",
              },
            }}
          />

          {/* USER */}

          
<Box
  sx={{
    display: "flex",
    alignItems: "center",
    gap: 1,
    pl: 1,
    pr: 0.5,
    py: 0.4,
    borderRadius: "8px",
    transition: "all .2s ease",
    "&:hover": {
      bgcolor: "#f1f5f9",
    },
  }}
>
    
  {/* USER DETAILS */}

  <Box
    sx={{
      textAlign: "right",
      display: {
        xs: "none",
        md: "flex",
      },
      flexDirection: "column",
      justifyContent: "center",
      minWidth: 0,
    }}
  >

<Typography
  noWrap
  sx={{
    fontSize: 13,
    fontWeight: 700,
    color: "#1e293b",
    lineHeight: 1.4,
    maxWidth: 150,
  }}
>
  {userName}
</Typography>

<Typography
  noWrap
  sx={{
    fontSize: 9,
    fontWeight: 500,
    color: "#94a3b8",
    lineHeight: 1,
    textTransform: "capitalize",
    mt: "2px",
  }}
>
  {user?.role || "Admin"}
</Typography>

  </Box>

  {/* AVATAR */}

<Tooltip title={userName} arrow>
    <Avatar
      sx={{
        width: 35,
        height: 35,
        bgcolor: "#eff6ff",
        color: "#2563eb",
        fontSize: 13,
        fontWeight: 700,
        border: "1px solid #dbeafe",
        flexShrink: 0,
        transition: "all .2s ease",
        "&:hover": {
          bgcolor: "#dbeafe",
          transform: "scale(1.04)",
        },
      }}
    >
      {userInitial}
    </Avatar>
  </Tooltip>
</Box>


          {/* DIVIDER */}

          <Divider
            orientation="vertical"
            flexItem
            sx={{
              mx: {
                xs: 0.2,
                sm: 0.5,
              },

              my: 1.2,
            }}
          />

          {/* LOGOUT */}

          <Button
            variant="contained"
            size="small"
            onClick={logout}
            aria-label="Logout"
            startIcon={
              <LogoutIcon
                sx={{
                  fontSize:
                    "18px !important",
                }}
              />
            }
            sx={{
              bgcolor: "#fff",

              color: "#ef4444",

              fontWeight: 600,

              boxShadow: "none",

              border:
                "1px solid #fee2e2",

              textTransform: "none",

              minWidth: {
                xs: 30,
                sm: 34,
                md: 80,
              },

              width: {
                xs: 30,
                sm: 34,
                md: "auto",
              },

              height: {
                xs: 30,
                sm: 30,
                md: 32,
              },

              px: {
                xs: 0,
                sm: 0,
                md: 2,
              },

              borderRadius: "8px",

              "&:hover": {
                bgcolor: "#fef2f2",

                border:
                  "1px solid #fecaca",

                boxShadow: "none",
              },

              "& .MuiButton-startIcon": {
                mr: {
                  xs: 0,
                  md: 1,
                },

                ml: 0,
              },
            }}
          >
            <Box
              component="span"
              sx={{
                display: {
                  xs: "none",
                  md: "inline",
                },
              }}
            >
              Logout
            </Box>
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}