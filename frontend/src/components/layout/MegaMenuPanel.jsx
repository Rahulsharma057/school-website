
"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import {
  Box,
  Button,
  Popper,
  Paper,
  Grow,
  ClickAwayListener,
  Grid,
  Stack,
  Typography,
  Divider,
} from "@mui/material";

import { KeyboardArrowDown, ArrowOutward } from "@mui/icons-material";

import buildMegaMenu from "@/utils/buildMegaMenu";
import isActiveMenu from "@/utils/isActiveMenu";

export default function NavMenuItem({
  item,
  textColor,
  accentColor,
  hoverColor,
  pathname,

  menuFontSize,
  menuFontWeight,
  menuTextTransform,

  submenuBackground,
  submenuTextColor,
  submenuHoverBackground,
  submenuHoverTextColor,
  submenuBorderRadius,

  megaMenuBackground,
  megaMenuHeadingColor,
  megaMenuTextColor,
}) {
  const [open, setOpen] = useState(false);

  const anchorRef = useRef(null);
  const closeTimer = useRef(null);

  const hasChildren = item.children?.length > 0;
  const isMega = item.isMegaMenu;

  const primaryColor = accentColor || "#1976d2";

  const parentActive =
    isActiveMenu(pathname, item.url) ||
    (item.children || []).some((child) =>
      isActiveMenu(pathname, child.url)
    );

  const handleEnter = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };

  const handleLeave = () => {
    closeTimer.current = setTimeout(() => {
      setOpen(false);
    }, 180);
  };

  const closeMenu = () => {
    clearTimeout(closeTimer.current);
    setOpen(false);
  };

  const baseButtonSx = {
    fontSize: menuFontSize || 14,
    fontWeight: menuFontWeight || 600,
    textTransform: menuTextTransform || "none",
    color: textColor || "#334155",
    px: 1.8,
    py: 1.1,
    minHeight: 42,
    borderRadius: "8px",
    transition: "all .2s ease",

    "&:hover": {
      color: hoverColor || primaryColor,
      backgroundColor: "rgba(25,118,210,0.055)",
    },
  };

  if (!hasChildren) {
    const active = isActiveMenu(pathname, item.url);

    return (
      <Button
        component={Link}
        href={item.url}
        target={item.target}
        sx={{
          ...baseButtonSx,
          color: active ? primaryColor : textColor,
          position: "relative",

          "&::after": {
            content: '""',
            position: "absolute",
            bottom: 3,
            left: "18%",
            width: active ? "64%" : 0,
            height: "2px",
            borderRadius: 2,
            bgcolor: primaryColor,
            transition: "width .2s ease",
          },

          "&:hover::after": {
            width: "64%",
          },
        }}
      >
        {item.title}
      </Button>
    );
  }

  const columns = isMega
    ? buildMegaMenu(item.children, 3)
    : [item.children];

  return (
    <Box
      ref={anchorRef}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      sx={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
      }}
    >
      <Button
        endIcon={
          <KeyboardArrowDown
            sx={{
              fontSize: 19,
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform .25s ease",
            }}
          />
        }
        sx={{
          ...baseButtonSx,
          color: parentActive || open ? primaryColor : textColor,
          backgroundColor:
            open ? "rgba(25,118,210,0.055)" : "transparent",
        }}
        component={item.url ? Link : "button"}
        href={item.url || undefined}
      >
        {item.title}
      </Button>

      <Popper
        open={open}
        anchorEl={anchorRef.current}
        placement="bottom-start"
        transition
        style={{
          zIndex: 1300,
          minWidth: isMega ? 520 : 240,
        }}
        modifiers={[
          {
            name: "offset",
            options: {
              offset: [0, 10],
            },
          },
        ]}
      >
        {({ TransitionProps }) => (
          <Grow {...TransitionProps} timeout={180}>
            <Paper
              elevation={0}
              onMouseEnter={handleEnter}
              onMouseLeave={handleLeave}
              sx={{
                minWidth: isMega ? 560 : 245,
                maxWidth: isMega ? 760 : 320,

                p: isMega ? 2.5 : 1.2,

                bgcolor: isMega
                  ? megaMenuBackground || "#ffffff"
                  : submenuBackground || "#ffffff",

                border: "1px solid #e8edf3",
                borderTop: `3px solid ${primaryColor}`,

                borderRadius: `${submenuBorderRadius ?? 10}px`,

                boxShadow:
                  "0 12px 35px rgba(15, 23, 42, 0.12), 0 3px 8px rgba(15,23,42,0.04)",

                overflow: "hidden",
                transformOrigin: "top left",
              }}
            >
              <ClickAwayListener onClickAway={closeMenu}>
                <Box>
                  {isMega && (
                    <Box sx={{ mb: 2 }}>
                      <Typography
                        sx={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: primaryColor,
                          letterSpacing: 1,
                          textTransform: "uppercase",
                          mb: 0.5,
                        }}
                      >
                        Explore
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 17,
                          fontWeight: 700,
                          color: megaMenuHeadingColor || "#1e293b",
                        }}
                      >
                        {item.title}
                      </Typography>

                      <Divider sx={{ mt: 1.5, borderColor: "#edf0f4" }} />
                    </Box>
                  )}

                  <Grid container spacing={isMega ? 2.5 : 0.5}>
                    {columns.map((column, colIndex) => (
                      <Grid
                        item
                        xs
                        key={colIndex}
                        sx={{
                          minWidth: isMega ? 155 : "100%",
                        }}
                      >
                        <Stack spacing={0.4}>
                          {column.map((child) => {
                            const childActive = isActiveMenu(
                              pathname,
                              child.url
                            );

                            return (
                              <Button
                                key={child._id || child.url}
                                component={Link}
                                href={child.url}
                                target={child.target}
                                onClick={closeMenu}
                                fullWidth
                                endIcon={
                                  <ArrowOutward
                                    sx={{
                                      fontSize: "14px !important",
                                      opacity: 0,
                                      transition: "all .2s ease",
                                    }}
                                  />
                                }
                                sx={{
                                  justifyContent: "space-between",
                                  textAlign: "left",
                                  fontSize: 13.5,
                                  fontWeight: childActive ? 700 : 500,
                                  textTransform: "none",

                                  color: childActive
                                    ? submenuHoverTextColor || primaryColor
                                    : isMega
                                    ? megaMenuTextColor || "#475569"
                                    : submenuTextColor || "#475569",

                                  px: 1.4,
                                  py: 1.05,
                                  minHeight: 39,

                                  borderRadius: "7px",

                                  backgroundColor: childActive
                                    ? "rgba(25,118,210,0.08)"
                                    : "transparent",

                                  transition: "all .2s ease",

                                  "& .MuiButton-endIcon": {
                                    mr: 0,
                                    ml: 0.5,
                                  },

                                  "&:hover": {
                                    backgroundColor:
                                      submenuHoverBackground ||
                                      "rgba(25,118,210,0.07)",

                                    color:
                                      submenuHoverTextColor || primaryColor,

                                    pl: 1.7,

                                    "& .MuiButton-endIcon svg": {
                                      opacity: 1,
                                    },
                                  },
                                }}
                              >
                                {child.title}
                              </Button>
                            );
                          })}
                        </Stack>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              </ClickAwayListener>
            </Paper>
          </Grow>
        )}
      </Popper>
    </Box>
  );
}
