import React from "react"
import { useAuthContext } from "./AuthProvider"
import LoginWorkflow from "./LoginWorkflow"
import { AccountSetupWorkflow, TwoFactorVerifyForm } from "../AccountSetupWorkflow"
import LoginFrame from "./LoginFrame"
import SplashScreen from "./SplashScreen"
import { useTranslation } from "react-i18next"
import { Box, Typography } from "@material-ui/core"
import LAMP from "lamp-core"
import { isInMobileApp } from "./helper"
import { connectButtonStyle } from "./ServerGateway"
import ConnectionErrorPage, { useConnectTimedOut } from "./ConnectionErrorPage"

export default function AuthenticatedRoute({
  children,
  identityState,
  state,
  onComplete,
  setAuthenticated,
  setConfirmSession,
  reset,
  ...props
}) {
  const { isLoggedIn, setIsLoggedIn, accountSetupState, requireVerification, sessionInfo } = useAuthContext()
  const [identity, setIdentity] = identityState
  const setupCompleteStates = ["OAUTH", "TWO_FACTOR", "NOT_REQUIRED"]
  // Basic auth servers have no account setup.
  const requireSetup = LAMP.Auth._authScheme === "session" && !setupCompleteStates.some((s) => accountSetupState === s)
  const isStaff = LAMP.Auth._type === "researcher" || LAMP.Auth._type === "admin"
  const sessionInfoTimedOut = useConnectTimedOut(isLoggedIn && sessionInfo === undefined)
  // AuthProvider sets null when the session-info request fails.
  const sessionInfoFailed = LAMP.Auth._authScheme === "session" && sessionInfo === null
  return (
    <React.Fragment>
      {!isLoggedIn ? (
        <LoginWorkflow
          setIdentity={setIdentity}
          state={state}
          onComplete={onComplete}
          setAuthenticated={setAuthenticated}
          setConfirmSession={setConfirmSession}
        />
      ) : isInMobileApp() && isStaff ? (
        <UseWebDashboardPage reset={reset} />
      ) : sessionInfoFailed || sessionInfoTimedOut ? (
        <ConnectionErrorPage onBackToLogin={() => setIsLoggedIn(false)} />
      ) : sessionInfo === undefined ? (
        // Session info is still loading, so the setup state isn't known yet
        <SplashScreen />
      ) : requireSetup ? (
        <AccountSetupWorkflow onLogout={() => logoutKeepingServer(reset)} />
      ) : requireVerification ? (
        <TwoFactorVerificationPage reset={reset} />
      ) : (
        children
      )}
    </React.Fragment>
  )
}

// Ends the session on the server like the menu's Logout, then keeps the server selected for the login screen
async function logoutKeepingServer(reset) {
  const server = localStorage.getItem("lastServerSelected")
  try {
    await LAMP.Credential.logout()
  } catch (err) {
    console.error("Logout failed:", err)
  }
  await reset()
  if (server) await LAMP.Auth.set_server(server)
  window.location.replace("/#/")
}

// The mobile apps are for participants; researchers and admins use the web dashboard
function UseWebDashboardPage({ reset }) {
  const { t } = useTranslation()

  return (
    <LoginFrame>
      {/* Same text and button styles as the server select screen */}
      <Typography style={{ fontSize: 14, color: "rgba(0,0,0,0.6)", textAlign: "center", marginBottom: 20 }}>
        {t(
          "Researcher and administrator accounts can't be used in the mobile app. Please log in on the web dashboard."
        )}
      </Typography>
      <Box textAlign="center">
        <button onClick={() => logoutKeepingServer(reset)} style={connectButtonStyle(false)}>
          {t("Log out")}
        </button>
      </Box>
    </LoginFrame>
  )
}

function TwoFactorVerificationPage({ reset }) {
  return (
    <LoginFrame>
      <TwoFactorVerifyForm sendCodeOnOpen onLogout={() => logoutKeepingServer(reset)} />
    </LoginFrame>
  )
}
