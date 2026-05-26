const API_BASE = 'https://deckofcardsapi.com/api/deck'

const menuPage = document.getElementById('Menu-Page-Wrapper')
const loadingPage = document.getElementById('Loading-Page-Wrapper')
const gamePage = document.getElementById('Game-Page-Wrapper')
const resultPage = document.getElementById('Result-Page-Wrapper')

let deckId = null
let playerHand = []
let cpuHand = []
let playerBooks = []
let cpuBooks = []
let playerName = 'Player'
let playerTurn = true
let gameActive = false

const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']
const RANK_LABELS = {
    'A': 'Ace', '2': '2', '3': '3', '4': '4', '5': '5',
    '6': '6', '7': '7', '8': '8', '9': '9', '10': '10',
    'J': 'Jack', 'Q': 'Queen', 'K': 'King'
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('#Player-Name-Input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') StartGame()
    })
})

function ShowPage(page) {
    const pages = [menuPage, loadingPage, gamePage, resultPage]
    pages.forEach(p => {
        p.style.visibility = 'hidden'
        p.style.display = 'none'
    })
    page.style.visibility = 'visible'
    page.style.display = 'flex'
}

async function StartGame() {
    const nameInput = document.getElementById('Player-Name-Input')
    playerName = nameInput.value.trim() || 'Player'
    document.getElementById('Player-Name-Display').textContent = playerName
    document.getElementById('Player-Hand-Label').textContent = playerName + "'s Hand"
    document.getElementById('Final-Player-Name').textContent = playerName

    playerHand = []
    cpuHand = []
    playerBooks = []
    cpuBooks = []
    playerTurn = true
    gameActive = true

    ShowPage(loadingPage)

    try {
        const shuffleRes = await fetch(`${API_BASE}/new/shuffle/?deck_count=1`)
        const shuffleData = await shuffleRes.json()
        deckId = shuffleData.deck_id

        const dealRes = await fetch(`${API_BASE}/${deckId}/draw/?count=14`)
        const dealData = await dealRes.json()

        playerHand = dealData.cards.slice(0, 7)
        cpuHand = dealData.cards.slice(7, 14)

        UpdateDeckCount(shuffleData.remaining - 14)
        CheckAndRemoveBooks(playerHand, 'player')
        CheckAndRemoveBooks(cpuHand, 'cpu')
        RenderHands()
        PopulateRankSelect()
        SetMessage("Your turn — ask for a rank!")
        EnableAsk(true)

        ShowPage(gamePage)
    } catch (e) {
        SetMessage("Failed to connect to card API. Check your connection.")
        ShowPage(gamePage)
    }
}

function ResetGame() {
    playerHand = []
    cpuHand = []
    playerBooks = []
    cpuBooks = []
    playerTurn = true
    gameActive = false
    deckId = null
    StartGame()
}

function UpdateDeckCount(count) {
    document.getElementById('Deck-Count-Value').textContent = count >= 0 ? count : 0
}

async function DrawCards(count) {
    if (count <= 0) return []
    try {
        const res = await fetch(`${API_BASE}/${deckId}/draw/?count=${count}`)
        const data = await res.json()
        UpdateDeckCount(data.remaining)
        return data.cards || []
    } catch (e) {
        return []
    }
}

function GetRank(card) {
    return card.value === '10' ? '10' : card.value[0]
}

function CheckAndRemoveBooks(hand, who) {
    const counts = {}
    hand.forEach(c => {
        const r = GetRank(c)
        counts[r] = (counts[r] || 0) + 1
    })
    Object.keys(counts).forEach(rank => {
        if (counts[rank] === 4) {
            const removed = []
            for (let i = hand.length - 1; i >= 0; i--) {
                if (GetRank(hand[i]) === rank) removed.push(hand.splice(i, 1)[0])
            }
            if (who === 'player') {
                playerBooks.push(rank)
            } else {
                cpuBooks.push(rank)
            }
            UpdateScoreDisplay()
        }
    })
}

function UpdateScoreDisplay() {
    const playerEl = document.getElementById('Player-Books-Display')
    const cpuEl = document.getElementById('Cpu-Books-Display')
    if (playerEl) playerEl.textContent = playerBooks.length + ' book' + (playerBooks.length !== 1 ? 's' : '')
    if (cpuEl) cpuEl.textContent = cpuBooks.length + ' book' + (cpuBooks.length !== 1 ? 's' : '')
}

function RenderHands() {
    const cpuContainer = document.getElementById('Cpu-Hand')
    cpuContainer.innerHTML = ''
    cpuHand.forEach(() => {
        const back = document.createElement('div')
        back.className = 'cpu-card-back'
        back.textContent = '♠'
        cpuContainer.appendChild(back)
    })

    const playerContainer = document.getElementById('Player-Hand')
    playerContainer.innerHTML = ''
    playerHand.forEach(card => {
        const img = document.createElement('img')
        img.src = card.image
        img.alt = card.value + ' of ' + card.suit
        img.className = 'card-img'
        playerContainer.appendChild(img)
    })
}

function PopulateRankSelect() {
    const sel = document.getElementById('Rank-Select')
    sel.innerHTML = '<option value="">Pick a rank...</option>'
    const inHand = [...new Set(playerHand.map(c => GetRank(c)))]
    inHand.sort((a, b) => RANKS.indexOf(a) - RANKS.indexOf(b))
    inHand.forEach(rank => {
        const opt = document.createElement('option')
        opt.value = rank
        opt.textContent = RANK_LABELS[rank] || rank
        sel.appendChild(opt)
    })
}

function SetMessage(msg) {
    document.getElementById('Game-Message').textContent = msg
}

