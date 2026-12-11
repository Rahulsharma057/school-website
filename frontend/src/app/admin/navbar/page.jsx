
"use client";

import { useState } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Divider,
  CircularProgress,
  Tabs,
  Tab,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";

import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import SettingsIcon from "@mui/icons-material/Settings";
import ImageIcon from "@mui/icons-material/Image";
import StarIcon from "@mui/icons-material/Star";
import DesignServicesIcon from "@mui/icons-material/DesignServices";
import TocIcon from "@mui/icons-material/Toc";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import ViewModuleIcon from "@mui/icons-material/ViewModule";
import PhoneIphoneIcon from "@mui/icons-material/PhoneIphone";
import TouchAppIcon from "@mui/icons-material/TouchApp";
import ListAltIcon from "@mui/icons-material/ListAlt";

import useNavbar from "@/hooks/navbar/useNavbar";
import useCreateNavbar from "@/hooks/navbar/useCreateNavbar";

import NavbarForm from "@/components/admin/navbar/NavbarForm";
import NavbarDesignForm from "@/components/admin/navbar/NavbarDesignForm";
import MenuStyleForm from "@/components/admin/navbar/MenuStyleForm";
import ButtonStyleForm from "@/components/admin/navbar/ButtonStyleForm";
import SubmenuStyleForm from "@/components/admin/navbar/SubmenuStyleForm";
import MegaMenuStyleForm from "@/components/admin/navbar/MegaMenuStyleForm";
import MobileMenuStyleForm from "@/components/admin/navbar/MobileMenuStyleForm";
import LogoUploader from "@/components/admin/navbar/LogoUploader";
import FaviconUploader from "@/components/admin/navbar/FaviconUploader";
import TopBarForm from "@/components/admin/navbar/TopBarForm";
import MenuBuilder from "@/components/admin/navbar/MenuBuilder";
import DesktopPreview from "@/components/admin/navbar/DesktopPreview";
import MobilePreview from "@/components/admin/navbar/MobilePreview";

// ================= DEFAULT DESIGN =================

const DEFAULT_DESIGN = {
  navbarBackground: "#ffffff",
  navbarTextColor: "#1a1a1a",
  navbarHeight: 80,
  navbarFontSize: 20,
  navbarFontWeight: 700,
  navbarHoverColor: "#1976d2",
  navbarShadow: true,
  borderBottomColor: "#e5e5e5",

  menuFontSize: 15,
  menuFontWeight: 600,
  menuTextTransform: "none",
  activeMenuColor: "#1976d2",
  showShadow: true,

  submenuBackground: "#ffffff",
  submenuTextColor: "#222222",
  submenuHoverBackground: "#f5f7fa",
  submenuHoverTextColor: "#1976d2",
  submenuBorderRadius: 10,

  megaMenuBackground: "#ffffff",
  megaMenuHeadingColor: "#1976d2",
  megaMenuTextColor: "#333333",

  mobileMenuBackground: "#ffffff",
  mobileMenuBgColor: "#ffffff",
  mobileMenuTextColor: "#222222",
  mobileMenuActiveColor: "#1976d2",

  topBarBackground: "#0d47a1",
  topBarTextColor: "#ffffff",
  topBarFontSize: 13,

  loginButtonBackground: "#ffffff",
  loginButtonTextColor: "#1976d2",
  loginButtonBorderColor: "#1976d2",
  loginButtonHoverColor: "#1976d2",
  loginButtonFontSize: 14,
  loginButtonBorderRadius: 8,

  admissionButtonBackground: "#1976d2",
  admissionButtonTextColor: "#ffffff",
  admissionButtonHoverColor: "#125aa0",
  admissionButtonFontSize: 14,
  admissionButtonBorderRadius: 8,

  logoWidth: 48,
  logoHeight: 48,
};

