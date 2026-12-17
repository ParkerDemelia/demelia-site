import { LoginForm } from "./login-form"

export default function AdminLoginPage({ searchParams }: { searchParams: { expired?: string } }) {
  return <LoginForm expired={!!searchParams.expired} />
}
