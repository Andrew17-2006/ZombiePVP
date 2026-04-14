import { useEffect, useRef, useState, useCallback } from "react"
import bg from "../assets/bg.png"

import idle from "../assets/player_idle.gif"
import attackGif from "../assets/player_attack.gif"
import runGif from "../assets/player_run.gif"
import attack1 from "../assets/player_attack1.gif"
import attack2 from "../assets/player_attack2.gif"
import jumpGif from "../assets/player_jump.gif"
import fallGif from "../assets/player_fall.gif"
import rollGif from "../assets/player_roll.gif"
import crouchGif from "../assets/player_crouch.gif"
import crouchAttackGif from "../assets/player_crouch_attack.gif"
import hitGif from "../assets/player_hit.gif"
import deathGif from "../assets/player_death.gif"

import zWalkR from "../assets/zombie_right_walk.gif"
import zWalkL from "../assets/zombie_left_walk.gif"
import zAttackL from "../assets/zombie_right_attack.gif"
import zAttackL1 from "../assets/zombie_right_attack1.gif"
import zAttackR from "../assets/zombie_left_attack.gif"
import zAttackR1 from "../assets/zombie_left_attack1.gif"
import zDeathL from "../assets/zombie_right_death.gif"
import zDeathL1 from "../assets/zombie_right_death1.gif"
import zDeathR from "../assets/zombie_left_death.gif"
import zDeathR1 from "../assets/zombie_left_death1.gif"

const ZOMBIE_DEATH_DURATION = 1000
const GROUND = 28
const GRAVITY = 0.6
const JUMP_FORCE = -14
const HIT_LOCK_MS = 600

interface Props {
    fight: () => void
    playerStats: { armor: number; maxHp: number; sword: number }
    onDeath: () => void
    onKill: (reward: number) => void
}

interface Particle {
    id: number; x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string
}
interface DeadZombie {
    id: number; x: number; sprite: string; opacity: number
}

