import { createBrowserRouter, Navigate } from "react-router"

import AcceptInvitationPage from "@/features/auth/pages/AcceptInvitationPage"
import ForgetPasswordPage from "@/features/auth/pages/ForgetPasswordPage"
import LoginPages from "@/features/auth/pages/LoginPages"
import RegisterPages from "@/features/auth/pages/RegisterPages"
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage"
import SessionsPage from "@/features/auth/pages/SessionsPage"
import TwoFactorPage from "@/features/auth/pages/TwoFactorPage"
import VerifyEmailPage from "@/features/auth/pages/VerifyEmailPage"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },
  {
    path: "/login",
    element: <LoginPages />,
  },
  {
    path: "/register",
    element: <RegisterPages />,
  },
  {
    path: "/forgot-password",
    element: <ForgetPasswordPage />,
  },
  {
    path: "/reset-password",
    element: <ResetPasswordPage />,
  },
  {
    path: "/reset-password/:token",
    element: <ResetPasswordPage />,
  },
  {
    path: "/verify-email",
    element: <VerifyEmailPage />,
  },
  {
    path: "/verify-email/:token",
    element: <VerifyEmailPage />,
  },
  {
    path: "/accept-invitation",
    element: <AcceptInvitationPage />,
  },
  {
    path: "/accept-invitation/:token",
    element: <AcceptInvitationPage />,
  },
  {
    path: "/two-factor",
    element: <TwoFactorPage />,
  },
  {
    path: "/sessions",
    element: <SessionsPage />,
  },
  {
    path: "*",
    element: <Navigate to="/login" replace />,
  },
])