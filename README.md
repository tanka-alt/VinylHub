# VinylHub — vinüülipoe prototüüp

**Live:** https://vinylhub-ten.vercel.app

Vinüülplaatide e-poe prototüüp: kataloog, filtrid, ostukorv ja kassa, Vinüüliklubi
liikmehinnad, kasutajakontod ning admini paneel albumite haldamiseks. Lehel on ka
AI-klienditoe assistent, mis vastab kataloogi põhjal küsimustele.

*A working prototype of a vinyl record web shop — vanilla JS front end on Supabase
(Postgres, Auth, Storage, RLS), with an AI support assistant (Gemini) in a separate repo.
The site is available in Estonian and English.*

## Tehnoloogia

| Osa | Lahendus |
| --- | --- |
| Esileht | HTML, CSS, JavaScript (ilma raamistikuta), üks leht hash-ruutingu (`#pood`, `#album/12`) vaadetega |
| Andmebaas | Supabase Postgres — tabelid `albumid`, `kogumikud`, `profiles` |
| Autentimine | Supabase Auth (e-post + parool), rollid admin / VHK liige / tavakasutaja |
| Õigused | Row Level Security: kõik loevad, ainult admin muudab (vt `supabase/`) |
| Pildid | Supabase Storage (`albumipildid`), tihendatakse enne üleslaadimist WebP-ks |
| AI-assistent | Eraldi Express + Gemini teenus: [vinylhub-agent](https://github.com/tanka-alt/vinylhub-agent) |
| Majutus | Vercel |

## Funktsioonid

- **Kataloog** — „Populaarsed" (järjestus ostukorvi lisamiste arvu järgi), „Uued tulijad",
  Vinüüliarhiiv (üle 10 aasta vanad väljalasked), žanri-, hinna- ja eripakkumiste filtrid, otsing
- **Ostukorv ja kassa** — kogused, tarnehind (tasuta alates 50 €), neljasammuline kassa;
  korv püsib `localStorage`'is
- **Vinüüliklubi** — liikmetele kuvatakse klubihinnad
- **Admini paneel** — albumite lisamine/muutmine/kustutamine, pildigalerii, „Nädala album"
  ja soovituste esiletõstmine, kohandatud kogumikud, kasutajate rollid
- **Kaks keelt** — eesti ja inglise (ET | EN lüliti päises); valik jääb meelde, esimesel
  külastusel valitakse brauseri keele järgi. Albumite kirjeldustel on eraldi ingliskeelne väli
- **Töökindlus** — kataloog salvestatakse brauserisse, nii et korduvkülastaja näeb albumeid
  kohe; Supabase'i päringul on aegumine ja korduskatsed; laadimise ajal näidatakse skeletti

## Kaustad

```
index.html          lehe märgendus (kõik vaated)
css/style.css       stiilid
css/chat.css        vestlusroboti teema
js/app.js           rakenduse loogika (marsruutimine, kataloog, ostukorv, filtrid, konto, admin)
js/chat.js          vestlusroboti käivitamine
js/i18n.js          keelevalik ja ingliskeelne sõnastik
logo-footer.svg     jaluse logo
supabase/           andmebaasi skeem ja RLS-reeglid (jooksutada Supabase'i SQL Editoris)
vercel.json         staatiliste failide vahemälu päised
```

## Kohalik käivitamine

Ehitusetappi pole — piisab mis tahes staatilisest serverist:

```
python -m http.server 5174
```

ja ava http://localhost:5174. Supabase'i URL ja avalik (*publishable*) võti on failis `js/app.js`;
see võti on mõeldud brauserisse ja kõik kirjutamisõigused on piiratud RLS-reeglitega.

Vestlusrobot kohalikult ei vasta: AI-assistent lubab päringuid ainult live-domeenilt (CORS),
nii et seda saab proovida aadressil https://vinylhub-ten.vercel.app.

*No build step — any static server works: run `python -m http.server 5174` and open
http://localhost:5174. The Supabase URL and public (publishable) key live in `js/app.js`;
that key is meant for the browser, and all write access is restricted by RLS policies.
The chat assistant does not respond locally, because the AI service only accepts requests
from the live domain (CORS) — try it at https://vinylhub-ten.vercel.app.*

## Majutus

Vercel, ühendatud selle repoga — iga push `main` harusse läheb automaatselt üles.

*Hosted on Vercel, connected to this repository — every push to `main` deploys automatically.*

## Litsents

© 2026 Tatjana Iljina. Kõik õigused kaitstud — koodi võib vaadata, kuid mitte ilma loata
kopeerida ega oma tööna kasutada. Vt [LICENSE](LICENSE).

*© 2026 Tatjana Iljina. All rights reserved — you may view the code, but not copy it or
present it as your own without permission. See [LICENSE](LICENSE).*
