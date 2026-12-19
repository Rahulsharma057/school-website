"use client";

import { useState } from "react";

import {
  Box,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  ArrowBack,
  ChatBubbleOutline,
  GroupsOutlined,
  ForumOutlined,
} from "@mui/icons-material";

import AdminGuard from "@/components/admin/AdminGuard";
import ChatGroupList from "@/components/chat/ChatGroupList";
import ChatWindow from "@/components/chat/ChatWindow";
import ManageGroupsTab from "@/components/chat/ManageGroupsTab";
import { useMyGroups } from "@/hooks/useChat";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  muted: "#6b7280",
};

const CONTROL_H = 32;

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

// chat area ki height — page padding + header strip + tabs ko ghata kar
const CHAT_H = { xs: "calc(100vh - 230px)", md: "calc(100vh - 196px)" };

const ICON_BTN_SX = {
  width: CONTROL_H,
  height: CONTROL_H,
  flexShrink: 0,
  border: "1px solid",
  borderColor: THEME.divider,
  borderRadius: "6px",
  color: THEME.muted,
  bgcolor: "#fff",
  "&:hover": {
    color: THEME.primary,
    bgcolor: THEME.primarySoft,
    borderColor: THEME.primary,
  },
};

function AdminChatContent() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const [tab, setTab] = useState(0);
  const { data: groups = [] } = useMyGroups(); // staff ke liye sab groups milte hain
  const [selectedGroup, setSelectedGroup] = useState(null);

  // mobile par list aur window side-by-side fit nahi hote —
  // group select hone par hi window dikhao, warna list.
  const showList = !isMobile || !selectedGroup;
  const showWindow = !isMobile || Boolean(selectedGroup);

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + meta */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
            {isMobile && selectedGroup && tab === 0 && (
              <Tooltip title="Back to groups">
                <IconButton size="small" onClick={() => setSelectedGroup(null)} sx={ICON_BTN_SX}>
                  <ArrowBack sx={{ fontSize: "17px" }} />
                </IconButton>
              </Tooltip>
            )}

            <Box sx={{ minWidth: 0 }}>
              <Typography
                noWrap
                sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
              >
                {isMobile && selectedGroup && tab === 0
                  ? selectedGroup.name || "Chat"
                  : "Staff Chat"}
              </Typography>

              <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
                {tab === 0
                  ? `${groups.length} group${groups.length === 1 ? "" : "s"}`
                  : "Create aur manage karein chat groups"}
              </Typography>
            </Box>
          </Stack>
        </Stack>

        {/* TABS */}
        <Tabs
          value={tab}
          onChange={(e, v) => {
            setTab(v);
            if (v === 1 && isMobile) setSelectedGroup(null);
          }}
          variant="scrollable"
          scrollButtons={false}
          sx={{
            px: 1,
            minHeight: 40,
            borderBottom: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fff",
            "& .MuiTab-root": {
              minHeight: 40,
              minWidth: "auto",
              px: 1.5,
              fontSize: "12.5px",
              fontWeight: 500,
              textTransform: "none",
              color: THEME.muted,
              "&.Mui-selected": { color: THEME.primary, fontWeight: 600 },
            },
            "& .MuiTabs-indicator": { backgroundColor: THEME.primary, height: 2 },
          }}
        >
          <Tab
            icon={<ForumOutlined sx={{ fontSize: "16px" }} />}
            iconPosition="start"
            label="Chats"
          />
          <Tab
            icon={<GroupsOutlined sx={{ fontSize: "16px" }} />}
            iconPosition="start"
            label="Manage Groups"
          />
        </Tabs>

        {/* CHATS */}
        {tab === 0 && (
          <Box
            sx={{
              display: "flex",
              height: CHAT_H,
              minHeight: 380,
              width: "100%",
              overflow: "hidden",
            }}
          >
            {showList && (
              <Box
                sx={{
                  width: { xs: "100%", md: 272 },
                  flexShrink: 0,
                  height: "100%",
                  overflowY: "auto",
                  borderRight: { xs: "none", md: "1px solid" },
                  borderColor: { md: THEME.divider },
                  bgcolor: THEME.zebra,
                  "&::-webkit-scrollbar": { width: 6 },
                  "&::-webkit-scrollbar-thumb": {
                    bgcolor: THEME.divider,
                    borderRadius: 10,
                  },
                }}
              >
                <ChatGroupList
                  groups={groups}
                  selectedGroupId={selectedGroup?._id}
                  onSelect={setSelectedGroup}
                />
              </Box>
            )}

            {showWindow && (
              <Box
                sx={{
                  flex: 1,
                  minWidth: 0,
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden",
                  bgcolor: "#fff",
                }}
              >
                {selectedGroup ? (
                  <ChatWindow group={selectedGroup} />
                ) : (
                  <Stack
                    alignItems="center"
                    justifyContent="center"
                    spacing={0.75}
                    sx={{ height: "100%", px: 2 }}
                  >
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        mb: 0.5,
                        borderRadius: "8px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        bgcolor: THEME.primarySoft,
                        color: THEME.primary,
                      }}
                    >
                      <ChatBubbleOutline sx={{ fontSize: 22 }} />
                    </Box>

                    <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>
                      Select a group
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: "11.5px",
                        color: THEME.muted,
                        textAlign: "center",
                        maxWidth: 320,
                      }}
                    >
                      Left side se koi group chunein, uske messages yahan khulenge.
                    </Typography>
                  </Stack>
                )}
              </Box>
            )}
          </Box>
        )}

        {/* MANAGE GROUPS */}
        {tab === 1 && (
          <Box sx={{ width: "100%", overflowX: "auto" }}>
            <ManageGroupsTab />
          </Box>
        )}
      </Paper>
    </Box>
  );
}

export default function AdminChatPage() {
  return (
    <AdminGuard>
      <AdminChatContent />
    </AdminGuard>
  );
}