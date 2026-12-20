// Case files for The Aurora Files. The databases are in cases/*.sql.
// Every task is checked against the database itself:
//   ref     a query that produces the expected result (or, with change: true,
//           a statement that produces the expected data)
//   ordered the rows must be in the same order
//   tools   SQL features the task asks the player to practise
export const CASES = [
  {
    id: "case1",
    level: "Basic",
    number: "Case 01",
    title: "The Missing Meteorite",
    teaser: "The Aurora Star vanished from a locked display case overnight. No broken glass, no forced doors.",
    db: "cases/case1.sql",
    brief: [
      "It is Saturday morning, 14 March 2026, at the Aurora Museum of Natural History. The museum's most famous object, the Aurora Star meteorite, is gone.",
      "Work through the museum's records one task at a time and put the thief's name on file before the press finds out.",
    ],
    steps: [
      {
        goal: "Find the incident report that mentions the Aurora Star. Show its id and description.",
        needs: "incident_reports (id, description)",
        tables: ["incident_reports"],
        tools: ["SELECT", "FROM", "WHERE", "LIKE"],
        ref: "SELECT id, description FROM incident_reports WHERE description LIKE '%Aurora Star%'",
        hint: "LIKE '%text%' finds rows where the text appears anywhere in the column.",
        clue: "Report no. 9: the case was opened with a staff key card at 01:42, and the thief probably left through the East Service Door.",
      },
      {
        goal: "Read the witness statements for that incident. Show who spoke and what they said.",
        needs: "witness_statements (incident_id, witness_name, statement). witness_statements.incident_id = incident_reports.id",
        tables: ["witness_statements"],
        tools: ["WHERE", "COMPARE"],
        ref: "SELECT witness_name, statement FROM witness_statements WHERE incident_id = 9",
        hint: "Use the id of the report you just found.",
        clue: "The night guard saw a grey Restoration apron at about 01:45, then a car with a number plate ending in 77.",
      },
      {
        goal: "Which key cards opened the East Service Door between 01:00 and 02:00 on 14 March? Show badge_id and swipe_time, earliest first.",
        needs: "badge_swipes (badge_id, door, swipe_time). Times are text such as '2026-03-14 01:30:00'",
        tables: ["badge_swipes"],
        tools: ["AND", "COMPARE", "ORDER BY"],
        ordered: true,
        ref: "SELECT badge_id, swipe_time FROM badge_swipes WHERE door = 'East Service Door' AND swipe_time >= '2026-03-14 01:00' AND swipe_time < '2026-03-14 02:00' ORDER BY swipe_time",
        hint: "Combine three conditions with AND: the door, swipe_time >= the start and swipe_time < the end.",
        clue: "Three cards used the door. Their badge numbers are your suspect list.",
      },
      {
        goal: "Who owns those three key cards? Show name and role.",
        needs: "staff (name, role, badge_id). staff.badge_id = badge_swipes.badge_id",
        tables: ["staff"],
        tools: ["IN"],
        ref: "SELECT name, role FROM staff WHERE badge_id IN ('B-117', 'B-342', 'B-204')",
        hint: "badge_id IN ('...', '...', '...') matches any value in the list.",
        clue: "A night guard and two conservators. Two of them work in Restoration, where the grey aprons are.",
      },
      {
        goal: "Which car with a plate ending in 77 left the car park on 14 March before 06:00? Show plate and staff_id.",
        needs: "parking_log (plate, staff_id, exit_time). parking_log.staff_id = staff.id",
        tables: ["parking_log"],
        tools: ["LIKE", "AND"],
        ref: "SELECT plate, staff_id FROM parking_log WHERE plate LIKE '%77' AND exit_time >= '2026-03-14' AND exit_time < '2026-03-14 06:00'",
        hint: "plate LIKE '%77' matches plates that end in 77. Limit exit_time from both sides.",
        clue: "Only one car fits. Look up its owner by staff id, then decide whom to accuse.",
      },
      {
        goal: "Name the thief: add one row to accusations with the suspect's full name.",
        needs: "accusations (suspect), staff (id, name)",
        tables: ["accusations"],
        tools: ["INSERT"],
        change: true,
        ref: "INSERT INTO accusations (suspect) SELECT name FROM staff WHERE id = 12",
        hint: "INSERT INTO accusations (suspect) VALUES ('First Last');",
        clue: "Case closed. Mara Lind, the conservator, hid the Aurora Star in her workshop. But she says she was only following instructions from someone who deals in forgeries...",
      },
    ],
  },
];
