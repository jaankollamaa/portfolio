# Rhaelyxs — Personal Portfolio

The personal portfolio of **Jaan Kollamaa**: technical support specialist, software development student and technology enthusiast.

🌐 **Live website:** [rhaelyxs.dev](https://rhaelyxs.dev)  
💻 **GitHub:** [github.com/jaankollamaa](https://github.com/jaankollamaa)  
🔗 **LinkedIn:** [linkedin.com/in/jaan-kollamaa](https://www.linkedin.com/in/jaan-kollamaa/)

## SQL-mäng „The Aurora Files“

**Mäng:** [https://rhaelyxs.dev/aurora-files/](https://rhaelyxs.dev/aurora-files/)

Mängija on muuseumi uurija, kes peab leidma kadunud meteoriidi Aurora Star ja selle taga olevad inimesed. Mäng on inglise keeles.

### Mängujuhend

1. Vali avalehel juhtum. Neli juhtumit avanevad järjest: järgmine avaneb, kui eelmine on lahendatud.
2. Loe ülesannet. Seal on kirjas eesmärk, vajalikud tabelid, veerud, nende seosed ja SQL-i võimalused, mida tuleb kasutada.
3. Kirjuta päring ja käivita see nupuga **Run query** või klahvidega Ctrl + Enter.
4. Õige tulemus või andmemuudatus avab vihje ja järgmise ülesande. Vea korral saad tagasisidet ja võid uuesti proovida.
5. Mäng on läbi, kui kõik neli juhtumit on suletud (**4 / 4 cases closed**).

- **Autocomplete** lülitub sisse ja välja klahvidega **Ctrl + Space** (või nupuga). Soovituse võtab vastu **Tab**, teise saab valida nooleklahvidega.
- **Reset data** taastab andmed praeguse ülesande algseisu.
- **Reset game** kustutab kogu edenemise ja alustab otsast.

### Andmebaasisüsteem

SQLite 3.45.2, mis töötab brauseris [sql.js](https://sql.js.org) 1.12.0 abil. Iga mängija andmebaas on tema enda brauseris.

### Kohustuslikud SQL-i võimalused

Tähis „2.4“ tähendab juhtumi 2 ülesannet 4.

| Nr | Võimalus | Ülesanded |
| --- | --- | --- |
| 1 | SELECT | 1.1 ja kõik teised päringuülesanded |
| 2 | FROM | 1.1 ja kõik teised päringuülesanded |
| 3 | DISTINCT | 3.2, 4.1 |
| 4 | WHERE | 1.1, 1.2, 3.1 |
| 5 | Võrdlused | 1.2, 1.3, 2.1, 4.8 |
| 6 | AND | 1.3, 1.5, 4.2 |
| 7 | OR | 3.1, 4.4 |
| 8 | IN | 1.4, 2.2, 4.2 |
| 9 | LIKE | 1.1, 1.5, 3.3, 4.2 |
| 10 | ORDER BY | 1.3, 2.2, 2.4, 4.6 |
| 11 | LIMIT | 2.2, 2.4, 4.6 |
| 12 | INNER JOIN | 2.2, 2.5, 4.6 |
| 13 | COUNT | 2.2, 4.8 |
| 14 | SUM | 2.4, 3.5, 4.6 |
| 15 | GROUP BY | 2.2, 2.4, 4.6 |
| 16 | INSERT | 1.6, 2.6, 3.6, 4.3, 4.9 |
| 17 | UPDATE | 3.4, 4.5 |
| 18 | DELETE | 3.3, 4.7 |

Juhtum 4 kasutab üksi kõiki 18 võimalust.

## What's on the site

| Section | Contents |
| --- | --- |
| **Header** | Rhaelyxs brand and a link to The Aurora Files, plus a dark/light theme switch |
| **Hero** | Intro with a rotating "I'm into…" line |
| **About** | Background in technical support and a hands-on approach to learning |
| **Experience** | Senior Technical Support Specialist at Cleveron AS (Jul 2022 – present, with the running duration) |
| **Development journey** | Studying software development and exploring practical solutions with technology |
| **Projects** | [HomeFix](https://github.com/jaankollamaa/homefix) and [SubTrack](https://github.com/jaankollamaa/subtrack), both in progress |
| **Outside the screen** | Music, video games and technology |
| **Connect** | LinkedIn and GitHub |

## Games

The site hosts four SQL games you can play in the browser. The Aurora Files has its own page at `aurora-files/`; the other three are in the `games/` section.

- **SQL Noir** — detective cases solved with queries
- **SQL Murder Mystery** — the classic SQL mystery from Knight Lab
- **SQL Island** — an adventure game that teaches SQL
- **The Aurora Files** — an original mystery made for this site

SQL Noir is a Node.js app and SQL Island is a PHP app, so the games need a server and don't work on GitHub Pages. To install or update them on the Ubuntu server, run this from a clone of this repository:

```bash
sudo bash deploy/deploy-games.sh
```

## Tech

Plain HTML, CSS and JavaScript, with no build step and no framework.

## Project layout

```
index.html, styles.css, script.js   the portfolio
aurora-files/                       The Aurora Files
games/                              games hub and the other hosted games
deploy/                             server install and update scripts
```

Made by [Jaan Kollamaa](https://github.com/jaankollamaa).
