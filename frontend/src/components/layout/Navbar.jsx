
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";

import {
  AppBar,
  Toolbar,
  Box,
  Button,
  IconButton,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Collapse,
  Divider,
  Skeleton,
  Container,
  Typography,
} from "@mui/material";

import {
  Menu as MenuIcon,
  Close as CloseIcon,
  ExpandMore,
  ExpandLess,
  Email,
  Phone,
  LocationOn,
} from "@mui/icons-material";

import usePublicNavbar from "@/hooks/navbar/usePublicNavbar";
import { useAuth } from "@/context/AuthContext";
import filterMenuByRole from "@/utils/filterMenuByRole";
import isActiveMenu from "@/utils/isActiveMenu";
import NavMenuItem from "./MegaMenuPanel";

export default function Navbar() {
  const { data, isLoading } = usePublicNavbar();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth() || {};

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileIndex, setOpenMobileIndex] = useState(null);

  const handleLogout = async () => {
    const success = await logout();

    if (success) {
      setMobileOpen(false);
      router.push("/login");
      router.refresh();
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);

    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  if (isLoading) {
    return (
      <Box
        sx={{
          height: 82,
          display: "flex",
          alignItems: "center",
          px: { xs: 2, md: 4 },
          gap: 1.5,
          borderBottom: "1px solid #edf0f4",
        }}
      >
        <Skeleton
          variant="rounded"
          width={44}
          height={44}
          sx={{ borderRadius: 2 }}
        />
        <Skeleton variant="text" width={150} height={34} />
      </Box>
    );
  }

  if (!data) return null;

  const {
    logo,
    schoolName,
    shortName,
    primaryColor,
    secondaryColor,

    sticky,
    transparent,

    showTopBar,
    topBarEmail,
    topBarPhone,
    topBarAddress,
    topBarBackground,
    topBarTextColor,
    topBarFontSize,

    navbarBackground,
    navbarTextColor,
    navbarHeight,
    navbarFontSize,
    navbarFontWeight,
    navbarHoverColor,
    navbarShadow,
    borderBottomColor,

    logoWidth,
    logoHeight,

    menuFontSize,
    menuFontWeight,
    menuTextTransform,
    activeMenuColor,

    submenuBackground,
    submenuTextColor,
    submenuHoverBackground,
    submenuHoverTextColor,
    submenuBorderRadius,

    megaMenuBackground,
    megaMenuHeadingColor,
    megaMenuTextColor,

    mobileMenuBackground,
    mobileMenuBgColor,
    mobileMenuTextColor,
    mobileMenuActiveColor,
    showShadow,

    showLoginButton,
    loginButtonText,
    loginButtonLink,
    loginButtonBackground,
    loginButtonTextColor,
    loginButtonBorderColor,
    loginButtonHoverColor,
    loginButtonFontSize,
    loginButtonBorderRadius,

    showAdmissionButton,
    admissionButtonText,
    admissionButtonLink,
    admissionButtonBackground,
    admissionButtonTextColor,
    admissionButtonHoverColor,
    admissionButtonFontSize,
    admissionButtonBorderRadius,

    menu,
  } = data;

  const visibleMenu = filterMenuByRole(
    [...(menu || [])].sort((a, b) => a.order - b.order),
    user?.role
  );

  const isTransparent = transparent && !scrolled;
  const appBarBg = isTransparent
    ? "transparent"
    : navbarBackground || "#ffffff";

  const textColor = isTransparent
    ? "#ffffff"
    : navbarTextColor || "#172033";

  const accentColor = activeMenuColor || primaryColor || "#2563eb";

  const shrunkHeight = Math.max((navbarHeight || 80) - 12, 58);
  const currentHeight = scrolled && sticky
    ? shrunkHeight
    : navbarHeight || 80;

  const buttonRadius = `${loginButtonBorderRadius ?? 8}px`;

  const loginButtonSx = {
    minHeight: 39,
    px: 2.2,
    fontSize: loginButtonFontSize || 14,
    fontWeight: 600,
    borderRadius: buttonRadius,
    textTransform: "none",
    color: loginButtonTextColor || textColor,
    borderColor: loginButtonBorderColor || textColor,
    bgcolor: loginButtonBackground || "transparent",
    transition: "all .2s ease",
    "&:hover": {
      bgcolor: loginButtonHoverColor || "rgba(0,0,0,.05)",
      borderColor: loginButtonBorderColor || textColor,
      transform: "translateY(-1px)",
    },
  };

  const admissionButtonSx = {
    minHeight: 39,
    px: 2.3,
    fontSize: admissionButtonFontSize || 14,
    fontWeight: 600,
    borderRadius: `${admissionButtonBorderRadius ?? 8}px`,
    textTransform: "none",
    color: admissionButtonTextColor || "#ffffff",
    bgcolor: admissionButtonBackground || primaryColor || "#2563eb",
    boxShadow: "none",
    transition: "all .2s ease",
    "&:hover": {
      bgcolor:
        admissionButtonHoverColor ||
        admissionButtonBackground ||
        primaryColor ||
        "#2563eb",
      boxShadow: "0 5px 14px rgba(0,0,0,.12)",
      transform: "translateY(-1px)",
    },
  };

  return (
    <>
      {/* TOP BAR */}
      {showTopBar && (topBarEmail || topBarPhone || topBarAddress) && (
        <Box
          sx={{
            bgcolor: topBarBackground || secondaryColor || "#f5f7fa",
            color: topBarTextColor || "#475569",
            py: 0.7,
            display: { xs: "none", md: "block" },
            borderBottom: "1px solid rgba(0,0,0,.04)",
          }}
        >
          <Container maxWidth="lg">
            <Box
              display="flex"
              justifyContent="flex-end"
              alignItems="center"
              gap={3}
            >
              {[
                {
                  value: topBarEmail,
                  icon: <Email />,
                },
                {
                  value: topBarPhone,
                  icon: <Phone />,
                },
                {
                  value: topBarAddress,
                  icon: <LocationOn />,
                },
              ]
                .filter((item) => item.value)
                .map((item, index) => (
                  <Box
                    key={index}
                    display="flex"
                    alignItems="center"
                    gap={0.7}
                    sx={{ minWidth: 0 }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        opacity: 0.8,
                        "& svg": {
                          fontSize: (topBarFontSize || 13) + 3,
                        },
                      }}
                    >
                      {item.icon}
                    </Box>

                    <Typography
                      sx={{
                        fontSize: topBarFontSize || 13,
                        fontWeight: 500,
                        letterSpacing: 0.1,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.value}
                    </Typography>
                  </Box>
                ))}
            </Box>
          </Container>
        </Box>
      )}

      {/* MAIN NAVBAR */}
      <AppBar
        position={sticky ? "sticky" : "static"}
        elevation={0}
        sx={{
          bgcolor: appBarBg,
          color: textColor,
          height: currentHeight,
          justifyContent: "center",
          top: 0,
          zIndex: 1100,
          transition:
            "background-color .25s ease, box-shadow .25s ease, height .25s ease",
          backdropFilter: isTransparent
            ? "none"
            : "saturate(180%) blur(12px)",
          borderBottom: `1px solid ${
            scrolled
              ? borderBottomColor || "rgba(148,163,184,.2)"
              : "transparent"
          }`,
          boxShadow:
            navbarShadow && !isTransparent && scrolled
              ? "0 5px 22px rgba(15,23,42,.07)"
              : "none",
        }}
      >
        <Container maxWidth="lg">
          <Toolbar
            disableGutters
            sx={{
              minHeight: "unset !important",
              height: "100%",
              justifyContent: "space-between",
              gap: { xs: 1, md: 2 },
            }}
          >
            {/* LOGO AND SCHOOL NAME */}
            <Link
              href="/"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 11,
                textDecoration: "none",
                flexShrink: 0,
                minWidth: 0,
              }}
            >
              {logo?.url && (
                <Box
                  sx={{
                    width: scrolled && sticky
                      ? Math.min(logoWidth || 44, 38)
                      : logoWidth || 44,
                    height: scrolled && sticky
                      ? Math.min(logoHeight || 44, 38)
                      : logoHeight || 44,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    transition: "all .25s ease",
                  }}
                >
                  <Image
                    src={logo.url}
                    alt={schoolName || "School Logo"}
                    width={logoWidth || 44}
                    height={logoHeight || 44}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
                    }}
                  />
                </Box>
              )}

              <Typography
                noWrap
                sx={{
                  color: textColor,
                  fontSize: {
                    xs: Math.min(navbarFontSize || 20, 18),
                    md: navbarFontSize || 20,
                  },
                  fontWeight: navbarFontWeight || 600,
                  lineHeight: 1.2,
                  letterSpacing: "-0.2px",
                  maxWidth: { xs: 150, sm: 210, md: 230 },
                  transition: "all .2s ease",
                }}
              >
                {shortName || schoolName}
              </Typography>
            </Link>

            {/* DESKTOP MENU */}
            <Box
              sx={{
                display: { xs: "none", md: "flex" },
                alignItems: "center",
                justifyContent: "center",
                flex: 1,
                minWidth: 0,
                gap: 0.3,
              }}
            >
              {visibleMenu.map((item, index) => (
                <NavMenuItem
                  key={item._id || index}
                  item={item}
                  textColor={textColor}
                  accentColor={accentColor}
                  hoverColor={navbarHoverColor}
                  pathname={pathname}
                  menuFontSize={menuFontSize}
                  menuFontWeight={menuFontWeight}
                  menuTextTransform={menuTextTransform}
                  submenuBackground={submenuBackground}
                  submenuTextColor={submenuTextColor}
                  submenuHoverBackground={submenuHoverBackground}
                  submenuHoverTextColor={submenuHoverTextColor}
                  submenuBorderRadius={submenuBorderRadius}
                  megaMenuBackground={megaMenuBackground}
                  megaMenuHeadingColor={megaMenuHeadingColor}
                  megaMenuTextColor={megaMenuTextColor}
                />
              ))}
            </Box>

            {/* DESKTOP ACTION BUTTONS + MOBILE MENU BUTTON */}
            <Box
              display="flex"
              alignItems="center"
              gap={1}
              flexShrink={0}
            >
              <Box
                sx={{
                  display: { xs: "none", md: "flex" },
                  alignItems: "center",
                  gap: 1,
                }}
              >
                {showLoginButton &&
                  (user ? (
                    <Button
                      variant="outlined"
                      onClick={handleLogout}
                      sx={loginButtonSx}
                    >
                      Logout
                    </Button>
                  ) : (
                    <Button
                      component={Link}
                      href={loginButtonLink || "/login"}
                      variant="outlined"
                      sx={loginButtonSx}
                    >
                      {loginButtonText || "Login"}
                    </Button>
                  ))}

                {showAdmissionButton && (
                  <Button
                    component={Link}
                    href={admissionButtonLink || "/admission"}
                    variant="contained"
                    disableElevation
                    sx={admissionButtonSx}
                  >
                    {admissionButtonText || "Admission Open"}
                  </Button>
                )}
              </Box>

              <IconButton
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                sx={{
                  display: { xs: "flex", md: "none" },
                  width: 40,
                  height: 40,
                  color: textColor,
                  border: "1px solid",
                  borderColor: isTransparent
                    ? "rgba(255,255,255,.4)"
                    : "rgba(148,163,184,.3)",
                  borderRadius: 2,
                  "&:hover": {
                    bgcolor: isTransparent
                      ? "rgba(255,255,255,.12)"
                      : "rgba(148,163,184,.1)",
                  },
                }}
              >
                <MenuIcon fontSize="small" />
              </IconButton>
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      {/* MOBILE DRAWER */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        PaperProps={{
          sx: {
            width: { xs: "86%", sm: 340 },
            maxWidth: 360,
            bgcolor: mobileMenuBackground || "#ffffff",
            color: mobileMenuTextColor || "#172033",
            boxShadow: showShadow
              ? "-8px 0 30px rgba(15,23,42,.13)"
              : "none",
            borderTopLeftRadius: 18,
            borderBottomLeftRadius: 18,
            overflow: "hidden",
          },
        }}
      >
        <Box
          role="presentation"
          sx={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
          }}
        >
          {/* DRAWER HEADER */}
          <Box
            sx={{
              px: 2.3,
              py: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              minHeight: 76,
              bgcolor: mobileMenuBackground || "#ffffff",
            }}
          >
            <Box
              display="flex"
              alignItems="center"
              gap={1.2}
              minWidth={0}
            >
              {logo?.url && (
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Image
                    src={logo.url}
                    alt={schoolName || "School Logo"}
                    width={36}
                    height={36}
                    style={{
                      objectFit: "contain",
                      width: "100%",
                      height: "100%",
                    }}
                  />
                </Box>
              )}

              <Typography
                noWrap
                sx={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: mobileMenuTextColor || "#172033",
                  maxWidth: 200,
                }}
              >
                {shortName || schoolName}
              </Typography>
            </Box>

            <IconButton
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              size="small"
              sx={{
                width: 34,
                height: 34,
                borderRadius: 2,
                bgcolor: "rgba(148,163,184,.12)",
                color: mobileMenuTextColor || "#334155",
                "&:hover": {
                  bgcolor: "rgba(148,163,184,.2)",
                },
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          <Divider sx={{ borderColor: "rgba(148,163,184,.18)" }} />

          {/* MOBILE MENU LIST */}
          <List
            sx={{
              bgcolor: mobileMenuBgColor || "transparent",
              flex: 1,
              overflowY: "auto",
              py: 1.2,
              px: 1.2,
              "&::-webkit-scrollbar": {
                width: 4,
              },
              "&::-webkit-scrollbar-thumb": {
                bgcolor: "rgba(148,163,184,.35)",
                borderRadius: 5,
              },
            }}
          >
            {visibleMenu.map((item, index) => {
              const hasChildren = item.children?.length > 0;
              const active = isActiveMenu(pathname, item.url);
              const isOpen = openMobileIndex === index;

              return (
                <Box key={item._id || index} sx={{ mb: 0.35 }}>
                  <ListItemButton
                    onClick={() =>
                      hasChildren
                        ? setOpenMobileIndex(isOpen ? null : index)
                        : setMobileOpen(false)
                    }
                    component={hasChildren ? "div" : Link}
                    href={hasChildren ? undefined : item.url}
                    target={item.target}
                    selected={active}
                    sx={{
                      minHeight: 45,
                      px: 1.7,
                      py: 0.8,
                      borderRadius: 2,
                      color: active
                        ? mobileMenuActiveColor || accentColor
                        : mobileMenuTextColor || "#334155",
                      bgcolor: active
                        ? `${mobileMenuActiveColor || accentColor}12`
                        : "transparent",
                      transition: "all .2s ease",
                      "&:hover": {
                        bgcolor: `${accentColor}0D`,
                      },
                      "&.Mui-selected": {
                        bgcolor: `${mobileMenuActiveColor || accentColor}12`,
                      },
                    }}
                  >
                    <ListItemText
                      primary={item.title}
                      primaryTypographyProps={{
                        fontWeight: active ? 700 : menuFontWeight || 500,
                        fontSize: menuFontSize || 15,
                        textTransform: menuTextTransform || "none",
                      }}
                    />

                    {hasChildren &&
                      (isOpen ? (
                        <ExpandLess fontSize="small" />
                      ) : (
                        <ExpandMore fontSize="small" />
                      ))}
                  </ListItemButton>

                  {/* SUBMENU */}
                  {hasChildren && (
                    <Collapse
                      in={isOpen}
                      timeout="auto"
                      unmountOnExit
                    >
                      <List
                        component="div"
                        disablePadding
                        sx={{
                          mt: 0.5,
                          mb: 0.6,
                          ml: 1.2,
                          bgcolor: item.isMegaMenu
                            ? megaMenuBackground || "#f8fafc"
                            : submenuBackground || "#f8fafc",
                          borderRadius: 2,
                          border: "1px solid rgba(148,163,184,.12)",
                          overflow: "hidden",
                        }}
                      >
                        {item.isMegaMenu && (
                          <Typography
                            sx={{
                              px: 2,
                              pt: 1.4,
                              pb: 0.7,
                              fontSize: 10,
                              fontWeight: 800,
                              letterSpacing: 1,
                              textTransform: "uppercase",
                              color: megaMenuHeadingColor || accentColor,
                            }}
                          >
                            {item.title}
                          </Typography>
                        )}

                        {item.children.map((child) => {
                          const childActive = isActiveMenu(
                            pathname,
                            child.url
                          );

                          return (
                            <ListItemButton
                              key={child._id}
                              component={Link}
                              href={child.url}
                              target={child.target}
                              selected={childActive}
                              onClick={() => setMobileOpen(false)}
                              sx={{
                                minHeight: 40,
                                px: 2,
                                py: 0.6,
                                color: childActive
                                  ? submenuHoverTextColor || accentColor
                                  : item.isMegaMenu
                                  ? megaMenuTextColor || "#475569"
                                  : submenuTextColor || "#475569",
                                "&:hover": {
                                  bgcolor:
                                    submenuHoverBackground ||
                                    "rgba(0,0,0,.04)",
                                },
                                "&.Mui-selected": {
                                  bgcolor: `${accentColor}10`,
                                },
                              }}
                            >
                              <ListItemText
                                primary={child.title}
                                primaryTypographyProps={{
                                  fontWeight: childActive ? 700 : 450,
                                  fontSize: 13.5,
                                }}
                              />
                            </ListItemButton>
                          );
                        })}
                      </List>
                    </Collapse>
                  )}
                </Box>
              );
            })}
          </List>

          {/* DRAWER FOOTER BUTTONS */}
          {(showLoginButton || showAdmissionButton) && (
            <>
              <Divider sx={{ borderColor: "rgba(148,163,184,.18)" }} />

              <Box
                sx={{
                  p: 2.2,
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.1,
                  bgcolor: mobileMenuBackground || "#ffffff",
                }}
              >
                {showLoginButton &&
                  (user ? (
                    <Button
                      variant="outlined"
                      fullWidth
                      onClick={handleLogout}
                      sx={{
                        ...loginButtonSx,
                        minHeight: 43,
                        color: loginButtonTextColor || accentColor,
                        borderColor: loginButtonBorderColor || accentColor,
                      }}
                    >
                      Logout
                    </Button>
                  ) : (
                    <Button
                      component={Link}
                      href={loginButtonLink || "/login"}
                      variant="outlined"
                      fullWidth
                      onClick={() => setMobileOpen(false)}
                      sx={{
                        ...loginButtonSx,
                        minHeight: 43,
                        color: loginButtonTextColor || accentColor,
                        borderColor: loginButtonBorderColor || accentColor,
                      }}
                    >
                      {loginButtonText || "Login"}
                    </Button>
                  ))}

                {showAdmissionButton && (
                  <Button
                    component={Link}
                    href={admissionButtonLink || "/admission"}
                    variant="contained"
                    fullWidth
                    disableElevation
                    onClick={() => setMobileOpen(false)}
                    sx={{
                      ...admissionButtonSx,
                      minHeight: 43,
                    }}
                  >
                    {admissionButtonText || "Admission Open"}
                  </Button>
                )}
              </Box>
            </>
          )}
        </Box>
      </Drawer>
    </>
  );
}
