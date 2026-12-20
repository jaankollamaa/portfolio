# Rhaelyxs — Personal Portfolio

The personal portfolio of **Jaan Kollamaa**: technical support specialist, software development student and technology enthusiast.

🌐 **Live website:** [rhaelyxs.dev](https://rhaelyxs.dev)  
💻 **GitHub:** [github.com/jaankollamaa](https://github.com/jaankollamaa)  
🔗 **LinkedIn:** [linkedin.com/in/jaan-kollamaa](https://www.linkedin.com/in/jaan-kollamaa/)

## What's on the site

| Section | Contents |
| --- | --- |
| **Header** | Rhaelyxs brand and a Games link to The Aurora Files, plus a dark/light theme switch |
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
