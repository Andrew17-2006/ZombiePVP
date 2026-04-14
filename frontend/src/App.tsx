import { useEffect, useState } from "react"
import GameScene from "./components/GameScene"

const API = "http://localhost:3000"
const telegram_id = "123"
const username = "Player"

const ARMOR_PRICES = [50, 100, 180, 300, 500, 800, 1200, 1800, 2500, 3500]
const HP_PRICES = [30, 80, 150, 280, 450]
const SWORD_PRICES = [100, 250, 500]

type Tab = "game" | "shop" | "leaderboard"

function App() {
    const [player, setPlayer] = useState<any>(null)
    const [message, setMessage] = useState("")
    const [leaderboard, setLeaderboard] = useState<any[]>([])
    const [tab, setTab] = useState<Tab>("game")
    const [cooldown, setCooldown] = useState(0)
    const [armor, setArmor] = useState(0)
    const [extraHp, setExtraHp] = useState(0)
    const [sword, setSword] = useState(0)
    // Загальна кількість вбивств для лідерборду
    const [totalKills, setTotalKills] = useState(0)

    const maxHp = 10 + extraHp * 5

    useEffect(() => {
        fetch(API + "/player", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ telegram_id, username })
        }).then(r => r.json()).then(data => {
            setPlayer(data)
            // Якщо сервер повертає total_kills — підхоплюємо
            if (data.total_kills != null) setTotalKills(data.total_kills)
        })
    }, [])

    const fight = async () => {
        if (cooldown > 0) return
        setCooldown(0.5)
        const res = await fetch(API + "/fight", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ telegram_id })
        })
        const data = await res.json()
        if (!data.error) setPlayer((p: any) => ({ ...p, coins: data.total }))
        let time = 0.5
        const iv = setInterval(() => {
            time -= 0.1; setCooldown(Number(time.toFixed(1)))
            if (time <= 0) { setCooldown(0); clearInterval(iv) }
        }, 100)
    }

    const onKill = (reward: number) => {
        setPlayer((p: any) => p ? { ...p, coins: (p.coins || 0) + reward } : p)
        // Збільшуємо загальний лічильник вбивств
        setTotalKills(k => {
            const next = k + 1
            // Відправляємо на сервер (fire-and-forget)
            fetch(API + "/kill", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ telegram_id, kills: next })
            }).catch(() => {})
            return next
        })
        setMessage(`+${reward} 🪙`)
        setTimeout(() => setMessage(""), 1500)
    }

    const showMsg = (text: string) => {
        setMessage(text)
        setTimeout(() => setMessage(""), 2000)
    }

    const buyArmor = () => {
        if (armor >= 10) return showMsg("Максимальна броня!")
        const price = ARMOR_PRICES[armor]
        if ((player?.coins || 0) < price) return showMsg("❌ Мало монет")
        setPlayer((p: any) => ({ ...p, coins: p.coins - price }))
        setArmor(a => a + 1)
        showMsg("🛡 Броню покращено!")
    }

    const buyHp = () => {
        if (extraHp >= 1) return showMsg("Максимум серць!")
        const price = HP_PRICES[extraHp]
        if ((player?.coins || 0) < price) return showMsg("❌ Мало монет")
        setPlayer((p: any) => ({ ...p, coins: p.coins - price }))
        setExtraHp(h => h + 1)
        showMsg("❤️ +5 серць!")
    }

    const buySword = () => {
        if (sword >= 3) return showMsg("Максимальний меч!")
        const price = SWORD_PRICES[sword]
        if ((player?.coins || 0) < price) return showMsg("❌ Мало монет")
        setPlayer((p: any) => ({ ...p, coins: p.coins - price }))
        setSword(s => s + 1)
        showMsg("⚔️ Меч покращено!")
    }

    const loadLeaderboard = async () => {
        const res = await fetch(API + "/leaderboard")
        setLeaderboard(await res.json())
    }

    if (!player) return (
        <div className="fixed inset-0 bg-black flex items-center justify-center">
            <div className="text-white text-xl animate-pulse">⚔️ Завантаження...</div>
        </div>
    )

    const swordNames = ["Іржавий меч", "Срібний меч", "Темний клинок", "Меч Рока"]
    const armorNames = ["Без броні", "Шкіряна", "Кільчуга", "Латна", "Темна", "Рунічна", "Драконяча", "Диявольська", "Безсмертя", "Господня", "Абсолютна"]

    return (
        /*
         * Весь екран: flex-col, 100dvh.
         * Header — flex-shrink-0 (фіксована висота).
         * Контент (flex-1 min-h-0) — займає весь простір між хедером та bottom nav.
         * Вкладка гри: flex-col flex-1 min-h-0 → GameScene розтягується на весь простір.
         * Bottom nav — flex-shrink-0.
         */
        <div
            className="flex flex-col text-white"
            style={{
                height: "100dvh",
                background: "linear-gradient(180deg,#0a0a0f 0%,#1a0a0a 50%,#0a0f0a 100%)",
                overflow: "hidden",
            }}
        >
            {/* ── HEADER ── */}
            <div className="flex-shrink-0 px-4 pt-3 pb-2 flex items-center justify-between"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-center gap-2">
                    <span className="text-xl">🏰</span>
                    <span className="font-bold tracking-wider" style={{ color: "#c9a84c", fontSize: "16px" }}>ZOMBIE ARENA</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 px-2 py-1 rounded-lg"
                        style={{ background: "rgba(201,168,76,0.15)", border: "1px solid rgba(201,168,76,0.3)" }}>
                        <span style={{ fontSize: "14px" }}>🪙</span>
                        <span className="font-bold text-yellow-300" style={{ fontSize: "14px" }}>{player.coins}</span>
                    </div>
                    {/* Показуємо загальну кількість вбивств замість рейтингу */}
                    <div className="flex items-center gap-1 px-2 py-1 rounded-lg"
                        style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}>
                        <span style={{ fontSize: "14px" }}>💀</span>
                        <span className="text-gray-300" style={{ fontSize: "14px" }}>{totalKills}</span>
                    </div>
                </div>
            </div>

            {/* ── ВМІСТ ── */}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">

                {/* == ВКЛАДКА: ГРА == */}
                {tab === "game" && (
                    /*
                     * flex-1 min-h-0 flex flex-col — контейнер займає весь вільний простір.
                     * GameScene всередині отримує flex-1 + className="...flex-1 min-h-0..."
                     * і розтягується на максимум, залишаючи місце тільки для мобільних кнопок.
                     */
                    <div className="flex-1 min-h-0 flex flex-col px-2 pt-2 pb-1 overflow-hidden">
                        <GameScene
                            fight={fight}
                            playerStats={{ armor, maxHp, sword }}
                            onDeath={() => { }}
                            onKill={onKill}
                        />
                    </div>
                )}

                {/* == ВКЛАДКА: МАГАЗИН == */}
                {tab === "shop" && (
                    <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-4">
                        <h2 className="text-center font-bold text-xl mb-4" style={{ color: "#c9a84c" }}>⚒ Кузня</h2>

                        {/* Броня */}
                        <div className="mb-3 p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <p className="font-bold">🛡 Броня</p>
                                    <p className="text-xs text-gray-400 mb-1">{armorNames[armor]} → {armorNames[Math.min(armor + 1, 10)]}</p>
                                    <div className="flex gap-1 flex-wrap max-w-[180px]">
                                        {Array.from({ length: 10 }).map((_, i) => (
                                            <div key={i} className="w-4 h-4 rounded-sm border border-blue-900"
                                                style={{ background: i < armor ? "#3b82f6" : "#1f1f1f" }} />
                                        ))}
                                    </div>
                                </div>
                                <button onClick={buyArmor} disabled={armor >= 10}
                                    className="px-4 py-2 rounded-lg font-bold text-sm disabled:opacity-40 flex-shrink-0"
                                    style={{ background: armor >= 10 ? "#333" : "linear-gradient(135deg,#1d4ed8,#3b82f6)", border: "1px solid #60a5fa" }}>
                                    {armor >= 10 ? "MAX" : `${ARMOR_PRICES[armor]} 🪙`}
                                </button>
                            </div>
                        </div>

                        {/* HP */}
                        <div className="mb-3 p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-bold">❤️ Серця</p>
                                    <p className="text-xs text-gray-400 mb-1">{maxHp} → {extraHp < 1 ? maxHp + 5 : maxHp} макс</p>
                                    <div className="flex gap-1 flex-wrap max-w-[180px]">
                                        {Array.from({ length: maxHp }).map((_, i) => (
                                            <div key={i} className="w-3 h-3 rounded-sm" style={{ background: "#ef4444" }} />
                                        ))}
                                    </div>
                                </div>
                                <button onClick={buyHp} disabled={extraHp >= 1}
                                    className="px-4 py-2 rounded-lg font-bold text-sm disabled:opacity-40 flex-shrink-0"
                                    style={{ background: extraHp >= 1 ? "#333" : "linear-gradient(135deg,#991b1b,#ef4444)", border: "1px solid #f87171" }}>
                                    {extraHp >= 1 ? "MAX" : `${HP_PRICES[extraHp]} 🪙`}
                                </button>
                            </div>
                        </div>

                        {/* Меч */}
                        <div className="mb-3 p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-bold">⚔️ Меч</p>
                                    <p className="text-xs text-gray-400 mb-1">{swordNames[sword]} {sword < 3 ? `→ ${swordNames[sword + 1]}` : "(MAX)"}</p>
                                    <div className="flex gap-1">
                                        {Array.from({ length: 3 }).map((_, i) => (
                                            <div key={i} className="w-6 h-6 rounded-sm border border-yellow-900 flex items-center justify-center text-xs"
                                                style={{ background: i < sword ? "linear-gradient(135deg,#92400e,#f59e0b)" : "#1f1f1f" }}>
                                                {i < sword ? "⚔" : ""}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <button onClick={buySword} disabled={sword >= 3}
                                    className="px-4 py-2 rounded-lg font-bold text-sm disabled:opacity-40 flex-shrink-0"
                                    style={{ background: sword >= 3 ? "#333" : "linear-gradient(135deg,#92400e,#f59e0b)", border: "1px solid #fbbf24" }}>
                                    {sword >= 3 ? "MAX" : `${SWORD_PRICES[sword]} 🪙`}
                                </button>
                            </div>
                        </div>

                        {message && <p className="text-center text-yellow-400 mt-2">{message}</p>}
                    </div>
                )}

                {/* == ВКЛАДКА: ТАБЛИЦЯ ЛІДЕРІВ == */}
                {tab === "leaderboard" && (
                    <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-4">
                        <h2 className="text-center font-bold text-xl mb-4" style={{ color: "#c9a84c" }}>🏆 Таблиця лідерів</h2>
                        <button onClick={loadLeaderboard}
                            className="w-full py-2 rounded-lg mb-4 text-sm font-bold"
                            style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
                            🔄 Оновити
                        </button>
                        {leaderboard.map((p, i) => (
                            <div key={i} className="flex justify-between items-center px-3 py-2 mb-1 rounded-lg"
                                style={{
                                    background: i === 0 ? "rgba(201,168,76,0.15)" : "rgba(255,255,255,0.04)",
                                    border: `1px solid ${i === 0 ? "rgba(201,168,76,0.3)" : "rgba(255,255,255,0.06)"}`
                                }}>
                                <span className="text-sm">
                                    {i === 0 ? "👑" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`} {p.username}
                                </span>
                                {/* Показуємо total_kills, а не rating */}
                                <span className="text-red-400 font-bold">💀 {p.total_kills ?? p.rating}</span>
                            </div>
                        ))}
                        {leaderboard.length === 0 && (
                            <p className="text-center text-gray-500 text-sm mt-8">Натисни «Оновити» щоб завантажити</p>
                        )}
                    </div>
                )}
            </div>

            {/* ── BOTTOM NAV ── */}
            <div className="flex-shrink-0 flex"
                style={{
                    background: "rgba(10,10,15,0.97)",
                    borderTop: "1px solid rgba(255,255,255,0.08)",
                    backdropFilter: "blur(10px)",
                }}>
                {([
                    { id: "game", icon: "⚔️", label: "Арена" },
                    { id: "shop", icon: "⚒", label: "Кузня" },
                    { id: "leaderboard", icon: "🏆", label: "Топ" },
                ] as { id: Tab; icon: string; label: string }[]).map(t => (
                    <button key={t.id} onClick={() => setTab(t.id)}
                        className="flex-1 py-3 flex flex-col items-center gap-1 transition-all"
                        style={{ color: tab === t.id ? "#c9a84c" : "#6b7280" }}>
                        <span style={{ fontSize: "20px" }}>{t.icon}</span>
                        <span style={{ fontSize: "11px", fontWeight: 500 }}>{t.label}</span>
                        {tab === t.id && (
                            <div className="w-6 h-0.5 rounded-full" style={{ background: "#c9a84c" }} />
                        )}
                    </button>
                ))}
            </div>

            {/* Повідомлення (toast) */}
            {message && tab === "game" && (
                <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1 rounded-full text-sm font-bold pointer-events-none"
                    style={{ background: "rgba(0,0,0,0.75)", border: "1px solid rgba(255,255,255,0.1)", color: "#fbbf24" }}>
                    {message}
                </div>
            )}
        </div>
    )
}

export default App