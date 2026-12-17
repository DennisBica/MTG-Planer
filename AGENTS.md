# MTG-Planer – Agent Rules

## Git & Branches
- Committa aldrig direkt till `main` och kör aldrig `git push --force`.
- Skapa alltid en ny branch från uppdaterad `main` för varje GitHub Issue, t.ex. `issue-<nr>-<kort-namn>`.
- Håll varje branch fokuserad på exakt det som står i issuen — refaktorera inte orelaterad kod.

## Bygg & Verifiering
- Kör alltid `npm run build` (och relevanta tester med `npm test` om de berörs) innan du avslutar en uppgift eller skapar en PR.
- Rapportera exakt vilka kommandon du körde och deras utfall.

## Kodkvalitet & Enkelhet
- Skriv enkel, rak och lättläst kod utan onödigt fluff/AI-slop, överabstrahering eller duplicerad boilerplate.
- Återanvänd delade komponenter och hjälpfunktioner (t.ex. `src/components/ui/Modal.tsx`, `src/lib/mtg-colors.ts` och `src/lib/scryfall/route-error.ts`) istället för att kopiera samma mönster i flera filer.
- Komprimera **aldrig** bort funktionalitet och skriv inte svårlästa one-liners — tydlighet för en mänsklig läsare går alltid före kodgolf.

## App-kontext (MTG Deckbuilder på Vercel)
- Appen är en Next.js-webbapp hostad på Vercel för att söka Magic: The Gathering-kort, bygga och strukturera decks, kontrollera format-legalitet och testa builds (se `SPECIFICATION.txt`).
- Använd Scryfall API för kortdata och respektera deras API-riktlinjer (caching, rimlig request-takt och tydlig User-Agent).
- Prioritera ett snabbt och överskådligt arbetsflöde för deckbuilding på desktop samtidigt som appen förblir responsiv på mobil, och bryt inte format-/legalitetskontroller eller import/export av decklistor.
