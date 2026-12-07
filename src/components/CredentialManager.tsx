// Core Imports
import React, { useState, useEffect, useCallback } from "react"
import {
  Box,
  Grid,
  Avatar,
  Icon,
  IconButton,
  Tooltip,
  Divider,
  Menu,
  MenuItem,
  TextField,
  ButtonBase,
  Typography,
  InputAdornment,
  useTheme,
  ThemeProvider,
  createTheme,
  Fab,
} from "@material-ui/core"
import { useSnackbar } from "notistack"

// External Imports
import QRCode from "qrcode.react"
import { useDropzone } from "react-dropzone"

// Local Imports
import LAMP from "lamp-core"
import { useTranslation } from "react-i18next"
import SnackMessage from "./SnackMessage"
import { useAuthContext } from "./AuthProvider"
import { ManageApiKey } from "./Admin/ManageApiKey"

function compress(file, width, height) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onerror = (error) => reject(error)
    reader.onload = (event) => {
      const img = new Image()
      img.src = event.target.result as string
      img.onload = () => {
        const elem = document.createElement("canvas")
        elem.width = width
        elem.height = height
        const ctx = elem.getContext("2d")
        ctx.drawImage(img, 0, 0, width, height)
        resolve(ctx.canvas.toDataURL())
      }
    }
  })
}

