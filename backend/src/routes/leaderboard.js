import express from "express"
import supabase from "../supabase.js"

const router = express.Router()

router.get("/", async (req, res) => {
  const { data } = await supabase
    .from("players")
    .select("username, coins, rating")
    .order("rating", { ascending: false })
    .limit(10)

  res.json(data)
})

export default router