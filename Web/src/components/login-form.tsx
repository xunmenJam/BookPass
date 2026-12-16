import * as React from "react"
import { useNavigate } from "react-router-dom"

import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Http, TokenStore } from "@/lib/http"
import { cn } from "cn"
import {
  EyeIcon,
  EyeOffIcon,
  LoaderCircleIcon,
  LockIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react"

const REMEMBER_KEY = "bookpass_remember_login"

type LoginResponse = {
  code: number
  msg?: string
  token?: string
  data?: unknown
}

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const navigate = useNavigate()

  const remembered = React.useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(REMEMBER_KEY) ?? "null") as {
        username?: string
        password?: string
      } | null
    } catch {
      return null
    }
  }, [])

  const [username, setUsername] = React.useState(remembered?.username ?? "")
  const [password, setPassword] = React.useState(remembered?.password ?? "")
  const [captcha, setCaptcha] = React.useState("")
  const [remember, setRemember] = React.useState(!!remembered)
  const [showPwd, setShowPwd] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState("")
      const [captchaUrl, setCaptchaUrl] = React.useState("")
  const [captchaToken, setCaptchaToken] = React.useState("")
  const captchaUrlRef = React.useRef("")
  const refreshCaptcha = React.useCallback(() => {
    setCaptcha("")
    fetch(`${Http.baseUrl}/captcha?t=${Date.now()}`)
      .then(async (res) => {
        setCaptchaToken(res.headers.get("X-Captcha-Token") ?? "")
        const blob = await res.blob()
        if (captchaUrlRef.current) URL.revokeObjectURL(captchaUrlRef.current)
        const url = URL.createObjectURL(blob)
        captchaUrlRef.current = url
        setCaptchaUrl(url)
      })
      .catch(() => {
              })
  }, [])
  React.useEffect(() => {
    refreshCaptcha()
        return () => {
      if (captchaUrlRef.current) URL.revokeObjectURL(captchaUrlRef.current)
    }
  }, [refreshCaptcha])


  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError("")
    try {
      const res = await Http.Post<LoginResponse>("/admin_login", {
        username,
        password,
        captcha,
        captcha_token: captchaToken,
                remember: remember ? "true" : "false",
      })
      if (res.code === 1) {
        TokenStore.Set(res.token ?? "", res.data ?? {})
        if (remember) {
          localStorage.setItem(
            REMEMBER_KEY,
            JSON.stringify({ username, password }),
          )
        } else {
          localStorage.removeItem(REMEMBER_KEY)
        }
        navigate("/main")
      } else {
        setError(res.msg || "登录失败，请检查输入")
        refreshCaptcha()
      }
    } catch {
      setError("网络错误，请稍后重试")
      refreshCaptcha()
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className={cn("flex flex-col gap-6", className)} onSubmit={handleSubmit} {...props}>
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-2xl font-bold">欢迎回来</h1>
        <p className="text-sm text-balance text-muted-foreground">
          请输入您的账号密码以访问控制台
        </p>
      </div>

      { }
      <div className="space-y-2">
        <Label htmlFor="login-username">账号</Label>
        <div className="relative">
          <UserIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="login-username"
            name="username"
            autoComplete="username"
            placeholder="请输入账号"
            required
            className="bg-background pl-9"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
      </div>

      { }
      <div className="space-y-2">
        <Label htmlFor="login-password">密码</Label>
        <div className="relative">
          <LockIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="login-password"
            name="password"
            type={showPwd ? "text" : "password"}
            autoComplete="current-password"
            placeholder="请输入密码"
            required
            className="bg-background pl-9 pr-10"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            aria-label={showPwd ? "隐藏密码" : "显示密码"}
            onClick={() => setShowPwd((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPwd ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        </div>
      </div>

      { }
      <div className="space-y-2">
        <Label htmlFor="login-captcha">验证码</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <ShieldCheckIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="login-captcha"
              name="captcha"
              placeholder="请输入验证码"
              required
              maxLength={8}
              className="bg-background pl-9"
              value={captcha}
              onChange={(e) => setCaptcha(e.target.value)}
            />
          </div>
          <button
            type="button"
            title="点击刷新验证码"
            onClick={refreshCaptcha}
            className="h-9 w-28 shrink-0 overflow-hidden rounded-md border bg-muted"
          >
            <img
              src={captchaUrl || undefined}
              alt="验证码"
              className="h-full w-full object-cover"
            />
          </button>
        </div>
      </div>

      { }
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <Checkbox
          checked={remember}
          onCheckedChange={(v) => setRemember(v === true)}
        />
        7 天内自动登录
      </label>

      { }
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? (
          <>
            <LoaderCircleIcon className="size-4 animate-spin" />
            登录中...
          </>
        ) : (
          "登录"
        )}
      </Button>
    </form>
  )
}
