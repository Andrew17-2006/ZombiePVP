import express from "express"
import cors from "cors"
import "dotenv/config"

import playerRoutes from "./routes/player.js"
import fightRoutes from "./routes/fight.js"
import leaderboardRoutes from "./routes/leaderboard.js"
import shopRoutes from "./routes/shop.js"

const app = express()

app.use(cors())
app.use(express.json())

app.use("/shop", shopRoutes)
app.use("/player", playerRoutes)
app.use("/fight", fightRoutes)
app.use("/leaderboard", leaderboardRoutes)

app.listen(3000, () => console.log("Server running"))