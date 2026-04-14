import express from "express"
import supabase from "../supabase.js"

const router = express.Router()

router.post("/", async (req, res) => {
  const { telegram_id, username } = req.body

  let { data: player } = await supabase
    .from("players")
    .select("*")
    .eq("telegram_id", telegram_id)
    .maybeSingle()

  if (!player) {
    const { data } = await supabase
      .from("players")
      .insert([{ telegram_id, username }])
      .select()
      .single()

    player = data
  }

  res.json(player)
})

export default router