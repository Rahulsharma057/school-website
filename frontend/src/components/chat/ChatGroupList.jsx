"use client";

import { useMemo, useState } from "react";

import {
  Box,
  InputAdornment,
  List,
  ListItemButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import GroupsIcon from "@mui/icons-material/Groups";
import SearchIcon from "@mui/icons-material/Search";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
  divider: "#e5e7eb",
  muted: "#6b7280",
  success: "#1d9e75",
  warning: "#854f0b",
  info: "#185fa5",
};

const CONTROL_H = 32;

const typeLabel = { CLASS: "Class", TEACHERS: "Teachers", SCHOOL: "School", CUSTOM: "Custom" };
const typeColor = {
  CLASS: THEME.info,
  TEACHERS: THEME.primary,
  SCHOOL: THEME.success,
  CUSTOM: THEME.warning,
};

export default function ChatGroupList({ groups = [], selectedGroupId, onSelect }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name?.toLowerCase().includes(q) ||
        g.class?.className?.toLowerCase().includes(q)
    );
  }, [groups, search]);

  return (
    // width / border parent (AdminChatPage) control karta hai
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", bgcolor: "#fff" }}>
      {/* SEARCH */}
      <Box
        sx={{
          px: 1.25,
          py: 1,
          flexShrink: 0,
          borderBottom: "1px solid",
          borderColor: THEME.divider,
          bgcolor: "#fcfcfd",
        }}
      >
        <TextField
          fullWidth
          size="small"
          placeholder="Search groups..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: "16px", color: THEME.muted }} />
              </InputAdornment>
            ),
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              height: `${CONTROL_H}px`,
              borderRadius: "6px",
              bgcolor: "#fff",
              fontSize: "12.5px",
              "& input": { fontSize: "12.5px", padding: "6px 8px" },
              "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
              "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
              "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                borderColor: THEME.primary,
                borderWidth: "1px",
              },
            },
          }}
        />
      </Box>

      {/* LIST */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          "&::-webkit-scrollbar": { width: 6 },
          "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
        }}
      >
        <List disablePadding>
          {filtered.map((g) => {
            const active = selectedGroupId === g._id;
            const color = typeColor[g.type] || THEME.primary;

            return (
              <ListItemButton
                key={g._id}
                selected={active}
                onClick={() => onSelect(g)}
                sx={{
                  px: 1.25,
                  py: 1,
                  alignItems: "flex-start",
                  borderBottom: "1px solid",
                  borderColor: THEME.divider,
                  borderLeft: "3px solid",
                  borderLeftColor: active ? THEME.primary : "transparent",
                  "&.Mui-selected": {
                    bgcolor: THEME.primarySoft,
                    "&:hover": { bgcolor: THEME.primarySoftHover },
                  },
                  "&:hover": { bgcolor: "#f7f7f9" },
                }}
              >
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    mr: 1.25,
                    mt: 0.25,
                    flexShrink: 0,
                    borderRadius: "6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: `${color}1a`,
                    color,
                  }}
                >
                  <GroupsIcon sx={{ fontSize: "16px" }} />
                </Box>

                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={0.75}
                  >
                    <Typography
                      noWrap
                      sx={{
                        fontSize: "12.5px",
                        fontWeight: 600,
                        color: active ? THEME.primary : "#111",
                        minWidth: 0,
                      }}
                    >
                      {g.name}
                    </Typography>

                    <Box
                      component="span"
                      sx={{
                        flexShrink: 0,
                        px: 0.6,
                        py: "1px",
                        borderRadius: "4px",
                        fontSize: "9.5px",
                        fontWeight: 600,
                        letterSpacing: "0.3px",
                        textTransform: "uppercase",
                        bgcolor: `${color}1a`,
                        color,
                      }}
                    >
                      {typeLabel[g.type] || g.type}
                    </Box>
                  </Stack>

                  <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.15 }}>
                    {g.lastMessage?.text || "No messages yet"}
                  </Typography>

                  {g.class?.className && (
                    <Typography noWrap sx={{ fontSize: "10.5px", color: THEME.muted, mt: 0.1 }}>
                      {g.class.className}
                    </Typography>
                  )}
                </Box>
              </ListItemButton>
            );
          })}
        </List>

        {filtered.length === 0 && (
          <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={{ py: 4, px: 2 }}>
            <GroupsIcon sx={{ fontSize: 24, color: THEME.divider }} />

            <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#111" }}>
              {groups.length === 0 ? "No chat groups yet" : "No match found"}
            </Typography>

            <Typography sx={{ fontSize: "11px", color: THEME.muted, textAlign: "center" }}>
              {groups.length === 0
                ? "Manage Groups tab se group banayein"
                : "Doosra naam try karein"}
            </Typography>
          </Stack>
        )}
      </Box>
    </Box>
  );
}