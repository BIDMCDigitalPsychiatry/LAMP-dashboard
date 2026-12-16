import {
  Box,
  Typography,
  makeStyles,
  Icon,
  FormGroup,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormLabel,
  Grid,
} from "@material-ui/core"
import React, { useEffect, useRef, useState } from "react"
import LoginFrame from "./components/LoginFrame"
import LAMP from "lamp-core"
import { useSnackbar } from "notistack"
import { useTranslation } from "react-i18next"
import { useAuthContext } from "./components/AuthProvider"
import { themeColors, radius } from "./theme/tokens"

export const useAccountSetupStyles = makeStyles({
  // Account setup and 2FA code pages, styled like the login screen
  title: { fontSize: 20, fontWeight: 600, textAlign: "center", marginBottom: 8 },
  intro: { fontSize: 14, lineHeight: 1.5, color: "rgba(0,0,0,0.6)", textAlign: "center", marginBottom: 24 },
  option: {
    border: `1px solid ${themeColors.border}`,
    borderRadius: radius.menu,
    padding: 18,
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  optionNote: { fontSize: 13, lineHeight: 1.5, color: themeColors.textBody },
  // Google's sign-in button style: white, grey border, the G logo
  providerButton: {
    height: 44,
    border: "1px solid #DADCE0",
    borderRadius: 22,
    background: themeColors.white,
    color: "#1F1F1F",
    fontFamily: "inherit",
    fontSize: 15,
    fontWeight: 500,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    cursor: "pointer",
    "&:hover": { background: themeColors.surfaceHover },
  },
  passwordButton: {
    height: 44,
    border: `1px solid ${themeColors.brand}`,
    borderRadius: 22,
    background: themeColors.white,
    color: themeColors.primary,
    fontFamily: "inherit",
    fontSize: 15,
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    cursor: "pointer",
    "&:hover": { background: themeColors.primarySoft },
  },
  or: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    margin: "14px 0",
    fontSize: 13,
    color: themeColors.textMuted,
    "&::before, &::after": { content: '""', flex: 1, height: 1, background: themeColors.border },
  },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 },
  textInput: {
    display: "block",
    width: "100%",
    height: 52,
    boxSizing: "border-box",
    border: 0,
    borderRadius: 10,
    backgroundColor: "#f5f5f5",
    padding: "0 14px",
    fontFamily: "inherit",
    fontSize: 16,
    color: "rgba(0,0,0,0.87)",
  },
  error: { fontSize: 13, lineHeight: 1.5, color: "#B3261E", marginTop: 8 },
  codeInput: {
    display: "block",
    width: "100%",
    height: 56,
    boxSizing: "border-box",
    border: 0,
    borderRadius: 10,
    backgroundColor: "#f5f5f5",
    padding: "0 14px",
    fontFamily: "inherit",
    fontSize: 24,
    fontWeight: 600,
    letterSpacing: 8,
    textAlign: "center",
    color: "rgba(0,0,0,0.87)",
    "&::placeholder": { letterSpacing: "normal", fontSize: 16, fontWeight: 400, color: "#6e6e6e" },
  },
  verifyButton: {
    width: 200,
    height: 48,
    border: 0,
    borderRadius: 24,
    backgroundColor: "#7599FF",
    color: "#FFF",
    fontFamily: "inherit",
    fontSize: 16,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0px 3px 5px -1px rgba(0,0,0,0.2), 0px 6px 10px 0px rgba(0,0,0,0.14), 0px 1px 18px 0px rgba(0,0,0,0.12)",
    "&:hover": { backgroundColor: "#5c84f0" },
  },
  linkButton: {
    minHeight: 44,
    padding: "0 8px",
    border: 0,
    background: "transparent",
    color: "#4467D6",
    fontFamily: "inherit",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  },
})

const enum SetupSteps {
  SELECT_SETUP = "SELECT_SETUP",
  TWO_FACTOR = "TWO_FACTOR",
  TWO_FACTOR_VERIFY = "TWO_FACTOR_VERIFY",
}

const TOO_MANY_REQUESTS = "429.too-many-requests"

