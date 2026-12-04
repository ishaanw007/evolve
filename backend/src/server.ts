
import app from "./app.js"
import { env } from "./config/env.js"

app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${env.PORT}`)
  console.log(`Environment: ${env.NODE_ENV}`)
})