function EnableAsk(enabled) {
    const btn = document.getElementById('Ask-Btn')
    const sel = document.getElementById('Rank-Select')
    btn.disabled = !enabled
    sel.disabled = !enabled
}

async function PlayerAsk() {
    const rank = document.getElementById('Rank-Select').value
    if (!rank) {
        SetMessage("Pick a rank to ask for first!")
        return
    }
    EnableAsk(false)

    const matches = cpuHand.filter(c => GetRank(c) === rank)
    if (matches.length > 0) {
        matches.forEach(card => {
            cpuHand.splice(cpuHand.indexOf(card), 1)
            playerHand.push(card)
        })
        SetMessage(`CPU had ${matches.length} ${RANK_LABELS[rank]}(s)! You got them — ask again!`)
        CheckAndRemoveBooks(playerHand, 'player')
        RenderHands()
        PopulateRankSelect()
        UpdateScoreDisplay()
        if (CheckGameOver()) return
        await Delay(1200)
        EnableAsk(true)
        SetMessage("Nice! Ask for another rank.")
    } else {
        SetMessage(`Go Fish! Drawing a card...`)
        await Delay(800)
        const drawn = await DrawCards(1)
        if (drawn.length > 0) {
            const drawnCard = drawn[0]
            playerHand.push(drawnCard)
            const drawnRank = GetRank(drawnCard)
            CheckAndRemoveBooks(playerHand, 'player')
            RenderHands()
            PopulateRankSelect()
            UpdateScoreDisplay()
            if (CheckGameOver()) return
            if (drawnRank === rank) {
                SetMessage(`Lucky! You fished a ${RANK_LABELS[drawnRank]}! Go again.`)
                await Delay(1200)
                EnableAsk(true)
            } else {
                SetMessage(`You drew a ${RANK_LABELS[drawnRank]}. CPU's turn...`)
                await Delay(1400)
                await CpuTurn()
            }
        } else {
            SetMessage("Deck is empty! CPU's turn...")
            await Delay(1200)
            await CpuTurn()
        }
    }
}

async function CpuTurn() {
    if (!gameActive) return
    if (cpuHand.length === 0) {
        if (CheckGameOver()) return
        EnableAsk(true)
        SetMessage("CPU has no cards. Your turn!")
        return
    }

    await Delay(700)
    const cpuRanks = [...new Set(cpuHand.map(c => GetRank(c)))]
    const rank = cpuRanks[Math.floor(Math.random() * cpuRanks.length)]

    SetMessage(`CPU asks: "Do you have any ${RANK_LABELS[rank]}s?"`)
    await Delay(1200)

    const matches = playerHand.filter(c => GetRank(c) === rank)
    if (matches.length > 0) {
        matches.forEach(card => {
            playerHand.splice(playerHand.indexOf(card), 1)
            cpuHand.push(card)
        })
        SetMessage(`You gave CPU ${matches.length} ${RANK_LABELS[rank]}(s)!`)
        CheckAndRemoveBooks(cpuHand, 'cpu')
        RenderHands()
        PopulateRankSelect()
        UpdateScoreDisplay()
        if (CheckGameOver()) return
        await Delay(1300)
        await CpuTurn()
    } else {
        SetMessage(`You said "Go Fish!" CPU draws...`)
        await Delay(900)
        const drawn = await DrawCards(1)
        if (drawn.length > 0) {
            const drawnCard = drawn[0]
            cpuHand.push(drawnCard)
            const drawnRank = GetRank(drawnCard)
            CheckAndRemoveBooks(cpuHand, 'cpu')
            RenderHands()
            UpdateScoreDisplay()
            if (CheckGameOver()) return
            if (drawnRank === rank) {
                SetMessage(`CPU fished a ${RANK_LABELS[drawnRank]}! CPU goes again...`)
                await Delay(1300)
                await CpuTurn()
            } else {
                SetMessage("CPU drew a card. Your turn!")
                await Delay(900)
                PopulateRankSelect()
                EnableAsk(true)
            }
        } else {
            SetMessage("Deck empty! Your turn.")
            PopulateRankSelect()
            EnableAsk(true)
        }
    }
}

function CheckGameOver() {
    const deckEmpty = parseInt(document.getElementById('Deck-Count-Value').textContent) <= 0
    const allGone = playerHand.length === 0 && cpuHand.length === 0
    const allBooks = playerBooks.length + cpuBooks.length === 13

    if (deckEmpty && allGone || allBooks) {
        gameActive = false
        ShowResults()
        return true
    }
    if (deckEmpty) {
        if (playerHand.length === 0 && cpuHand.length === 0) {
            gameActive = false
            ShowResults()
            return true
        }
    }
    return false
}

function ShowResults() {
    const pBooks = playerBooks.length
    const cBooks = cpuBooks.length
    const badge = document.getElementById('Result-Badge')
    const table = document.getElementById('Final-Score-Table')

    document.getElementById('Final-Player-Books').textContent = pBooks + ' book' + (pBooks !== 1 ? 's' : '')
    document.getElementById('Final-Cpu-Books').textContent = cBooks + ' book' + (cBooks !== 1 ? 's' : '')

    badge.className = 'result-badge'
    if (pBooks > cBooks) {
        badge.textContent = 'VICTORY'
        badge.classList.add('victory')
    } else if (cBooks > pBooks) {
        badge.textContent = 'DEFEAT'
        badge.classList.add('defeat')
    } else {
        badge.textContent = 'DRAW'
        badge.classList.add('draw')
    }

    ShowPage(resultPage)
}

function Delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

function ReturnHome() {
    gameActive = false
    ShowPage(menuPage)
}

if (typeof module !== 'undefined') {
    module.exports = { GetRank, CheckAndRemoveBooks, RANKS, RANK_LABELS, Delay }
}