export function AccountSetupWorkflow({ onLogout = undefined }) {
  const { enqueueSnackbar } = useSnackbar()
  const [currentStep, setCurrentStep] = useState(SetupSteps.SELECT_SETUP)

  // Display error messages only once
  const errorMessageEnqueued = useRef(false)
  const searchParams = new URLSearchParams(window.location.search)
  const errorMessage = searchParams.get("error")
  if (errorMessage && !errorMessageEnqueued.current) {
    enqueueSnackbar(errorMessage, { variant: "error" })
    errorMessageEnqueued.current = true
  }

  return (
    <LoginFrame>
      {currentStep === SetupSteps.SELECT_SETUP && <SelectMethod setCurrentStep={setCurrentStep} onLogout={onLogout} />}
      {currentStep === SetupSteps.TWO_FACTOR && <TwoFactorSetup setCurrentStep={setCurrentStep} onLogout={onLogout} />}
      {currentStep === SetupSteps.TWO_FACTOR_VERIFY && (
        <TwoFactorVerifyForm onLogout={onLogout} onBack={() => setCurrentStep(SetupSteps.TWO_FACTOR)} />
      )}
    </LoginFrame>
  )
}

const providerName = (providerId: string) =>
  ({ google: "Google" }[providerId] ?? providerId.charAt(0).toUpperCase() + providerId.slice(1))

// Google's "G", as its sign-in branding guidelines require on the button
function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}

