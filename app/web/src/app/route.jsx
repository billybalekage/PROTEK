import { createBrowserRouter, Navigate } from "react-router";

import { AppLayout } from "@/components/layout/app-layout";
import { PlaceholderPage } from "@/components/layout/placeholder-page";
import AcceptInvitationPage from "@/features/auth/pages/AcceptInvitationPage";
import ForgetPasswordPage from "@/features/auth/pages/ForgetPasswordPage";
import LoginPages from "@/features/auth/pages/LoginPages";
import RegisterPages from "@/features/auth/pages/RegisterPages";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";
import SessionsPage from "@/features/auth/pages/SessionsPage";
import TwoFactorPage from "@/features/auth/pages/TwoFactorPage";
import VerifyEmailPage from "@/features/auth/pages/VerifyEmailPage";
import AccountPage from "@/features/auth/pages/AccountPage";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import CreateOrganizationPage from "@/features/organizations/pages/CreateOrganizationPage";
import ProjectsPage from "@/features/projects/pages/ProjectsPage";
import ChoosePlanPage from "@/features/workspace/pages/ChoosePlanPage";
import SettingsPage from "@/features/settings/pages/SettingsPages";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/projects" replace />,
  },

  // --- Pages publiques (authentification) ---
  { path: "/login", element: <LoginPages /> },
  { path: "/register", element: <RegisterPages /> },
  { path: "/forgot-password", element: <ForgetPasswordPage /> },
  { path: "/reset-password", element: <ResetPasswordPage /> },
  { path: "/reset-password/:token", element: <ResetPasswordPage /> },
  { path: "/verify-email", element: <VerifyEmailPage /> },
  { path: "/verify-email/:token", element: <VerifyEmailPage /> },
  { path: "/two-factor", element: <TwoFactorPage /> },

  // --- Application (navbar + sidebar) ---
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/accept-invitation", element: <AcceptInvitationPage /> },
      {
        path: "/onboarding/organization",
        element: <CreateOrganizationPage />,
      },
      { path: "/onboarding/plan", element: <ChoosePlanPage /> },
      {
        element: <AppLayout />,
        children: [
          { path: "/projects", element: <ProjectsPage /> },
          {
            path: "/projects/new",
            element: <PlaceholderPage title="Nouveau projet" />,
          },
          {
            path: "/projects/:projectId",
            element: <PlaceholderPage title="Projet" />,
          },
          {
            path: "/catalog",
            element: <PlaceholderPage title="Catalogue de composants" />,
          },
          {
            path: "/organization/members",
            element: <PlaceholderPage title="Membres" />,
          },
          {
            path: "/organization/activity",
            element: <PlaceholderPage title="Journal d'activité" />,
          },
          { path: "/settings", element: <SettingsPage /> },
          {
            path: "/organization/settings",
            element: <Navigate to="/settings" replace />,
          },
          {
            path: "/notifications",
            element: <PlaceholderPage title="Notifications" />,
          },
          { path: "/account", element: <AccountPage /> },
          { path: "/sessions", element: <SessionsPage /> },
        ],
      },
    ],
  },

  { path: "*", element: <Navigate to="/projects" replace /> },
]);
