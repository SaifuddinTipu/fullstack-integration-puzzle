"use client";

import { Box, CircularProgress, Grid, IconButton, Paper, Stack, Typography } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useCallback, useEffect, useState } from "react";
import EventList from "@/components/EventList";
import LoginCard from "@/components/LoginCard";
import NotificationList from "@/components/NotificationList";
import RuleForm from "@/components/RuleForm";
import RuleList from "@/components/RuleList";
import { fetchEvents, fetchNotifications, fetchRules, login } from "@/lib/api";
import { EventRecord, NotificationRecord, RuleRecord } from "@/lib/types";

export default function HomePage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [rules, setRules] = useState<RuleRecord[]>([]);

  // Fix: showLoader defaults to false so background polling doesn't flash a spinner
  // and unmount components (which was wiping the rule form while typing).
  // Only the initial load and login pass showLoader=true.
  const refresh = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);

    try {
      const [nextEvents, nextNotifications, nextRules] = await Promise.all([
        fetchEvents(),
        fetchNotifications(),
        fetchRules()
      ]);

      setEvents(nextEvents);
      setNotifications(nextNotifications);
      setRules(nextRules);
    } catch {
      // If fetches fail (e.g. expired token), clear auth state
      window.localStorage.removeItem("ara_fullstack_token");
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = window.localStorage.getItem("ara_fullstack_token");

    if (!token) {
      setLoading(false);
      return;
    }

    // Fix: don't blindly trust a token in localStorage — it might be expired.
    // Try an actual API call first. If it works, the token is valid so show the dashboard.
    // If it fails (401), clear the stale token and show the login page.
    setLoading(true);
    Promise.all([fetchEvents(), fetchNotifications(), fetchRules()])
      .then(([nextEvents, nextNotifications, nextRules]) => {
        setEvents(nextEvents);
        setNotifications(nextNotifications);
        setRules(nextRules);
        setAuthenticated(true);
      })
      .catch(() => {
        window.localStorage.removeItem("ara_fullstack_token");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!authenticated) {
      return;
    }

    const timer = window.setInterval(() => {
      refresh();
    }, 4000);

    return () => {
      window.clearInterval(timer);
    };
  }, [authenticated, refresh]);

  const handleLogin = async (email: string, password: string) => {
    await login(email, password);
    setAuthenticated(true);
    await refresh(true);
  };

  if (!authenticated) {
    return <LoginCard onLogin={handleLogin} />;
  }

  if (loading && events.length === 0 && notifications.length === 0) {
    return (
      <Box sx={{ minHeight: "80vh", display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ px: { xs: 2, md: 4 }, py: 3 }}>
      <Stack spacing={2.5}>
        <Paper sx={{ p: 2.5, borderRadius: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h4" fontWeight={700}>
                Webhook Notifications Dashboard
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {events.length} events · {notifications.length} notifications · {rules.length} rules
              </Typography>
            </Box>
            <IconButton onClick={() => refresh()}>
              <RefreshIcon />
            </IconButton>
          </Stack>
        </Paper>

        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Stack spacing={2}>
              <RuleForm onCreated={(rule) => setRules((current) => [rule, ...current])} />
              {/* Added: shows existing rules with toggle and delete buttons */}
              <RuleList
                rules={rules}
                onUpdated={(updated) =>
                  setRules((current) => current.map((r) => (r._id === updated._id ? updated : r)))
                }
                onDeleted={(id) => setRules((current) => current.filter((r) => r._id !== id))}
              />
            </Stack>
          </Grid>
          <Grid item xs={12} md={4}>
            <EventList events={events} />
          </Grid>
          <Grid item xs={12} md={4}>
            <NotificationList notifications={notifications} />
          </Grid>
        </Grid>
      </Stack>
    </Box>
  );
}
