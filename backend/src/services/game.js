export const getReward = (player) => {
  return 2 + Math.floor(Math.random() * 3)
}

export const calcPower = (p) => {
  return (
    p.hp +
    p.damage * 2 +
    p.attack_speed * 10 +
    p.crit_chance * 5 +
    Math.random() * 20
  )
}

export const fightPvP = (p1, p2) => {
  const power1 = calcPower(p1)
  const power2 = calcPower(p2)

  if (power1 > power2) {
    return { winner: p1, loser: p2 }
  } else {
    return { winner: p2, loser: p1 }
  }
}