const checkPasswordRule = async (value: string) => {
  let rule = (await LAMP.Type.getAttachment(null, "lamp.dashboard.security_preferences")) as any
  if (!!rule.error) return true
  else {
    if (!!rule.data?.password_rule ?? "") {
      try {
        const exp = new RegExp(rule.data?.password_rule)
        return exp.test(value)
      } catch (e) {
        return true
      }
    }
    return true
  }
}
export function CredentialEditor({
  credential,
  auxData,
  mode,
  onChange,
  title,
  permissions,
  userType,
  fromParticipant,
}) {
  const { enqueueSnackbar } = useSnackbar()
  const [photo, setPhoto] = useState(credential?.image ?? "")
  const [name, setName] = useState(credential?.name ?? "")
  const [role, setRole] = useState(credential?.tooltip ?? "")
  const [emailAddress, setEmailAddress] = useState(credential?.email ?? "")
  const [username, setUsername] = useState(credential?.username ?? "")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [accepted, setAccepted] = useState(true)
  const [showLink, setShowLink] = useState(false)
  const [formErrors, setFormErrors] = useState({
    nameError: "",
    emailError: "",
    passwordError: "",
    usernameError: "",
  })
  const EMAIL_REGEX = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}])|(([a-zA-Z\-\d]+\.)+[a-zA-Z]{2,}))$/
  const PASSWORD_REGEX = /^(?=.*\d)(?=.*[!@#$%^-_&*?])(?=.*[a-z])(?=.*[A-Z]).{8,}$/
  const USERNAME_REGEX = /^[\w\-]{2,}$/ // TODO: Write a real username regex
  const { t } = useTranslation()
  const { refreshSessionInfo } = useAuthContext()

  useEffect(() => {
    setPhoto(auxData.photo)
    setRole(auxData.role)
  }, [auxData])

  const { acceptedFiles, getRootProps, getInputProps, isDragActive, isDragAccept } = useDropzone({
    onDropAccepted: useCallback((acceptedFiles) => {
      compress(acceptedFiles[0], 64, 64).then(setPhoto)
    }, []),
    onDropRejected: useCallback((rejectedFiles) => {
      if (rejectedFiles[0].size / 1024 / 1024 > 5) {
        enqueueSnackbar(`${t("Image size should not exceed 5 MB.")}`, { variant: "error" })
      } else if ("image" !== rejectedFiles[0].type.split("/")[0]) {
        enqueueSnackbar(`${t("Not supported image type.")}`, { variant: "error" })
      }
    }, []),
    accept: "image/*",
    maxSize: 2 * 1024 * 1024 /* 5MB */,
  })

  const credID = !!credential
    ? credential.description === "Default Credential"
      ? credential.origin
      : credential.access_key
    : ""
  const _qrLink = () =>
    window.location.href.split("#")[0] +
    "#/?a=" +
    btoa([credID, password, LAMP.Auth._auth.serverAddress].filter((x) => !!x).join(":"))
  const roles =
    userType == "researcher" && !fromParticipant
      ? [
          { value: "investigator", label: "Investigator" },
          { value: "message_coordinator", label: "Message Coordinator" },
        ]
      : title === "User Administrator"
      ? [
          { value: "edit", label: "User Administrator" },
          { value: "view", label: "Practice Lead" },
        ]
      : [
          { value: "admin", label: "System Admin" },
          { value: "edit", label: "User Administrator" },
          { value: "view", label: "Practice Lead" },
        ]
  useEffect(() => {
    ;(async () => {
      const valid = await checkPasswordRule(password)
      setAccepted(valid)
    })()
  }, [password])

  // validating email input field
  const validateEmailField = (value) => {
    if (EMAIL_REGEX.test(value)) {
      setFormErrors((prev) => ({
        ...prev,
        emailError: "",
      }))
    } else {
      setFormErrors((prev) => ({
        ...prev,
        emailError: "Enter a valid Email Address.",
      }))
    }
  }
  // Validating username field
  const validateUsernameField = (value) => {
    if (USERNAME_REGEX.test(value) || EMAIL_REGEX.test(value)) {
      setFormErrors((prev) => ({
        ...prev,
        usernameError: "",
      }))
    } else {
      setFormErrors((prev) => ({
        ...prev,
        usernameError:
          "Enter a valid email address or a valid username containing letters, numbers, underscores, and dashes.",
      }))
    }
  }

  // validating password input field with criteria
  const validatePasswordField = (value) => {
    if (PASSWORD_REGEX.test(value)) {
      setFormErrors((prev) => ({
        ...prev,
        passwordError: "",
      }))
    } else {
      setFormErrors((prev) => ({
        ...prev,
        passwordError:
          "Enter a valid Password containing a minimum of 8 characters with at least one uppercase letter, one lowercase letter, one number and one special character.",
      }))
    }
  }
  // validating name input field
  const validateNameField = (value) => {
    if (value.length > 50) {
      setFormErrors((prev) => ({
        ...prev,
        nameError: "Maximum 50 characters allowed.",
      }))
    } else {
      setFormErrors((prev) => ({
        ...prev,
        nameError: "",
      }))
    }
  }
  // show or hide save credentials tick only when all form fields have valid data
  const saveTickDisabled = () => {
    if (["reset-password", "reset-my-password"].includes(mode) && password === confirmPassword) {
      return false
    }
    const submitAvailableConditions = [
      password === confirmPassword,
      name?.length > 0,
      role?.length > 0,
      fromParticipant ? username?.length > 0 : emailAddress?.length > 0,
      password?.length > 0,
      confirmPassword?.length > 0,
      formErrors.nameError.length === 0,
      formErrors.passwordError.length === 0,
      fromParticipant ? formErrors.usernameError.length === 0 : formErrors.emailError.length === 0,
    ]
    return !submitAvailableConditions.every((condition) => condition)
  }

  const handleClearAccountSetup = async () => {
    try {
      // Do not log `result` — it contains the new temporary password.
      const result: any = await LAMP.Credential.clearAccountSetup(credential.origin, credential.access_key)
      enqueueSnackbar(t("Successfully reset credential. New temporary password is: "), {
        variant: "success",
        persist: true,
        content: () => (
          <SnackMessage message={`${t("New temporary password for: ")} ${credential.description}`}>
            <Box>
              <Box marginY={1}>
                <TextField
                  variant="outlined"
                  size="small"
                  label={`${t("Access Key")}: `}
                  value={credential.access_key}
                />
              </Box>
              <Box marginY={1}>
                <TextField
                  variant="outlined"
                  size="small"
                  label={`${t("Temporary Password")}: `}
                  value={result.newTemporaryPassword}
                />
              </Box>
            </Box>
          </SnackMessage>
        ),
      })
      refreshSessionInfo()
    } catch (e) {
      enqueueSnackbar(t("Failed to reset credential."), { variant: "error" })
    }
  }

  return (
    <Grid container justifyContent="center" alignItems="center">
      {["create-new", "change-role", "update-profile"].includes(mode) && (
        <Tooltip
          title={
            !photo
              ? `${t("Drag a photo or tap to select a photo.")}`
              : `${t("Drag a photo to replace the existing photo or tap to delete the photo.")}`
          }
        >
          <Box
            {...getRootProps()}
            my={2}
            width={128}
            height={128}
            border={1}
            borderRadius={4}
            borderColor={!(isDragActive || isDragAccept || !!photo) ? "text.secondary" : "#fff"}
            bgcolor={isDragActive || isDragAccept ? "text.secondary" : undefined}
            color={!(isDragActive || isDragAccept || !!photo) ? "text.secondary" : "#fff"}
            style={{
              background: !!photo ? `url(${photo}) center center/contain no-repeat` : undefined,
            }}
          >
            <ButtonBase style={{ width: "100%", height: "100%" }} onClick={() => !!photo && setPhoto(undefined)}>
              {!photo && <input {...getInputProps()} />}
              <Icon fontSize="large">{!photo ? "add_a_photo" : "delete_forever"}</Icon>
            </ButtonBase>
          </Box>
        </Tooltip>
      )}
      {["create-new", "update-profile"].includes(mode) && (
        <TextField
          error={formErrors.nameError.length > 0}
          fullWidth
          label={`${t("Name")}`}
          type="text"
          variant="outlined"
          helperText={formErrors.nameError}
          value={name}
          onChange={(event) => {
            validateNameField(event.target.value)
            setName(event.target.value)
          }}
          style={{ marginBottom: 16 }}
        />
      )}
      {["create-new", "change-role", "update-profile"].includes(mode) && (
        <ThemeProvider
          theme={createTheme({
            overrides: {
              MuiSelect: {
                iconOutlined: {
                  right: ["create-new"].includes(mode) ? 2 : 65,
                },
              },
            },
          })}
        >
          <TextField
            fullWidth
            select={(!!permissions && !!title) || userType == "researcher" ? true : false}
            label={`${t("Role")}`}
            type="text"
            variant="outlined"
            // helperText={`${t(
            //   "Enter the family member or clinician's role here. For this credential to appear as a care team member, either a photo or role MUST be saved."
            // )}`}
            value={role}
            onChange={(event) => setRole(event.target.value)}
            style={{ marginBottom: 16 }}
            InputProps={{
              endAdornment: [
                !["change-role"].includes(mode) ? undefined : (
                  <InputAdornment position="end" key="a">
                    <Tooltip title={`${t("Save Role & Photo")}`}>
                      <IconButton
                        edge="end"
                        aria-label="save role"
                        onClick={() => {
                          return onChange({
                            credential,
                            photo,
                            name,
                            role,
                            emailAddress,
                            password,
                          })
                        }}
                        onMouseDown={(event) => event.preventDefault()}
                      >
                        <Icon>check_circle</Icon>
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              ],
            }}
          >
            {roles.length > 0 &&
              ((typeof userType === "undefined" && title == "Administrator") ||
                (!!permissions && !!title && !fromParticipant) ||
                (userType == "researcher" && !fromParticipant)) &&
              roles.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
          </TextField>
        </ThemeProvider>
      )}
      {!fromParticipant && ["create-new", "update-profile"].includes(mode) && (
        <TextField
          error={formErrors.emailError.length > 0}
          fullWidth
          label={`${t("Email Address")}`}
          type="email"
          variant="outlined"
          helperText={formErrors.emailError}
          value={emailAddress}
          onChange={(event) => {
            setEmailAddress(event.target.value)
            validateEmailField(event.target.value)
          }}
          style={{ marginBottom: 16 }}
        />
      )}
      {fromParticipant && ["create-new", "update-profile"].includes(mode) && (
        <TextField
          error={formErrors.usernameError.length > 0}
          fullWidth
          label={`${t("Username")}`}
          type="text"
          variant="outlined"
          helperText={formErrors.usernameError}
          value={username}
          onChange={(event) => {
            setUsername(event.target.value)
            validateUsernameField(event.target.value)
          }}
          style={{ marginBottom: 16 }}
        />
      )}
      {["create-new", "reset-password", "reset-my-password", "update-profile"].includes(mode) && (
        <Box width={1}>
          <TextField
            fullWidth
            label={`${t("Password")}`}
            type="password"
            variant="outlined"
            error={!accepted || formErrors.passwordError.length > 0 ? true : false}
            helperText={
              !saveTickDisabled()
                ? "On the right of the box, press the check mark in the circle to save changes."
                : formErrors.passwordError
            }
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              validatePasswordField(event.target.value)
            }}
            style={{ marginBottom: 16 }}
            InputProps={{
              endAdornment: [
                ["create-new"].includes(mode) ? undefined : (
                  <InputAdornment position="end" key="a">
                    <Tooltip
                      title={`${t(
                        "Copy one-time access link that can be used to log in without entering credentials."
                      )}`}
                    >
                      <IconButton
                        edge="end"
                        aria-label="copy link"
                        onClick={() => setShowLink((showLink) => !showLink)}
                        onMouseDown={(event) => event.preventDefault()}
                      >
                        <Icon>save</Icon>
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
                !["reset-password", "reset-my-password", "create-new", "update-profile"].includes(mode) ? undefined : (
                  <InputAdornment position="end" key="b">
                    <Tooltip title={`${t("Save Credential")}`}>
                      <IconButton
                        edge="end"
                        aria-label="submit credential"
                        disabled={saveTickDisabled()}
                        onClick={() => {
                          const data = {
                            credential,
                            photo,
                            name,
                            role,
                            password,
                            emailAddress,
                            username,
                          }
                          if (mode === "create-new" && fromParticipant) {
                            // Use a placeholder email address when the username is not a valid email
                            if (EMAIL_REGEX.test(username)) {
                              data.emailAddress = username
                            } else {
                              data.emailAddress = `${username}@digitalpsych.org`
                            }
                          }
                          if (username === "") {
                            data.username = undefined
                          }
                          onChange(data)
                        }}
                        onMouseDown={(event) => event.preventDefault()}
                      >
                        <Icon>check_circle</Icon>
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              ],
            }}
          />
          <TextField
            fullWidth
            label={`${t("Confirm Password")}`}
            type="password"
            variant="outlined"
            error={password !== confirmPassword ? true : false}
            helperText={password !== confirmPassword ? `${t("Does not match the password you entered above.")}` : ""}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </Box>
      )}
      {showLink && password.length > 0 && (
        <Grid item>
          <TextField
            fullWidth
            style={{ marginTop: 16 }}
            variant="outlined"
            value={_qrLink()}
            onChange={(event) => {}}
          />
          <Tooltip title={`${t("Scan this QR code on a mobile device to automatically open a patient dashboard.")}`}>
            <Grid container justifyContent="center" style={{ padding: 16 }}>
              <QRCode size={256} level="H" value={_qrLink()} />
            </Grid>
          </Tooltip>
        </Grid>
      )}
      {["clear-setup"].includes(mode) && (
        <Grid container direction="column">
          {credential.account_setup_state === "TWO_FACTOR" && (
            <React.Fragment>
              <Box marginY={1}>
                <Typography>
                  {t(
                    "Resetting this user's credential will create a new temporary password, and clear their two factor authentication configuration."
                  )}
                </Typography>
              </Box>
              <Box marginY={1}>
                <Typography>
                  {t(
                    "The next time they log in, they will be prompted to set up oauth, or re-configure two factor authentication."
                  )}
                </Typography>
              </Box>
            </React.Fragment>
          )}
          {credential.account_setup_state === "OAUTH" && (
            <React.Fragment>
              <Box marginY={1}>
                <Typography>
                  {t(
                    "Resetting this user's credential will create a new temporary password. The next time they log in they will be prompted to set up two factor authentication, or reconfigure oauth."
                  )}
                </Typography>
              </Box>
              <Box marginY={1}>
                <Typography>
                  {t(
                    "Warning: Resetting this user's credential will not completely revoke their access. In order to prevent them from logging in again, you must delete this credential."
                  )}
                </Typography>
              </Box>
            </React.Fragment>
          )}
          <Box marginY={1} display="flex" justifyContent="flex-end">
            <Fab type="button" variant="extended" onClick={handleClearAccountSetup}>
              {t("Reset Credential")}
            </Fab>
          </Box>
        </Grid>
      )}
      {["manage-api-keys"].includes(mode) && <ManageApiKey credential={credential}></ManageApiKey>}
    </Grid>
  )
}

// Validation errors come back as { status: "error", errors: [{ field, message }] }, not { error }
function failureMessage(result) {
  if (Array.isArray(result?.errors) && result.errors.length) return result.errors.map((e) => e.message).join(" ")
  return result?.error
}

export async function updateDetails(id, data, mode, allRoles, type, title) {
  try {
    id = !!title ? null : id
    if (["reset-password", "reset-my-password"].includes(mode) && !!data.password) {
      if (
        !!failureMessage(
          await LAMP.Credential.update(id, data.credential.access_key, {
            ...data.credential,
            secret_key: data.password,
          })
        )
      ) {
        return -4
      }
    } else if (mode === "create-new" && !!data.name && !!data.emailAddress && !!data.password) {
      let result = (await LAMP.Credential.create(id, data.emailAddress, data.password, data.name, data.username)) as any
      const failure = failureMessage(result)
      if (!!failure) {
        return failure
      }
      await LAMP.Type.setAttachment(id, "me", "lamp.dashboard.credential_roles", {
        ...allRoles,
        [data.emailAddress]:
          !data.role && !data.photo && !data.name ? undefined : { role: data.role, name: data.name, photo: data.photo },
      })
    } else if (mode === "update-profile" && !!data.name && !!data.emailAddress && !!data.password) {
      let result = (await LAMP.Credential.update(id, data.credential.access_key, {
        ...data.credential,
        secret_key: data.password,
      })) as any
      const failure = failureMessage(result)
      if (!!failure) {
        return failure
      }
      let attachmentName = type === 1 ? "lamp.dashboard.credential_roles.external" : "lamp.dashboard.credential_roles"
      await LAMP.Type.setAttachment(id, "me", attachmentName, {
        ...allRoles,
        [data.emailAddress]:
          !data.role && !data.photo && !data.name ? undefined : { role: data.role, name: data.name, photo: data.photo },
      })
    } else if (mode === "change-role") {
      await LAMP.Type.setAttachment(id, "me", "lamp.dashboard.credential_roles", {
        ...allRoles,
        [data.credential.access_key]: !data.role && !data.photo ? undefined : { role: data.role, photo: data.photo },
      })
    } else {
      return -1
    }
  } catch (err) {
    return -2
  }
  return 1
}
export const CredentialManager: React.FunctionComponent<{
  id?: any
  onComplete?: any
  style?: any
  credential?: any
  mode?: string
  type?: string
  userType?: string
  fromParticipant: boolean
}> = ({ id, onComplete, credential, mode, type, userType, fromParticipant, ...props }) => {
  const theme = useTheme()
  const [selected, setSelected] = useState<any>({
    anchorEl: undefined,
    credential: credential ?? undefined,
    mode: mode ?? undefined,
  })
  const [allCreds, setAllCreds] = useState([])
  const [allRoles, setAllRoles] = useState({})
  const [shouldSyncWithChildren, setShouldSyncWithChildren] = useState(false)
  const { enqueueSnackbar } = useSnackbar()
  const { t } = useTranslation()
  const [ext, setExt] = useState([])
  const [int, setInt] = useState([])
  const [permissions, setPermissions] = useState([])
  const { sessionInfo } = useAuthContext()

  // Whether or not to display the reset two factor/oauth option for the selected credential
  // NOTE: Only session based servers return an account setup state value with credentials,
  //       so do not assume it will always be defined
  const selectedHasClearableSetup = ["TWO_FACTOR", "OAUTH"].some(
    (accountState) => accountState === selected.credential?.account_setup_state
  )

  const canManageApiKeys = LAMP.Auth._authScheme === "session" && sessionInfo.userType === "admin"

  useEffect(() => {
    LAMP.Type.parent(id)
      .then((x) => Object.keys(x?.data || []).length === 0)
      .then((x) => setShouldSyncWithChildren(x))
    id = !!type ? null : id
    LAMP.Credential.list(id).then((cred) => {
      cred = cred.filter((c) => c.hasOwnProperty("origin"))
      LAMP.Type.getAttachment(null, "lamp.dashboard.admin_permissions").then((res: any) => {
        setPermissions(!!res.data ? res.data : [])
        setCredentials(cred, res.data)
      })
    })
    setRoles()
  }, [])

  const setCredentials = (cred, permissions) => {
    if (type === "User Administrator") {
      let selectedCred = cred
      selectedCred.map((credent, index) => {
        let selected = permissions.filter(
          (d) => Object.keys(d)[0] === credent["access_key"] && d[credent["access_key"]] !== "admin"
        )
        if (selected.length === 0) delete selectedCred[index]
      })
      setAllCreds(selectedCred)
    } else {
      setAllCreds(cred)
    }
  }

  const setRoles = () => {
    if (LAMP.Auth._type === "researcher" || LAMP.Auth._type === "admin") {
      const prefix = "lamp.dashboard.credential_roles"
      ;(async () => {
        let ext = ((await LAMP.Type.getAttachment(id, `${prefix}.external`)) as any).data
        let int = ((await LAMP.Type.getAttachment(id, `${prefix}`)) as any).data
        setAllRoles(Object.assign(ext ?? {}, int ?? {}))
        setExt(Object.keys(ext ?? {}))
        setInt(Object.keys(int ?? {}))
      })()
    } else {
      LAMP.Type.getAttachment(id, "lamp.dashboard.credential_roles").then((res: any) => {
        setAllRoles(!!res.data ? res.data : {})
      })
    }
  }

  useEffect(() => {
    if (LAMP.Auth._type === "researcher" || LAMP.Auth._type === "admin") {
      if (shouldSyncWithChildren !== true) return
      LAMP.Type.getAttachment(id, "lamp.dashboard.credential_roles").then((res: any) => {
        if (!!res.data) {
          LAMP.Type.setAttachment(id, "Participant", "lamp.dashboard.credential_roles.external", res.data)
        }
      })
    }
  }, [shouldSyncWithChildren, allRoles])

  const _submitCredential = async (data) => {
    let typeEmail = ext.includes(data.emailAddress) ? 1 : 2
    let result = await updateDetails(id, data, selected.mode, allRoles, typeEmail, type)
    if (result === 1 && !!permissions) {
      let newData = {}
      let dataPermissions = permissions
      let found = false
      Object.keys(permissions).map((key) => {
        if (!found) {
          const accKey = data.emailAddress !== "" ? data.emailAddress : data.credential.access_key
          if (permissions[key].hasOwnProperty(accKey)) {
            dataPermissions[key][accKey] = data.role
            found = true
          }
        }
      })
      if (!found) {
        newData[data.emailAddress !== "" ? data.emailAddress : data.credential.access_key] = data.role
        dataPermissions.push(newData)
      }
      LAMP.Type.setAttachment(null, "me", "lamp.dashboard.admin_permissions", dataPermissions)
    }
    if (result === -4) {
      return enqueueSnackbar(`${t("Could not change password.")}`, {
        variant: "error",
      })
    }
    if (result === -1) {
      enqueueSnackbar(`${t("Could not perform operation for an unknown reason.")}`, {
        variant: "error",
      })
    }
    if (typeof result === "string") {
      // Codes like 403.access-key-already-in-use keep the generic message; validation messages are readable as is
      const message = /^\d{3}\./.test(result)
        ? `${t("Credential management failed. The email address could be in use already.")}`
        : result
      enqueueSnackbar(message, { variant: "error" })
    }
    if (result === -2) {
      enqueueSnackbar(`${t("Credential management failed. The email address could be in use already.")}`, {
        variant: "error",
      })
    }
    if (result === 1) {
      id = !!type ? null : id
      LAMP.Credential.list(id).then((cred) => {
        cred = cred.filter((c) => c.hasOwnProperty("origin"))
        setCredentials(cred, permissions)
      })
      setRoles()
      onComplete && onComplete()
      return setSelected({
        anchorEl: undefined,
        credential: undefined,
        mode: undefined,
      })
    }
  }

  const _deleteCredential = async (credential) => {
    try {
      id = !!type ? null : id
      if (!!((await LAMP.Credential.delete(id, credential.access_key)) as any).error)
        return enqueueSnackbar(`${t("Could not delete.")}`, { variant: "error" })
      await LAMP.Type.setAttachment(id, "me", "lamp.dashboard.credential_roles", {
        ...allRoles,
        [credential.access_key]: undefined,
      })
    } catch (err) {
      enqueueSnackbar(`${t("Credential management failed.")}`, { variant: "error" })
    }
    LAMP.Credential.list(id).then((cred) => {
      cred = cred.filter((c) => c.hasOwnProperty("origin"))
      setCredentials(cred, permissions)
    })
    LAMP.Type.getAttachment(id, "lamp.dashboard.credential_roles").then((res: any) =>
      setAllRoles(!!res.data ? res.data : [])
    )
  }

  return (
    <Box {...props} style={{ margin: 24 }}>
      {mode === "reset-my-password" ? (
        <Box marginBottom={2}>
          <Typography variant="h6" align="center">
            {t("Change My Password")}
          </Typography>
        </Box>
      ) : (
        <Grid container justifyContent="center" alignItems="center" spacing={1} style={{ marginBottom: 16 }}>
          <Grid item xs={12}>
            <Typography variant="h6" align="center">
              {`${t("Manage Credentials")}`}
            </Typography>
          </Grid>
          {allCreds.map((x, idx) => (
            <Grid item key={idx}>
              <Tooltip
                title={
                  <React.Fragment>
                    {x.description}
                    <br />
                    {x.access_key}
                  </React.Fragment>
                }
              >
                <IconButton
                  onClick={(event) =>
                    setSelected((selected) => ({
                      anchorEl: event.currentTarget,
                      credential: x,
                      mode: undefined,
                    }))
                  }
                >
                  <Avatar
                    src={(allRoles[(x || {}).access_key] || {}).photo}
                    style={{ backgroundColor: theme.palette.primary.main }}
                  >
                    {x.description.substring(0, 1)}
                  </Avatar>
                </IconButton>
              </Tooltip>
            </Grid>
          ))}
          <Grid item>
            <Tooltip title={`${t("Add Credentials")}`}>
              <IconButton
                onClick={() =>
                  setSelected((selected) => ({
                    anchorEl: undefined,
                    credential: undefined,
                    mode: selected.mode === "create-new" ? undefined : "create-new",
                  }))
                }
              >
                <Avatar style={{ backgroundColor: theme.palette.secondary.main }}>+</Avatar>
              </IconButton>
            </Tooltip>
          </Grid>
        </Grid>
      )}
      <Menu keepMounted anchorEl={selected.anchorEl} open={!!selected.anchorEl} onClose={() => setSelected({})}>
        <MenuItem
          onClick={() =>
            setSelected((selected) => ({
              anchorEl: undefined,
              credential: selected.credential,
              mode: "change-role",
            }))
          }
        >
          {`${t("Update Photo & Role")}`}
        </MenuItem>
        {!selectedHasClearableSetup && (
          <MenuItem
            onClick={() =>
              setSelected((selected) => ({
                anchorEl: undefined,
                credential: selected.credential,
                mode: "reset-password",
              }))
            }
          >
            {`${t("Reset Password")}`}
          </MenuItem>
        )}
        {selectedHasClearableSetup && (
          <MenuItem
            onClick={() => {
              setSelected((selected) => ({
                anchorEl: undefined,
                credential: selected.credential,
                mode: "clear-setup",
              }))
            }}
          >
            {`${t("Reset OAuth / Two Factor")}`}
          </MenuItem>
        )}
        {canManageApiKeys && (
          <MenuItem
            onClick={() => {
              setSelected((selected) => ({
                anchorEl: undefined,
                credential: selected.credential,
                mode: "manage-api-keys",
              }))
            }}
          >
            {`${t("Manage API Key")}`}
          </MenuItem>
        )}
        <MenuItem
          onClick={() =>
            _deleteCredential(selected.credential).then(() =>
              setSelected((selected) => ({
                anchorEl: undefined,
                credential: undefined,
                mode: undefined,
              }))
            )
          }
        >
          <b>{`${t("Delete")}`}</b>
        </MenuItem>
      </Menu>
      {!!selected.mode && <Divider style={{ margin: "0px -24px 32px -24px" }} />}
      {!!selected.mode && (
        <CredentialEditor
          fromParticipant={fromParticipant}
          credential={selected.credential}
          auxData={allRoles[(selected.credential || {}).access_key] || {}}
          mode={selected.mode}
          onChange={(data) => _submitCredential(data)}
          title={type ?? null}
          permissions={permissions}
          userType={userType}
        />
      )}
    </Box>
  )
}
