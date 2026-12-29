# Rhaelyxs — Personal Portfolio

The personal portfolio of **Jaan Kollamaa**: technical support specialist, software development student and technology enthusiast.

🌐 **Live website:** [rhaelyxs.dev](https://rhaelyxs.dev)  
💻 **GitHub:** [github.com/jaankollamaa](https://github.com/jaankollamaa)  
🔗 **LinkedIn:** [linkedin.com/in/jaan-kollamaa](https://www.linkedin.com/in/jaan-kollamaa/)

## SQL game: The Aurora Files

**Play:** [https://rhaelyxs.dev/aurora-files/](https://rhaelyxs.dev/aurora-files/)

You are a museum investigator who has to find the missing Aurora Star meteorite and the people behind its theft.

### How to play

1. Pick a case on the start page. The four cases unlock in order: the next one opens when the previous one is solved.
2. Read the task. It shows the goal, the tables, columns and relations you need, and the SQL features to use.
3. Write a query and run it with **Run query** or Ctrl + Enter.
4. A correct result or data change reveals a clue and the next task. If it is wrong, you get feedback and can try again.
5. The game is finished when all four cases are closed (**4 / 4 cases closed**).

- **Autocomplete** is turned on and off with **Ctrl + Space** (or its button). **Tab** accepts a suggestion and the arrow keys choose another.
- **Reset data** restores the data to the start of the current task.
- **Reset game** deletes all progress and starts over.

### Database system

SQLite 3.45.2, running in the browser through [sql.js](https://sql.js.org) 1.12.0. Every player's database is in their own browser.

### Mandatory SQL features

"2.4" means task 4 of case 2.

| No. | Feature | Tasks |
| --- | --- | --- |
| 1 | SELECT | 1.1 and every other query task |
| 2 | FROM | 1.1 and every other query task |
| 3 | DISTINCT | 3.2, 4.1 |
| 4 | WHERE | 1.1, 1.2, 3.1 |
| 5 | Comparisons | 1.2, 1.3, 2.1, 4.8 |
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

Case 4 alone uses all 18 features.

## What's on the site

| Section | Contents |
| --- | --- |
| **Header** | Rhaelyxs brand and links to The Aurora Files and Other Games, plus a dark/light theme switch |
| **Hero** | Intro with a rotating "I'm into…" line |
| **About** | Background in technical support and a hands-on approach to learning |
| **Projects** | [HomeFix](https://github.com/jaankollamaa/homefix) (done), SubTrack (done, private) and a "Coming Soon" placeholder |
| **Experience** | Roles at Cleveron AS (Jul 2022 – present, with the running duration of the current one) and an internship at ATR Haldused OÜ |
| **Education** | Software developer and IT junior specialist studies at Viljandi Kutseõppekeskus |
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

The script also adjusts the installed copies of the other games (`deploy/patch-games.sh` and `deploy/sqlnoir-patch.sh`): it removes analytics, adds a link back to this site and fixes SQL Island's layout and certificate.

The server settings (page-not-found page, security headers, blocked documents and the `www` redirect) are in `deploy/apache-site.conf`; its first lines show how to install them. The deploy script also installs the HomeFix demo at `/homefix/`.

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
