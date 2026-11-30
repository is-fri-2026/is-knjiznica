// Shape of the logged-in user, shared by the cookie session (web) and bearer tokens (mobile, agent).
declare module '#auth-utils' {
  interface User {
    id: number
    email: string
    name: string
  }
}

export {}
