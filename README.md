# hupoker

Heads-up (1v1) Texas Hold'em in the browser: **You vs. an easy AI**. Single-page
React app, no backend, no accounts, no real money. Chip stacks reset every time
you reload the page.

## Running it

```bash
npm install      # install dependencies
npm run dev      # start the dev server, then open the printed http://localhost URL
```

Other scripts:

```bash
npm test         # run the poker-logic unit tests (Vitest)
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

## How to play

- Both players start with **1,000 chips**. Blinds are **10 / 20** and the dealer
  button (`D`) alternates each hand.
- Use **Fold / Check / Call / Raise** to play. The raise row has a slider plus
  `−` / `+` / `Max` (all-in) buttons.
- The AI's hole cards stay face-down until showdown. The message log at the
  bottom narrates every action.
- Play continues hand after hand until someone busts, then a **Game Over**
  screen offers **Play Again**.

## The AI (intentionally easy)

The opponent looks only at its own cards, buckets its hand into
weak / medium / strong, and follows simple rules with a bit of randomness so it
isn't fully predictable (it will occasionally bluff). It does not model pot odds
or your tendencies — it's meant to be beatable.

## Project layout

```
src/
  poker/
    deck.js          # create / shuffle / deal a 52-card deck
    evaluator.js     # thin wrapper around the `pokersolver` library
    gameEngine.js    # pure game logic: blinds, betting state machine, showdown
    ai.js            # the easy AI's decision rules
    *.test.js        # Vitest unit tests for the logic above
  components/
    Card.jsx         # a single playing card (or face-down back)
    PlayerArea.jsx   # a player's name, stack, hole cards, bet
    Controls.jsx     # the fold/check/call/raise action bar
    MessageLog.jsx   # scrolling log of what happened
  App.jsx            # ties it together; drives the AI turns and hand loop
  index.css          # poker-table styling
```

All the poker rules live in `src/poker/` as pure functions with no React, so they
are unit-tested independently of the UI. `gameEngine.js` never mutates the state
you pass in — every action returns a new state object.

## Tech

- React + Vite
- [`pokersolver`](https://www.npmjs.com/package/pokersolver) for hand evaluation
- Vitest for tests
- Plain CSS
