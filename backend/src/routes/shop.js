import express from "express"
import supabase from "../supabase.js"

const router = express.Router()

router.post("/buy", async (req, res) => {
  const { telegram_id, type } = req.body

  const { data: player } = await supabase
    .from("players")
    .select("*")
    .eq("telegram_id", telegram_id)
    .single()

  let cost = 0
  let update = {}

  if (type === "damage") {
    cost = 100
    update.damage = player.damage + 5
  }

  if (type === "hp") {
    cost = 100
    update.hp = player.hp + 20
  }

  if (type === "speed") {
    cost = 150
    update.attack_speed = player.attack_speed + 0.2
  }

  if (type === "crit") {
    cost = 200
    update.crit_chance = player.crit_chance + 2
  }

  if (player.coins < cost) {
    return res.json({ error: "not enough coins" })
  }

  update.coins = player.coins - cost

  await supabase
    .from("players")
    .update(update)
    .eq("telegram_id", telegram_id)

  res.json({ success: true })
})

export default router