export default function NavbarPage() {
  const { data: navbarResponse, isLoading } = useNavbar();
  const { mutate, isPending: isResetting } = useCreateNavbar();

  const [preview, setPreview] = useState(0);
  const [resetOpen, setResetOpen] = useState(false);
  const [expanded, setExpanded] = useState("general");

  const navbar = navbarResponse?.data || navbarResponse;

  const handleAccordion = (panel) => (e, isOpen) => {
    setExpanded(isOpen ? panel : false);
  };

  const handleResetConfirm = () => {
    const formData = new FormData();

    Object.entries(DEFAULT_DESIGN).forEach(([key, value]) => {
      formData.append(key, value);
    });

    mutate(formData, {
      onSuccess: () => setResetOpen(false),
    });
  };

  const sections = [
    {
      key: "general",
      icon: <SettingsIcon />,
      title: "General Settings",
      description: "School name and basic configuration",
      component: <NavbarForm navbar={navbar} />,
    },
    {
      key: "logo",
      icon: <ImageIcon />,
      title: "Logo",
      description: "Manage school logo and dimensions",
      component: <LogoUploader navbar={navbar} />,
    },
    {
      key: "favicon",
      icon: <StarIcon />,
      title: "Favicon",
      description: "Manage website browser icon",
      component: <FaviconUploader navbar={navbar} />,
    },
    {
      key: "navbarDesign",
      icon: <DesignServicesIcon />,
      title: "Navbar Container Design",
      description: "Background, height, colors and shadow",
      component: <NavbarDesignForm navbar={navbar} />,
    },
    {
      key: "topBar",
      icon: <TocIcon />,
      title: "Top Bar Settings",
      description: "Top header information and styling",
      component: <TopBarForm navbar={navbar} />,
    },
    {
      key: "menuStyle",
      icon: <MenuOpenIcon />,
      title: "Menu Style",
      description: "Navigation font and active states",
      component: <MenuStyleForm navbar={navbar} />,
    },
    {
      key: "submenu",
      icon: <ListAltIcon />,
      title: "Submenu Style",
      description: "Dropdown menu appearance",
      component: <SubmenuStyleForm navbar={navbar} />,
    },
    {
      key: "megaMenu",
      icon: <ViewModuleIcon />,
      title: "Mega Menu Style",
      description: "Multi-column dropdown configuration",
      component: <MegaMenuStyleForm navbar={navbar} />,
    },
    {
      key: "mobileMenu",
      icon: <PhoneIphoneIcon />,
      title: "Mobile Menu Style",
      description: "Mobile navigation appearance",
      component: <MobileMenuStyleForm navbar={navbar} />,
    },
    {
      key: "buttons",
      icon: <TouchAppIcon />,
      title: "Button Style",
      description: "Login and admission button design",
      component: <ButtonStyleForm navbar={navbar} />,
    },
    {
      key: "menuBuilder",
      icon: <TocIcon />,
      title: "Menu Builder",
      description: "Create and organize navigation items",
      component: <MenuBuilder navbar={navbar} />,
    },
  ];

  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "65vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CircularProgress size={30} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        minWidth: 0,
        minHeight: "100vh",
        bgcolor: "#f6f7fb",
        p: { xs: 1.5, sm: 2, md: 2.5 },
      }}
    >
      {/* ================= HEADER ================= */}

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          flexDirection: { xs: "column", sm: "row" },
          gap: 1.5,
          mb: 2.5,
        }}
      >
        <Box>
          <Typography
            sx={{
              fontSize: { xs: 20, md: 23 },
              fontWeight: 800,
              color: "#202b3c",
              letterSpacing: "-0.5px",
              lineHeight: 1.4,
            }}
          >
            Navbar Management
          </Typography>

          <Typography
            sx={{
              fontSize: 12,
              color: "#7b8798",
              mt: 0.35,
            }}
          >
            Manage school header, navigation, branding and appearance.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          color="error"
          startIcon={<RestartAltIcon sx={{ fontSize: 17 }} />}
          onClick={() => setResetOpen(true)}
          disabled={isResetting}
          sx={{
            minHeight: 36,
            px: 1.7,
            borderRadius: "8px",
            textTransform: "none",
            fontSize: 11.5,
            fontWeight: 700,
            borderColor: "#f0caca",
            bgcolor: "#fff",
            whiteSpace: "nowrap",
            "&:hover": {
              bgcolor: "#fff1f1",
              borderColor: "#e5a7a7",
            },
          }}
        >
          Reset to Best Design
        </Button>
      </Box>

      {/* ================= MAIN CONTENT ================= */}

      <Grid
        container
        spacing={2}
        alignItems="flex-start"
      >
        {/* ================= SETTINGS ================= */}

        <Grid item xs={12} lg={8}>
          <Card
            elevation={0}
            sx={{
              border: "1px solid #e7eaf0",
              borderRadius: "12px",
              overflow: "hidden",
              bgcolor: "#fff",
              boxShadow: "0 2px 8px rgba(20,35,60,0.035)",
            }}
          >
            <Box
              sx={{
                px: 2,
                py: 1.4,
                borderBottom: "1px solid #edf0f4",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Box>
                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: 750,
                    color: "#263449",
                  }}
                >
                  Configuration Settings
                </Typography>

                <Typography
                  sx={{
                    fontSize: 10.5,
                    color: "#94a3b8",
                    mt: 0.3,
                  }}
                >
                  Customize each section of your website navbar.
                </Typography>
              </Box>

              <Box
                sx={{
                  px: 1,
                  py: 0.45,
                  bgcolor: "#f1ecfb",
                  color: "#7041b8",
                  borderRadius: "6px",
                  fontSize: 10,
                  fontWeight: 750,
                }}
              >
                {sections.length} Sections
              </Box>
            </Box>

            {sections.map((s, idx) => {
              const isExpanded = expanded === s.key;

              return (
                <Accordion
                  key={s.key}
                  expanded={isExpanded}
                  onChange={handleAccordion(s.key)}
                  disableGutters
                  elevation={0}
                  square
                  sx={{
                    bgcolor: "#fff",
                    "&:before": { display: "none" },
                    borderBottom:
                      idx !== sections.length - 1
                        ? "1px solid #edf0f4"
                        : "none",
                    "&.Mui-expanded": {
                      mx: 0,
                    },
                  }}
                >
                  <AccordionSummary
                    expandIcon={
                      <ExpandMoreIcon
                        sx={{
                          fontSize: 20,
                          color: isExpanded ? "#7041b8" : "#8792a2",
                        }}
                      />
                    }
                    sx={{
                      minHeight: 58,
                      px: 2,
                      py: 0.4,
                      bgcolor: isExpanded ? "#faf8ff" : "#fff",
                      borderLeft: isExpanded
                        ? "3px solid #7041b8"
                        : "3px solid transparent",
                      "&.Mui-expanded": {
                        minHeight: 58,
                      },
                      "& .MuiAccordionSummary-content": {
                        my: 0.8,
                        alignItems: "center",
                      },
                      "& .MuiAccordionSummary-content.Mui-expanded": {
                        my: 0.8,
                      },
                      "&:hover": {
                        bgcolor: "#faf8ff",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.3,
                        minWidth: 0,
                      }}
                    >
                      <Box
                        sx={{
                          width: 34,
                          height: 34,
                          flexShrink: 0,
                          borderRadius: "8px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: isExpanded ? "#eee5ff" : "#f1f4fa",
                          color: isExpanded ? "#7041b8" : "#64748b",
                          transition: "all .2s ease",
                          "& svg": {
                            fontSize: 18,
                          },
                        }}
                      >
                        {s.icon}
                      </Box>

                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontSize: 12.5,
                            fontWeight: 750,
                            color: isExpanded ? "#6037a1" : "#334155",
                            lineHeight: 1.4,
                          }}
                        >
                          {s.title}
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: 10,
                            color: "#94a3b8",
                            mt: 0.2,
                            lineHeight: 1.3,
                          }}
                        >
                          {s.description}
                        </Typography>
                      </Box>
                    </Box>
                  </AccordionSummary>

                  <AccordionDetails
                    sx={{
                      px: { xs: 1.5, sm: 2.5 },
                      py: 2,
                      bgcolor: "#fff",
                      borderTop: "1px solid #f0edf5",
                    }}
                  >
                    {s.component}
                  </AccordionDetails>
                </Accordion>
              );
            })}
          </Card>
        </Grid>

        {/* ================= LIVE PREVIEW ================= */}

        <Grid item xs={12} lg={4}>
          <Card
            elevation={0}
            sx={{
              position: { lg: "sticky" },
              top: { lg: 82 },
              border: "1px solid #e5e8ef",
              borderRadius: "12px",
              overflow: "hidden",
              bgcolor: "#fff",
              boxShadow: "0 3px 12px rgba(20,35,60,0.045)",
            }}
          >
            {/* PREVIEW HEADER */}

            <Box
              sx={{
                px: 2,
                py: 1.5,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #edf0f4",
              }}
            >
              <Box>
                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: 800,
                    color: "#263449",
                  }}
                >
                  Live Preview
                </Typography>

                <Typography
                  sx={{
                    fontSize: 10,
                    color: "#94a3b8",
                    mt: 0.25,
                  }}
                >
                  Preview your navbar appearance
                </Typography>
              </Box>

              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: "8px",
                  bgcolor: "#f1ecfb",
                  color: "#7041b8",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <DesignServicesIcon sx={{ fontSize: 17 }} />
              </Box>
            </Box>

            <CardContent
              sx={{
                p: 2,
                "&:last-child": {
                  pb: 2,
                },
              }}
            >
              {/* DEVICE TABS */}

              <Box
                sx={{
                  p: 0.5,
                  bgcolor: "#f2f4f8",
                  borderRadius: "8px",
                  mb: 2,
                }}
              >
                <Tabs
                  value={preview}
                  onChange={(e, v) => setPreview(v)}
                  variant="fullWidth"
                  TabIndicatorProps={{
                    sx: {
                      display: "none",
                    },
                  }}
                  sx={{
                    minHeight: 34,
                    "& .MuiTab-root": {
                      minHeight: 34,
                      py: 0.5,
                      px: 1,
                      borderRadius: "6px",
                      textTransform: "none",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#64748b",
                    },
                    "& .MuiTab-root.Mui-selected": {
                      color: "#7041b8",
                      bgcolor: "#fff",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.09)",
                    },
                  }}
                >
                  <Tab label="Desktop Preview" />
                  <Tab label="Mobile Preview" />
                </Tabs>
              </Box>

              {/* PREVIEW AREA */}

              <Box
                sx={{
                  width: "100%",
                  minWidth: 0,
                  border: "1px solid #e9eaf0",
                  borderRadius: "9px",
                  bgcolor: "#f8f9fc",
                  p: 1,
                  overflow: "hidden",
                }}
              >
                {preview === 0 ? (
                  <DesktopPreview navbar={navbar} />
                ) : (
                  <MobilePreview navbar={navbar} />
                )}
              </Box>

              <Typography
                sx={{
                  mt: 1.5,
                  fontSize: 10,
                  color: "#94a3b8",
                  textAlign: "center",
                }}
              >
                Changes can be viewed in the preview.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ================= RESET CONFIRMATION ================= */}

      <Dialog
        open={resetOpen}
        onClose={() => !isResetting && setResetOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "13px",
            boxShadow: "0 15px 45px rgba(20,30,50,0.16)",
          },
        }}
      >
        <DialogTitle
          sx={{
            fontSize: 16,
            fontWeight: 800,
            color: "#263449",
            pb: 1,
          }}
        >
          Reset Navbar Design?
        </DialogTitle>

        <DialogContent>
          <DialogContentText
            sx={{
              fontSize: 12.5,
              lineHeight: 1.8,
              color: "#64748b",
            }}
          >
            Ye sabhi colors, fonts, spacing aur shadow settings ko
            ek clean professional default design pe reset kar dega.
            Aapka School Name, Logo, Favicon aur Menu Items safe
            rahenge. Sirf styling reset hogi.
          </DialogContentText>
        </DialogContent>

        <DialogActions
          sx={{
            px: 2.5,
            pb: 2,
            gap: 1,
          }}
        >
          <Button
            onClick={() => setResetOpen(false)}
            disabled={isResetting}
            sx={{
              textTransform: "none",
              fontSize: 12,
              fontWeight: 700,
              color: "#64748b",
              borderRadius: "7px",
            }}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleResetConfirm}
            disabled={isResetting}
            startIcon={
              isResetting ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <RestartAltIcon sx={{ fontSize: 17 }} />
              )
            }
            sx={{
              textTransform: "none",
              fontSize: 12,
              fontWeight: 700,
              borderRadius: "7px",
              px: 2,
              boxShadow: "none",
              "&:hover": {
                boxShadow: "none",
              },
            }}
          >
            {isResetting ? "Resetting..." : "Yes, Reset"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