function LogoutRow({ onLogout }) {
  const { t } = useTranslation()
  const classes = useAccountSetupStyles()
  if (!onLogout) return null
  return (
    <Box
      style={{
        marginTop: 16,
        paddingTop: 8,
        borderTop: "1px solid #e0e0e0",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <button
        type="button"
        onClick={onLogout}
        className={classes.linkButton}
        style={{ color: "rgba(0,0,0,0.6)", padding: "0 12px" }}
      >
        {t("Log out")}
      </button>
    </Box>
  )
}

function SelectMethod({ setCurrentStep, onLogout }) {
  const { t } = useTranslation()
  const classes = useAccountSetupStyles()
  const providers: string[] = LAMP.Auth._configuredProviders ?? []

  const linkProvider = async (providerId: string) => {
    const result: any = await LAMP.Credential.linkAccount(providerId)
    if (!!result?.redirectUrl) {
      window.location.replace(result.redirectUrl)
    }
  }

  return (
    <Box>
      <Typography component="h1" className={classes.title}>
        {t("Secure your account")}
      </Typography>
      <Typography className={classes.intro}>
        {t("Research staff accounts need a second check at sign-in. Choose how you'll sign in from now on.")}
      </Typography>
      {providers.map((providerId) => (
        <Box key={providerId} className={classes.option} marginBottom={1.5}>
          <button type="button" className={classes.providerButton} onClick={() => linkProvider(providerId)}>
            {providerId === "google" && <GoogleLogo />}
            {t("Continue with {{provider}}", { provider: providerName(providerId) })}
          </button>
          <Typography className={classes.optionNote}>
            {t("From now on you'll sign in with {{provider}}. Your mindLAMP password will stop working.", {
              provider: providerName(providerId),
            })}
          </Typography>
        </Box>
      ))}
      {providers.length > 0 && <Box className={classes.or}>{t("or")}</Box>}
      <Box className={classes.option}>
        <button type="button" className={classes.passwordButton} onClick={() => setCurrentStep(SetupSteps.TWO_FACTOR)}>
          <Icon aria-hidden="true" style={{ fontSize: 20 }}>
            mail_outline
          </Icon>
          {t("Keep my password, add an email code")}
        </button>
        <Typography className={classes.optionNote}>
          {t("Sign in with your mindLAMP password, then enter a 6-digit code we email you.")}
        </Typography>
      </Box>
      <LogoutRow onLogout={onLogout} />
    </Box>
  )
}

function TwoFactorSetup({ setCurrentStep, onLogout }) {
  const { t } = useTranslation()
  const classes = useAccountSetupStyles()
  const { enqueueSnackbar } = useSnackbar()

  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [identifierType, setIdentifierType] = useState("email")
  const [formErrors, setFormErrors] = useState({
    email: "",
    phone: "",
  })
  const handleChangeIdentifierType = (event) => {
    setIdentifierType(event.target.value)
  }

  // Form validation: applies form errors and returns true if the form is valid (false otherwise)
  const validateForm = () => {
    const newFormErrors = { ...formErrors }
    let isValid = true
    // Validate email
    if (identifierType === "email" && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      newFormErrors.email = t("Enter a valid email address.")
      isValid = false
    } else {
      newFormErrors.email = ""
    }

    // Validate phone
    if (identifierType === "phone" && phone.trim().length === 0) {
      newFormErrors.phone = t("Enter a valid phone number.")
      isValid = false
    } else {
      newFormErrors.phone = ""
    }

    setFormErrors(newFormErrors)
    return isValid
  }

  const handleSubmit = async () => {
    // Validate form
    if (!validateForm()) {
      return
    }

    // Call 2FA setup endpoint, which also sends the first code
    const configResult: any = await LAMP.Credential.configureTwoFactor({
      email: identifierType === "email" ? email.trim() : undefined,
      phone: identifierType === "phone" ? phone : undefined,
    })

    if (configResult?.message === "ok") {
      setCurrentStep(SetupSteps.TWO_FACTOR_VERIFY)
    } else if (configResult?.error === TOO_MANY_REQUESTS) {
      enqueueSnackbar(t("Too many codes sent. Wait 15 minutes before asking for a new one."), { variant: "error" })
    } else {
      enqueueSnackbar(t("Could not configure two factor authentication at this time."), { variant: "error" })
    }
  }

  const isEmail = identifierType === "email"
  const fieldError = isEmail ? formErrors.email : formErrors.phone
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
    >
      <Typography component="h1" className={classes.title}>
        {t("Where should we send your codes?")}
      </Typography>
      <Typography className={classes.intro}>
        {t("Each time you sign in, we'll email a 6-digit code to this address. Use an inbox only you can open.")}
      </Typography>
      <FormGroup>
        {false && ( // Temporary way of disabling phone based 2FA. It would be better to add this to server info and show/hide based on server
          <RadioGroup name="identifier-type" value={identifierType} onChange={handleChangeIdentifierType}>
            <FormLabel component="legend">{t("Authenticate using")}: </FormLabel>
            <Grid container direction="row" justifyContent="space-evenly">
              <FormControlLabel value="email" control={<Radio />} label={t("Email")} />
              <FormControlLabel value="phone" control={<Radio />} label={t("Phone")} />
            </Grid>
          </RadioGroup>
        )}
      </FormGroup>
      <label htmlFor="identifier" className={classes.label}>
        {isEmail ? t("Email address") : t("Phone")}
      </label>
      <input
        id="identifier"
        name={isEmail ? "email" : "phone"}
        type={isEmail ? "email" : "tel"}
        autoComplete={isEmail ? "email" : "tel"}
        value={isEmail ? email : phone}
        onChange={(event) => (isEmail ? setEmail(event.target.value) : setPhone(event.target.value))}
        aria-invalid={!!fieldError}
        aria-describedby={fieldError ? "identifier-error" : undefined}
        className={classes.textInput}
        style={fieldError ? { border: "2px solid #C62828" } : undefined}
      />
      {!!fieldError && (
        <Typography id="identifier-error" className={classes.error}>
          {fieldError}
        </Typography>
      )}
      <Box textAlign="center" marginTop={3}>
        <button type="submit" className={classes.verifyButton}>
          {t("Send code")}
        </button>
      </Box>
      <Box display="flex" justifyContent="center" marginTop={1.5}>
        <button type="button" className={classes.linkButton} onClick={() => setCurrentStep(SetupSteps.SELECT_SETUP)}>
          {t("Back to sign-in options")}
        </button>
      </Box>
      <LogoutRow onLogout={onLogout} />
    </form>
  )
}

export function TwoFactorVerifyForm({
  onSuccess = undefined,
  onLogout = undefined,
  onBack = undefined,
  sendCodeOnOpen = false,
}) {
  const { t } = useTranslation()
  const classes = useAccountSetupStyles()
  const { enqueueSnackbar } = useSnackbar()
  const [code, setCode] = useState("")
  const [codeErrors, setCodeErrors] = useState("")
  const { refreshSessionInfo } = useAuthContext()

  const CODE_REGEX = /^\d{6}$/
  // The server allows 10 code sends and 10 wrong codes per 15 minutes (rateLimitTwoFactor.ts)

  const validateCode = () => {
    if (!code.match(CODE_REGEX)) {
      setCodeErrors(t("Please enter a valid 6 digit code."))
      return false
    } else {
      setCodeErrors("")
      return true
    }
  }

  const sendCode = async (showSuccess = true) => {
    let resendCodeResult: any
    try {
      resendCodeResult = await LAMP.Credential.sendTwoFactorCode()
    } catch (err) {
      console.error("Sending the 2FA code failed:", err)
    }
    if (resendCodeResult?.message === "ok") {
      showSuccess && enqueueSnackbar(t("Successfully sent code"), { variant: "success" })
    } else if (resendCodeResult?.error === TOO_MANY_REQUESTS) {
      enqueueSnackbar(t("Too many codes sent. Wait 15 minutes before asking for a new one."), { variant: "error" })
    } else {
      enqueueSnackbar(t("Failed to resend code."), { variant: "error" })
    }
  }

  // Sends the first code once when the page opens (the setup flow sends its own code when 2FA is set up)
  const codeSentOnOpen = useRef(false)
  useEffect(() => {
    if (!sendCodeOnOpen || codeSentOnOpen.current) return
    codeSentOnOpen.current = true
    sendCode(false)
  }, [])

  const verifyCode = async () => {
    if (!validateCode()) {
      return
    }
    const wrongCode = t("That code didn't work. Check the 6 digits and try again, or resend a new code.")
    try {
      const verifyResult: any = await LAMP.Credential.verifyTwoFactorCode(code)
      if (verifyResult?.message === "ok") {
        refreshSessionInfo()
        onSuccess && onSuccess()
      } else if (verifyResult?.error === TOO_MANY_REQUESTS) {
        setCodeErrors(t("Too many attempts. Wait 15 minutes and try again."))
      } else {
        setCodeErrors(wrongCode)
      }
    } catch (e) {
      setCodeErrors(wrongCode)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        verifyCode()
      }}
    >
      <Typography component="h1" className={classes.title}>
        {t("Enter your verification code")}
      </Typography>
      <Typography className={classes.intro}>
        {t(
          "We sent a 6-digit code to the email or phone number associated with your account. It can take a minute to arrive. If it does not arrive check your spam folder or request a new code."
        )}
      </Typography>
      {/* Numeric keypad on phones, and phones can fill the code in from the text or email */}
      <input
        id="2fa-code"
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        aria-label={t("Verification code")}
        aria-invalid={!!codeErrors}
        aria-describedby={codeErrors ? "2fa-code-error" : undefined}
        placeholder={t("6-digit code")}
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
        className={classes.codeInput}
        style={codeErrors ? { border: "2px solid #C62828" } : undefined}
      />
      {!!codeErrors && (
        <Typography id="2fa-code-error" className={classes.error} style={{ textAlign: "center" }}>
          {codeErrors}
        </Typography>
      )}
      <Box textAlign="center" marginTop={3}>
        <button type="submit" className={classes.verifyButton}>
          {t("Verify")}
        </button>
      </Box>
      <Box
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexWrap: "wrap",
          marginTop: 20,
          fontSize: 14,
          color: "rgba(0,0,0,0.6)",
        }}
      >
        <span>{t("Didn't get a code?")}</span>
        <button type="button" onClick={() => sendCode()} className={classes.linkButton}>
          {t("Resend code")}
        </button>
      </Box>
      {onBack && (
        <Box display="flex" justifyContent="center">
          <button type="button" onClick={onBack} className={classes.linkButton}>
            {t("Back")}
          </button>
        </Box>
      )}
      <LogoutRow onLogout={onLogout} />
    </form>
  )
}
