// Case files for The Aurora Files. The databases are in cases/*.sql.
// The endings (sealed.json) are encrypted with the correct answer, so they
// can only be read by solving the case.
export const CASES = [
  {
    id: "basic",
    level: "Basic",
    number: "Case 01",
    title: "The Missing Meteorite",
    teaser: "The Aurora Star vanished from a locked display case overnight. No broken glass, no forced doors.",
    skills: ["SELECT", "WHERE", "LIKE", "BETWEEN", "ORDER BY"],
    db: "cases/basic.sql",
    brief: [
      "It is Saturday morning, 14 March 2026, at the Aurora Museum of Natural History. The cleaning crew has just reported that the museum's most famous object, the Aurora Star meteorite, is gone.",
      "The director wants the thief's name before the press finds out. You have read access to the museum's records: staff list, incident reports, witness statements, key-card logs and the staff car park log.",
    ],
    objectives: [
      "Find the incident report about the missing meteorite.",
      "Work out which key cards were used at the door the thief escaped through.",
      "Find out who those key cards belong to.",
      "Read what the witnesses said and check their stories against the logs.",
      "Name the thief.",
    ],
    hints: [
      "Start with the incident reports. Try: SELECT * FROM incident_reports WHERE location LIKE '%Meteorite%';",
      "The report says the thief probably left through the East Service Door. Look in badge_swipes for that door on the night of the theft, for example between '2026-03-14 01:00' and '2026-03-14 02:00'.",
      "Each swipe has a badge_id. The staff table tells you who owns each badge: SELECT * FROM staff WHERE badge_id IN ('...', '...');",
      "The witness_statements table has an incident_id. Read every statement for the meteorite incident.",
      "The night guard remembered part of a number plate. Search parking_log with LIKE '%77' and check which car left the car park that night.",
    ],
    answerLabel: "Who stole the Aurora Star? (full name)",
  },
  {
    id: "advanced",
    level: "Advanced",
    number: "Case 02",
    title: "The Forged Collection",
    teaser: "Six paintings sold at auction turned out to be fakes. Someone organised it, and someone paid for silence.",
    skills: ["JOIN", "GROUP BY", "HAVING", "Subqueries", "Date functions"],
    db: "cases/advanced.sql",
    brief: [
      "In February 2026 the Aurora Museum sent twenty paintings bought at recent auctions to Northlight Laboratory for routine testing. Six of them came back as forgeries, even though every one had been certified as authentic before it was sold.",
      "Fakes this good need an expert to vouch for them, and experts like that do not work for free. Follow the certificates and then follow the money. Your target is not the forger or the seller: find the mastermind who paid for the whole operation.",
    ],
    objectives: [
      "Identify the six forged artworks.",
      "Find the appraiser who certified all of them as authentic.",
      "Find that appraiser's bank account.",
      "Find who paid the appraiser shortly after each forged painting was sold.",
      "Trace that payer to a real person and name the mastermind.",
    ],
    hints: [
      "Northlight Laboratory's results are in appraisals. Which artworks got the verdict 'forgery'?",
      "Count, per appraiser, how many of the forged artworks they called 'authentic'. Use a subquery for the forged IDs, then GROUP BY appraiser_id with HAVING. Join people to see the names.",
      "accounts links account numbers to their owners. owner_type tells you whether owner_id points to people or companies.",
      "Join bank_transfers with auction_lots so that each transfer into the appraiser's account is matched with forged sales in the 7 days before it: transfer_date BETWEEN auction_date AND date(auction_date, '+7 days'). Then count matched sales per sender.",
      "One account paid after every single forged sale, and it belongs to a company. companies.registered_owner_id points to the person behind it.",
    ],
    answerLabel: "Who is the mastermind? (full name)",
  },
];
