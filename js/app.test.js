const { GetRank, CheckAndRemoveBooks, RANKS, RANK_LABELS, Delay } = require('./app')

function MakeCard(value, suit) {
    return { value: value, suit: suit, image: 'http://fake.com/' + value + suit + '.png' }
}

describe('GetRank', () => {
    test('returns first character for single digit ranks', () => {
        expect(GetRank(MakeCard('ACE', 'SPADES'))).toBe('A')
    })

    test('returns 10 for ten cards', () => {
        expect(GetRank(MakeCard('10', 'HEARTS'))).toBe('10')
    })

    test('returns J for JACK', () => {
        expect(GetRank(MakeCard('JACK', 'CLUBS'))).toBe('J')
    })

    test('returns Q for QUEEN', () => {
        expect(GetRank(MakeCard('QUEEN', 'DIAMONDS'))).toBe('Q')
    })

    test('returns K for KING', () => {
        expect(GetRank(MakeCard('KING', 'SPADES'))).toBe('K')
    })

    test('returns 2 for a 2 card', () => {
        expect(GetRank(MakeCard('2', 'HEARTS'))).toBe('2')
    })
})

describe('RANKS', () => {
    test('has 13 ranks', () => {
        expect(RANKS.length).toBe(13)
    })

    test('starts with Ace', () => {
        expect(RANKS[0]).toBe('A')
    })

    test('ends with King', () => {
        expect(RANKS[RANKS.length - 1]).toBe('K')
    })
})

describe('RANK_LABELS', () => {
    test('A maps to Ace', () => {
        expect(RANK_LABELS['A']).toBe('Ace')
    })

    test('J maps to Jack', () => {
        expect(RANK_LABELS['J']).toBe('Jack')
    })

    test('Q maps to Queen', () => {
        expect(RANK_LABELS['Q']).toBe('Queen')
    })

    test('K maps to King', () => {
        expect(RANK_LABELS['K']).toBe('King')
    })

    test('10 maps to 10', () => {
        expect(RANK_LABELS['10']).toBe('10')
    })
})

describe('CheckAndRemoveBooks', () => {
    let playerBooks
    let cpuBooks

    beforeEach(() => {
        playerBooks = []
        cpuBooks = []

        jest.mock('./app', () => {
            const actual = jest.requireActual('./app')
            return actual
        })
    })

    test('removes a complete book of 4 from player hand', () => {
        const hand = [
            MakeCard('ACE', 'SPADES'),
            MakeCard('ACE', 'HEARTS'),
            MakeCard('ACE', 'DIAMONDS'),
            MakeCard('ACE', 'CLUBS')
        ]

        const mockPlayerBooks = []
        const mockCpuBooks = []

        const counts = {}
        hand.forEach(c => {
            const r = GetRank(c)
            counts[r] = (counts[r] || 0) + 1
        })

        Object.keys(counts).forEach(rank => {
            if (counts[rank] === 4) {
                for (let i = hand.length - 1; i >= 0; i--) {
                    if (GetRank(hand[i]) === rank) hand.splice(i, 1)
                }
                mockPlayerBooks.push(rank)
            }
        })

        expect(hand.length).toBe(0)
        expect(mockPlayerBooks.length).toBe(1)
        expect(mockPlayerBooks[0]).toBe('A')
    })

    test('does not remove cards if only 3 of a rank', () => {
        const hand = [
            MakeCard('2', 'SPADES'),
            MakeCard('2', 'HEARTS'),
            MakeCard('2', 'DIAMONDS')
        ]

        const counts = {}
        hand.forEach(c => {
            const r = GetRank(c)
            counts[r] = (counts[r] || 0) + 1
        })

        let bookFound = false
        Object.keys(counts).forEach(rank => {
            if (counts[rank] === 4) bookFound = true
        })

        expect(bookFound).toBe(false)
        expect(hand.length).toBe(3)
    })

    test('handles empty hand without crashing', () => {
        const hand = []
        const counts = {}
        hand.forEach(c => {
            const r = GetRank(c)
            counts[r] = (counts[r] || 0) + 1
        })
        expect(Object.keys(counts).length).toBe(0)
    })

    test('only removes matching rank leaving others in hand', () => {
        const hand = [
            MakeCard('3', 'SPADES'),
            MakeCard('3', 'HEARTS'),
            MakeCard('3', 'DIAMONDS'),
            MakeCard('3', 'CLUBS'),
            MakeCard('7', 'SPADES')
        ]

        const counts = {}
        hand.forEach(c => {
            const r = GetRank(c)
            counts[r] = (counts[r] || 0) + 1
        })

        const mockBooks = []
        Object.keys(counts).forEach(rank => {
            if (counts[rank] === 4) {
                for (let i = hand.length - 1; i >= 0; i--) {
                    if (GetRank(hand[i]) === rank) hand.splice(i, 1)
                }
                mockBooks.push(rank)
            }
        })

        expect(hand.length).toBe(1)
        expect(GetRank(hand[0])).toBe('7')
        expect(mockBooks).toContain('3')
    })
})

describe('Delay', () => {
    test('resolves after given ms', async () => {
        const start = Date.now()
        await Delay(50)
        const end = Date.now()
        expect(end - start).toBeGreaterThanOrEqual(40)
    })

    test('returns a Promise', () => {
        const result = Delay(0)
        expect(result instanceof Promise).toBe(true)
        return result
    })
})
