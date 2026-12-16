# GitHub Pages + Google Play seadistus (`butch4u.github.io`)

See kaust sisaldab juurdomeeni (`https://butch4u.github.io/`) faile, mida Google Play ja AdMob nõuavad **mõlema rakenduse** (**Club Legacy** ja **Play2StudyLanguage**) kinnitamiseks.

Android Digital Asset Links (`.well-known/assetlinks.json`) ja `app-ads.txt` peavad alati asuma **juurdomeenis** (`Butch4U/Butch4U.github.io`), mitte alamkaustas.

---

## 1. Avalda Club Legacy GitHub Pagesis (`https://butch4u.github.io/ClubLegacy/`)

1. Sünkrooni/tõuka see `ClubLegacy` repo muudatused GitHubi (`main` haru).
2. Ava GitHubis `Butch4U/ClubLegacy` -> **Settings** -> **Pages**.
3. Vali **Build and deployment -> Source: GitHub Actions**.
4. Workflow (`.github/workflows/deploy-pages.yml`) ehitab ja avaldab mängu automaatselt aadressile:
   `https://butch4u.github.io/ClubLegacy/`

## 2. Lisa juurfailid `Butch4U/Butch4U.github.io` reposse

Kopeeri sellest kaustast `Butch4U/Butch4U.github.io` juurkausta järgmised failid:

- `.nojekyll` (kohustuslik, et GitHub Pages ei peidaks `.well-known/` kausta!)
- `app-ads.txt`
- `ads.txt`
- `.well-known/assetlinks.json`

### Mõlema äpi (Club Legacy + Play2StudyLanguage) kinnitamine samas `assetlinks.json` failis

Fail `.well-known/assetlinks.json` sisaldab juba **Club Legacy** (`club.legacy1.aab`) valmis kirjet.
Kui lisad Google Playsse ka **Play2StudyLanguage**, võta aluseks `.well-known/assetlinks-both-apps-example.json` ja asenda seal:
- `REPLACE_WITH_PLAY2STUDY_PACKAGE_NAME` -> Play2StudyLanguage Android package name
- `REPLACE_WITH_PLAY2STUDY_GOOGLE_PLAY_APP_SIGNING_SHA256` -> Google Play Console -> **Setup -> App signing -> SHA-256 certificate fingerprint**

Seejärel kontrolli brauseris, et kõik tagastaksid `200 OK` (ilma ümbersuunamiseta):
- `https://butch4u.github.io/.well-known/assetlinks.json`
- `https://butch4u.github.io/app-ads.txt`
- `https://butch4u.github.io/ClubLegacy/`
- `https://butch4u.github.io/play2studylanguage/`

## 3. Luba Google sisselogimine Firebase'is

1. Ava **Firebase Console** -> **Authentication** -> **Settings** -> **Authorized domains**.
2. Lisa domeen: `butch4u.github.io`

## 4. Google Play Console (Deep Links & TWA / AAB)

- **Club Legacy** veebiaadress (Developer website & TWA host): `https://butch4u.github.io/ClubLegacy/`
  (Fail `public/twa-manifest.json` on sellele aadressile juba uuendatud.)
- **Play2StudyLanguage** veebiaadress: `https://butch4u.github.io/play2studylanguage/`
- Ära kasuta Google Play AAB-s AI Studio eelvaate linki (`ais-pre-...run.app`), sest see suunab robotid sisselogimisele ja ei läbi domeeni kinnitamist.
- Pärast `assetlinks.json` lisamist vajuta Play Console -> **Deep links** lehel **Refresh / Verify**.
