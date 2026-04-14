import express from "express"
import supabase from "../supabase.js"
import { getReward } from "../services/game.js"
import { fightPvP } from "../services/game.js"

const router = express.Router()

router.post("/", async (req, res) => {
  const { telegram_id } = req.body

  const { data: player } = await supabase
    .from("players")
    .select("*")
    .eq("telegram_id", telegram_id)
    .single()

  const now = new Date()

  if (player.last_fight) {
    const diff = (now - new Date(player.last_fight)) / 1000

    if (diff < 10) {
      return res.json({
        error: "cooldown",
        wait: Math.ceil(10 - diff)
      })
    }
  }

  const reward = getReward(player)
  const newCoins = player.coins + reward

  await supabase
    .from("players")
    .update({
      coins: newCoins,
      last_fight: now
    })
    .eq("telegram_id", telegram_id)

  res.json({
    reward,
    total: newCoins
  })
})

// апгрейд
router.post("/upgrade", async (req, res) => {
  const { telegram_id } = req.body

  const { data: player } = await supabase
    .from("players")
    .select("*")
    .eq("telegram_id", telegram_id)
    .single()

  if (player.coins < 100) {
    return res.json({ error: "not enough coins" })
  }

  await supabase
    .from("players")
    .update({
      coins: player.coins - 100,
      damage: player.damage + 5
    })
    .eq("telegram_id", telegram_id)

  res.json({ success: true })
})


// бій між двома гравцями
router.post("/pvp", async (req, res) => {
  const { telegram_id } = req.body
  const now = new Date()

  if (player.last_fight) {
    const diff = (now - new Date(player.last_fight)) / 1000

    if (diff < 10) {
      return res.json({
        error: "cooldown",
        wait: Math.ceil(10 - diff)
      })
    }
  }

  const { data: player } = await supabase
    .from("players")
    .select("*")
    .eq("telegram_id", telegram_id)
    .single()

  const { data: opponents } = await supabase
    .from("players")
    .select("*")
    .neq("telegram_id", telegram_id)
    .limit(10)

  if (!opponents || opponents.length === 0) {
    return res.json({ error: "no opponents" })
  }

  const opponent = opponents[Math.floor(Math.random() * opponents.length)]

  const result = fightPvP(player, opponent)

  const win = result.winner.telegram_id === telegram_id

  let playerRating = player.rating
  let opponentRating = opponent.rating

  if (win) {
    playerRating += 20
    opponentRating -= 20
  } else {
    playerRating -= 20
    opponentRating += 20
  }

  let reward = 0

  if (win) {
    reward = 50
  } else {
    reward = 10
  }

  await supabase
    .from("players")
    .update({
      last_fight: now,
      rating: playerRating,
      coins: player.coins + reward
    })
    .eq("telegram_id", player.telegram_id)

  await supabase
    .from("players")
    .update({
      coins: player.coins + reward,
      rating: playerRating
    })
    .eq("telegram_id", player.telegram_id)

  await supabase
    .from("players")
    .update({ rating: playerRating })
    .eq("telegram_id", player.telegram_id)

  await supabase
    .from("players")
    .update({ rating: opponentRating })
    .eq("telegram_id", opponent.telegram_id)

  res.json({
    win,
    opponent: opponent.username,
    newRating: playerRating
  })
})

export default router