export default function GameScene({ fight, playerStats, onDeath, onKill }: Props) {
    const [action, setAction] = useState("idle")
    const [direction, setDirection] = useState<"left" | "right">("right")
    const [zombies, setZombies] = useState<any[]>([])
    const [deadZombies, setDeadZombies] = useState<DeadZombie[]>([])
    const [playerX, setPlayerX] = useState(150)
    const [playerY, setPlayerY] = useState(0)
    const [hp, setHp] = useState(playerStats.maxHp)
    const [dead, setDead] = useState(false)
    const [showDeath, setShowDeath] = useState(false)
    const [crouching, setCrouching] = useState(false)
    const [particles, setParticles] = useState<Particle[]>([])
    const [combo, setCombo] = useState(0)
    const [killCount, setKillCount] = useState(0)
    const [floatingTexts, setFloatingTexts] = useState<any[]>([])
    const [currentAttack, setCurrentAttack] = useState(attackGif)

    const sceneRef = useRef<HTMLDivElement>(null)
    const sceneWidthRef = useRef(800)
    const keys = useRef<{ [k: string]: boolean }>({})

    const playerXRef = useRef(150)
    const playerYRef = useRef(0)
    const velY = useRef(0)
    const isGrounded = useRef(true)
    const directionRef = useRef<"left" | "right">("right")

    const deadRef = useRef(false)
    const hpRef = useRef(playerStats.maxHp)
    const crouchRef = useRef(false)

    const attackLock = useRef(false)
    const hitLock = useRef(false)
    const groundRollLock = useRef(false)
    const airRollActive = useRef(false)

    const attackIndexRef = useRef(0)
    const attacks = [attackGif, attack1, attack2]

    const zombiesRef = useRef<any[]>([])
    const comboRef = useRef(0)
    const comboTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const particleIdRef = useRef(0)
    const floatIdRef = useRef(0)

    const lastKeyTime = useRef<{ [k: string]: number }>({})

    const updateZombies = useCallback((fn: (z: any[]) => any[]) => {
        const next = fn(zombiesRef.current)
        zombiesRef.current = next
        setZombies([...next])
    }, [])

    useEffect(() => { hpRef.current = hp }, [hp])
    useEffect(() => { hpRef.current = playerStats.maxHp; setHp(playerStats.maxHp) }, [playerStats.maxHp])

    useEffect(() => {
        const update = () => { if (sceneRef.current) sceneWidthRef.current = sceneRef.current.offsetWidth }
        update()
        window.addEventListener("resize", update)
        return () => window.removeEventListener("resize", update)
    }, [])

    // ===== СПАВН ЗОМБІ =====
    useEffect(() => {
        if (dead) return
        const iv = setInterval(() => {
            updateZombies(z => {
                if (z.length > 8) return z
                const side = Math.random() > 0.5 ? "left" : "right"
                const spawnDir = side === "left" ? "right" : "left"
                const isStrong = Math.random() > 0.6
                return [...z, {
                    id: Date.now() + Math.random(),
                    x: side === "left" ? -50 : sceneWidthRef.current + 50,
                    hp: isStrong ? 2 : 1,
                    maxHp: isStrong ? 2 : 1,
                    state: "walk",
                    direction: spawnDir,
                    attackDirection: spawnDir,
                    attackType: Math.random() > 0.5 ? "a1" : "a2",
                    isStrong,
                    damage: isStrong ? 2 : 1,
                }]
            })
        }, 1800)
        return () => clearInterval(iv)
    }, [dead])

    // ===== AI ЗОМБІ =====
    useEffect(() => {
        const iv = setInterval(() => {
            if (deadRef.current) return
            const px = playerXRef.current
            updateZombies(z => z.map(zm => {
                const dist = px - zm.x
                if (Math.abs(dist) < 65) {
                    if (zm.state === "attack") return zm
                    const d = dist > 0 ? "right" : "left"
                    return { ...zm, state: "attack", direction: d, attackDirection: d }
                }
                const d = dist > 0 ? "right" : "left"
                return { ...zm, x: zm.x + (dist > 0 ? 1.2 : -1.2), state: "walk", direction: d, attackDirection: d }
            }))
        }, 30)
        return () => clearInterval(iv)
    }, [])

    // ===== ЗОМБІ Б'ЮТЬ ГРАВЦЯ =====
    useEffect(() => {
        const iv = setInterval(() => {
            if (deadRef.current || hitLock.current || groundRollLock.current) return
            if (playerYRef.current > 40) return

            zombiesRef.current.forEach(zm => {
                if (zm.state !== "attack") return
                if (Math.abs(zm.x - playerXRef.current) < 65) {
                    const dmg = Math.max(1, zm.damage - Math.floor(playerStats.armor / 4))
                    hpRef.current = Math.max(0, hpRef.current - dmg)
                    setHp(hpRef.current)
                    hitLock.current = true
                    comboRef.current = 0
                    setCombo(0)
                    setAction("enemyHit")
                    setTimeout(() => {
                        hitLock.current = false
                        if (!attackLock.current && !deadRef.current) setAction("idle")
                    }, HIT_LOCK_MS)
                    if (hpRef.current <= 0 && !deadRef.current) {
                        deadRef.current = true
                        setDead(true)
                        setAction("death")
                        onDeath()
                        setTimeout(() => setShowDeath(true), 1200)
                    }
                }
            })
        }, 300)
        return () => clearInterval(iv)
    }, [playerStats.armor])

    // ===== ГРАВІТАЦІЯ =====
    useEffect(() => {
        const iv = setInterval(() => {
            if (deadRef.current) return
            if (!isGrounded.current) {
                velY.current += GRAVITY
                const newY = Math.max(0, playerYRef.current - velY.current)
                playerYRef.current = newY
                setPlayerY(newY)

                if (newY <= 0) {
                    isGrounded.current = true
                    velY.current = 0
                    playerYRef.current = 0
                    setPlayerY(0)
                    airRollActive.current = false
                    if (!attackLock.current && !hitLock.current && !groundRollLock.current) {
                        setAction("idle")
                    }
                } else {
                    if (airRollActive.current) {
                        setAction("airRoll")
                    } else if (velY.current < 0) {
                        setAction("jump")
                    } else {
                        setAction("fall")
                    }
                }
            }
        }, 16)
        return () => clearInterval(iv)
    }, [])

    // ===== ЧАСТИНКИ КРОВІ =====
    useEffect(() => {
        const iv = setInterval(() => {
            setParticles(prev => prev
                .map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, vy: p.vy + 0.3, life: p.life - 1 }))
                .filter(p => p.life > 0))
        }, 16)
        return () => clearInterval(iv)
    }, [])

    const spawnParticles = (x: number) => {
        const np: Particle[] = Array.from({ length: 8 }, () => ({
            id: particleIdRef.current++,
            x, y: 260,
            vx: (Math.random() - 0.5) * 6,
            vy: -Math.random() * 5 - 2,
            life: 20 + Math.random() * 15,
            maxLife: 35,
            color: Math.random() > 0.5 ? "#ef4444" : "#dc2626",
        }))
        setParticles(prev => [...prev.slice(-60), ...np])
    }

    const addFloat = (x: number, text: string, color: string) => {
        const id = floatIdRef.current++
        const obj = { id, x, text, color, born: Date.now() }
        setFloatingTexts(prev => [...prev.slice(-10), obj])
        setTimeout(() => setFloatingTexts(prev => prev.filter((f: any) => f.id !== id)), 1500)
    }

    const doGroundRoll = useCallback((dir: "left" | "right") => {
        if (groundRollLock.current || attackLock.current || hitLock.current || deadRef.current) return
        if (!isGrounded.current) return

        groundRollLock.current = true
        directionRef.current = dir
        setDirection(dir)
        setAction("groundRoll")

        const sign = dir === "right" ? 1 : -1
        let steps = 0
        const iv = setInterval(() => {
            steps++
            setPlayerX(x => {
                const nx = Math.max(30, Math.min(sceneWidthRef.current - 30, x + sign * 7))
                playerXRef.current = nx
                return nx
            })
            if (steps >= 14) {
                clearInterval(iv)
                groundRollLock.current = false
                if (!attackLock.current && !hitLock.current && !deadRef.current) setAction("idle")
            }
        }, 30)
    }, [])

    // ===== КУВИРОК В ПОВІТРІ =====
    const doAirRoll = useCallback((dir: "left" | "right") => {
        if (airRollActive.current || isGrounded.current || deadRef.current) return
        airRollActive.current = true
        directionRef.current = dir
        setDirection(dir)
        setAction("airRoll")
    }, [])

    // ===== АТАКА =====
    const attack = useCallback(() => {
        if (attackLock.current || hitLock.current || deadRef.current) return
        attackLock.current = true
        const next = (attackIndexRef.current + 1) % attacks.length
        attackIndexRef.current = next
        setCurrentAttack(attacks[next])
        setAction(crouchRef.current ? "crouchAttack" : "attack")

        setTimeout(() => {
            fight()
            const dir = directionRef.current
            const px = playerXRef.current
            const sw = playerStats.sword
            const rR = 120 + sw * 15
            const rL = 200 + sw * 15
            const killed: any[] = []

            const surviving = zombiesRef.current.map(zm => {
                const dist = zm.x - px
                const hit = (dir === "right" && dist > 0 && dist < rR) || (dir === "left" && dist < 0 && dist > -rL)
                return hit ? { ...zm, hp: zm.hp - 1 } : zm
            }).filter(zm => {
                if (zm.hp <= 0) {
                    const alt = Math.random() > 0.5
                    const sprite = zm.attackDirection === "right"
                        ? alt ? zDeathR1 : zDeathR
                        : alt ? zDeathL1 : zDeathL
                    const reward = zm.isStrong ? 3 + sw : 1 + sw
                    killed.push({ id: zm.id, x: zm.x, sprite, reward })
                    return false
                }
                return true
            })

            zombiesRef.current = surviving
            setZombies([...surviving])

            if (killed.length > 0) {
                comboRef.current += killed.length
                setCombo(comboRef.current)
                if (comboTimerRef.current) clearTimeout(comboTimerRef.current)
                comboTimerRef.current = setTimeout(() => { comboRef.current = 0; setCombo(0) }, 3000)

                killed.forEach(zm => {
                    spawnParticles(zm.x)
                    const dz: DeadZombie = { id: zm.id, x: zm.x, sprite: zm.sprite, opacity: 1 }
                    setDeadZombies(prev => [...prev, dz])
                    setTimeout(() => {
                        const start = Date.now()
                        const fiv = setInterval(() => {
                            const p = Math.min((Date.now() - start) / 800, 1)
                            setDeadZombies(prev => prev.map(d => d.id === zm.id ? { ...d, opacity: 1 - p } : d))
                            if (p >= 1) { clearInterval(fiv); setDeadZombies(prev => prev.filter(d => d.id !== zm.id)) }
                        }, 30)
                    }, ZOMBIE_DEATH_DURATION)
                    onKill(zm.reward)
                    setKillCount(k => k + 1)
                    addFloat(zm.x, `+${zm.reward}🪙${comboRef.current >= 3 ? ` x${comboRef.current}!` : ""}`, "#fbbf24")
                })
            }
        }, 250)

        setTimeout(() => {
            attackLock.current = false
            if (!hitLock.current && !deadRef.current) setAction(crouchRef.current ? "crouch" : "idle")
        }, 700)
    }, [fight, playerStats.sword, onKill])

    // ===== КЛАВІШІ =====
    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            const k = e.key.toLowerCase()
            keys.current[k] = true

            if ((e.key === "w" || e.key === "ArrowUp" || e.key === " ") && isGrounded.current && !deadRef.current && !crouchRef.current) {
                isGrounded.current = false
                velY.current = JUMP_FORCE
                setAction("jump")
            }

            if ((e.key === "Shift" || e.key === "s" || e.key === "ArrowDown") && isGrounded.current && !deadRef.current) {
                crouchRef.current = true
                setCrouching(true)
                if (!attackLock.current) setAction("crouch")
            }

            if (k === "j" || k === "z" || k === "x") attack()

            const isLeft = k === "a" || k === "arrowleft"
            const isRight = k === "d" || k === "arrowright"

            if (isLeft || isRight) {
                const rollDir: "left" | "right" = isLeft ? "left" : "right"

                if (!isGrounded.current) {
                    doAirRoll(rollDir)
                } else {
                    const now = Date.now()
                    const prevTime = lastKeyTime.current[k] || 0
                    if (now - prevTime < 280) {
                        doGroundRoll(rollDir)
                        lastKeyTime.current[k] = 0
                    } else {
                        lastKeyTime.current[k] = now
                    }
                }
            }
        }

        const up = (e: KeyboardEvent) => {
            keys.current[e.key.toLowerCase()] = false
            if (e.key === "Shift" || e.key === "s" || e.key === "ArrowDown") {
                crouchRef.current = false
                setCrouching(false)
                if (!attackLock.current && !hitLock.current && !groundRollLock.current) setAction("idle")
            }
        }

        window.addEventListener("keydown", down)
        window.addEventListener("keyup", up)
        return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up) }
    }, [attack, doGroundRoll, doAirRoll])

    // ===== РУХ =====
    useEffect(() => {
        const iv = setInterval(() => {
            if (deadRef.current || hitLock.current || groundRollLock.current) return

            const goLeft = keys.current["a"] || keys.current["arrowleft"]
            const goRight = keys.current["d"] || keys.current["arrowright"]

            if (goLeft && !attackLock.current && !crouchRef.current) {
                setPlayerX(x => { const nx = Math.max(30, x - 4); playerXRef.current = nx; return nx })
                setDirection("left"); directionRef.current = "left"
                if (isGrounded.current) setAction("run")
            } else if (goRight && !attackLock.current && !crouchRef.current) {
                setPlayerX(x => { const nx = Math.min(sceneWidthRef.current - 30, x + 4); playerXRef.current = nx; return nx })
                setDirection("right"); directionRef.current = "right"
                if (isGrounded.current) setAction("run")
            } else if (!attackLock.current && !hitLock.current && isGrounded.current) {
                setAction(crouchRef.current ? "crouch" : "idle")
            }
        }, 16)
        return () => clearInterval(iv)
    }, [])

    // ===== МОБІЛЬНІ ХЕЛПЕРИ =====
    const pressMobile = (key: string, state: boolean) => { keys.current[key] = state }

    const jump = () => {
        if (isGrounded.current && !deadRef.current && !crouchRef.current) {
            isGrounded.current = false
            velY.current = JUMP_FORCE
            setAction("jump")
        }
    }

    const crouch = (state: boolean) => {
        if (deadRef.current) return
        crouchRef.current = state
        setCrouching(state)
        if (!attackLock.current && !hitLock.current && !groundRollLock.current) setAction(state ? "crouch" : "idle")
    }

    const restart = () => {
        deadRef.current = false; setDead(false); setShowDeath(false)
        hpRef.current = playerStats.maxHp; setHp(playerStats.maxHp)
        setAction("idle"); setPlayerX(150); playerXRef.current = 150
        setPlayerY(0); playerYRef.current = 0
        isGrounded.current = true; velY.current = 0
        airRollActive.current = false; groundRollLock.current = false
        zombiesRef.current = []; setZombies([])
        setDeadZombies([]); setParticles([])
        comboRef.current = 0; setCombo(0); setKillCount(0)
    }

    let playerSprite = idle
    switch (action) {
        case "attack":
        case "attackN":
            playerSprite = currentAttack; break
        case "run":
            playerSprite = runGif; break
        case "jump":
            playerSprite = jumpGif; break
        case "airRoll":
            playerSprite = rollGif; break
        case "fall":
            playerSprite = fallGif; break
        case "groundRoll":
            playerSprite = rollGif; break
        case "crouch":
            playerSprite = crouchGif; break
        case "crouchAttack":
            playerSprite = crouchAttackGif; break
        case "enemyHit":
            playerSprite = hitGif; break
        case "death":
            playerSprite = deathGif; break
    }

    return (
        <>
            {/* ===== ІГРОВА СЦЕНА — займає весь flex-простір батька ===== */}
            <div
                ref={sceneRef}
                className="relative w-full flex-1 min-h-0 rounded-xl overflow-hidden"
                style={{ minHeight: 0 }}
                onMouseDown={e => { if (e.button === 0) attack() }}
            >
                <div className="absolute inset-0" style={{
                    backgroundImage: `url(${bg})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center 20%",
                }} />
                <div className="absolute bottom-0 left-0 right-0 h-10"
                    style={{ background: "linear-gradient(transparent,rgba(0,0,0,0.6))" }} />

                {/* HP + Броня */}
                <div className="absolute top-2 left-2 z-50 flex flex-col gap-1 pointer-events-none">
                    <div className="flex items-center gap-1 bg-black/60 px-2 py-1 rounded-lg">
                        <span className="text-xs text-gray-300 mr-1">HP</span>
                        {Array.from({ length: playerStats.maxHp }).map((_, i) => (
                            <div key={i} className="w-3 h-3 rounded-sm border border-red-900"
                                style={{ background: i < hp ? "#ef4444" : "#1f1f1f" }} />
                        ))}
                    </div>
                    {playerStats.armor > 0 && (
                        <div className="flex items-center gap-1 bg-black/60 px-2 py-1 rounded-lg">
                            <span className="text-xs text-gray-300 mr-1">🛡</span>
                            {Array.from({ length: playerStats.armor }).map((_, i) => (
                                <div key={i} className="w-3 h-3 rounded-sm border border-blue-900" style={{ background: "#3b82f6" }} />
                            ))}
                        </div>
                    )}
                </div>

                {/* Вбивства + Комбо */}
                <div className="absolute top-2 right-2 z-50 flex flex-col items-end gap-1 pointer-events-none">
                    <div className="bg-black/60 px-2 py-1 rounded-lg text-xs text-gray-300">💀 {killCount}</div>
                    {combo >= 2 && (
                        <div className="px-2 py-1 rounded-lg text-xs font-bold animate-pulse"
                            style={{
                                background: combo >= 5 ? "rgba(220,38,38,0.85)" : "rgba(202,138,4,0.85)",
                                color: "#fff",
                                border: `1px solid ${combo >= 5 ? "#f87171" : "#fbbf24"}`
                            }}>
                            {combo >= 10 ? "🔥 MEGA " : combo >= 5 ? "⚡ COMBO " : "✨ "}x{combo}
                        </div>
                    )}
                </div>

                {/* Частинки крові */}
                {particles.map(p => (
                    <div key={p.id} style={{
                        position: "absolute", left: p.x,
                        bottom: GROUND + Math.max(0, 260 - p.y),
                        width: 4, height: 4, borderRadius: "50%",
                        background: p.color, opacity: p.life / p.maxLife,
                        pointerEvents: "none", zIndex: 25, transform: "translateX(-50%)",
                    }} />
                ))}

                {/* Плаваючі тексти */}
                {floatingTexts.map((ft: any) => {
                    const age = Date.now() - ft.born
                    return (
                        <div key={ft.id} style={{
                            position: "absolute", left: ft.x,
                            bottom: GROUND + 80 + (age / 1500) * 40,
                            transform: "translateX(-50%)",
                            color: ft.color, fontSize: "12px", fontWeight: "bold",
                            pointerEvents: "none", zIndex: 40,
                            textShadow: "0 1px 3px rgba(0,0,0,0.9)",
                            opacity: Math.max(0, 1 - age / 1500),
                        }}>{ft.text}</div>
                    )
                })}

                {/* Мертві зомбі */}
                {deadZombies.map(dz => (
                    <div key={dz.id} style={{
                        position: "absolute", left: dz.x, bottom: GROUND,
                        display: "flex", alignItems: "flex-end",
                        transform: "translateX(-50%)",
                        opacity: dz.opacity,
                        pointerEvents: "none", zIndex: 18,
                    }}>
                        <img
                            src={`${dz.sprite}?uid=${dz.id}`}
                            className="h-24 object-contain"
                            style={{ imageRendering: "pixelated" }}
                        />
                    </div>
                ))}

                {/* Гравець */}
                <img
                    src={playerSprite}
                    style={{
                        position: "absolute",
                        left: playerX,
                        bottom: GROUND + playerY,
                        height: "250px",
                        zIndex: 20,
                        transform: `translateX(-50%)${direction === "left" ? " scaleX(-1)" : ""}`,
                        cursor: "crosshair",
                        imageRendering: "pixelated",
                        userSelect: "none",
                    }}
                />

                {/* Живі зомбі */}
                {zombies.map(z => {
                    let sprite = z.direction === "right" ? zWalkR : zWalkL
                    if (z.state === "attack") {
                        sprite = z.attackDirection === "right"
                            ? z.attackType === "a1" ? zAttackR : zAttackR1
                            : z.attackType === "a1" ? zAttackL : zAttackL1
                    }
                    return (
                        <div key={z.id} style={{
                            position: "absolute", left: z.x, bottom: GROUND, zIndex: 20,
                            transform: "translateX(-50%)",
                            display: "flex", flexDirection: "column", alignItems: "center",
                        }}>
                            <div className="flex gap-0.5 mb-0.5">
                                {Array.from({ length: z.maxHp }).map((_: unknown, i: number) => (
                                    <div key={i} className="w-2 h-2 rounded-sm"
                                        style={{ background: i < z.hp ? "#ef4444" : "#333" }} />
                                ))}
                            </div>
                            <img key={`${z.id}_${z.state}`} src={sprite} className="h-20 object-contain"
                                style={{ imageRendering: "pixelated" }} />
                        </div>
                    )
                })}

                {/* Підказка */}
                {killCount === 0 && !dead && (
                    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none text-center">
                        <div className="bg-black/70 px-3 py-1 rounded-lg text-xs text-gray-400 whitespace-nowrap">
                            A/D — рух &nbsp;·&nbsp; 2×A/D — кувирок &nbsp;·&nbsp; стрибок + ←/→ — кувирок в повітрі &nbsp;·&nbsp; ЛКМ / J — атака
                        </div>
                    </div>
                )}

                {/* Смерть */}
                {showDeath && (
                    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center"
                        style={{ background: "rgba(0,0,0,0.82)" }}>
                        <p className="text-red-500 text-3xl font-bold mb-1" style={{ fontFamily: "serif" }}>💀 Ви загинули</p>
                        <p className="text-gray-400 text-sm mb-1">Вбито зомбі: {killCount}</p>
                        <p className="text-gray-500 text-xs mb-4">Монети, броня та серця збережені</p>
                        <button onClick={restart}
                            className="px-6 py-2 rounded-lg text-white font-bold"
                            style={{ background: "linear-gradient(135deg,#7f1d1d,#991b1b)", border: "1px solid #ef4444" }}>
                            ⚔️ Почати знову
                        </button>
                    </div>
                )}
            </div>

            {/* ===== МОБІЛЬНІ КНОПКИ ===== */}
            <div className="w-full mt-2 flex justify-between items-center px-1 flex-shrink-0">
                <div className="flex gap-2">
                    <button
                        onMouseDown={() => pressMobile("a", true)} onMouseUp={() => pressMobile("a", false)}
                        onTouchStart={e => { e.preventDefault(); pressMobile("a", true) }} onTouchEnd={() => pressMobile("a", false)}
                        className="game-btn w-14 h-14 text-xl select-none">◀</button>
                    <button
                        onMouseDown={() => pressMobile("d", true)} onMouseUp={() => pressMobile("d", false)}
                        onTouchStart={e => { e.preventDefault(); pressMobile("d", true) }} onTouchEnd={() => pressMobile("d", false)}
                        className="game-btn w-14 h-14 text-xl select-none">▶</button>
                </div>
                <div className="flex gap-2">
                    <button
                        onMouseDown={() => crouch(true)} onMouseUp={() => crouch(false)}
                        onTouchStart={e => { e.preventDefault(); crouch(true) }} onTouchEnd={() => crouch(false)}
                        className="game-btn w-14 h-14 text-lg select-none" title="Shift — присісти">🦵</button>
                    <button
                        onClick={() => doGroundRoll(directionRef.current)}
                        className="game-btn w-14 h-14 text-lg select-none" title="Кувирок по землі">💨</button>
                    <button onClick={jump}
                        className="game-btn w-14 h-14 text-xl select-none" title="W / ↑ — стрибок">↑</button>
                    <button onClick={attack}
                        className="pvp-btn w-14 h-14 text-xl select-none" title="ЛКМ / J — атака">⚔️</button>
                </div>
            </div>
        </>
    )
}