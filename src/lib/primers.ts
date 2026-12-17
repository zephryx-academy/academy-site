/**
 * Beginner primers shown above an attack walkthrough: the few SQL / HTML /
 * HTTP ideas a reader needs before the steps make sense.
 *
 * Same rule as scenes.ts: every example was run for real and its result copied
 * from that run (`verified` says where). The data block below was generated
 * by running each query against a database with the lab app's schema and
 * rows, not typed by hand. Text accepts the guide inline subset.
 */
import type { Verified } from './scenes';

export type PrimerExample = {
  query: string;
  /** Value passed separately from the query text (parameterised queries). */
  param?: string;
  columns?: string[];
  rows?: string[][];
  /** Exact error the database returned, when the query fails. */
  error?: string;
  note?: string;
};
export type PrimerTerm = { term: string; meaning: string; examples: PrimerExample[] };
export type Primer = { intro: string; verified: Verified; terms: PrimerTerm[] };

function check(id: string, p: Primer): Primer {
  const bad = (m: string) => {
    throw new Error(`primer "${id}": ${m}`);
  };
  if (!p.intro.trim()) bad('missing intro.');
  const v = p.verified;
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v.date) || !v.env?.trim() || !v.method?.trim()) bad('needs a complete verified record.');
  if (p.terms.length < 1) bad('needs at least one term.');
  for (const t of p.terms) {
    if (!t.term.trim() || !t.meaning.trim()) bad('every term needs a name and a meaning.');
    for (const e of t.examples) {
      if (!e.query.trim()) bad(`"${t.term}": example without a query.`);
      const hasRows = Array.isArray(e.rows) && Array.isArray(e.columns);
      if (hasRows === !!e.error) bad(`"${t.term}": an example needs either columns+rows or an error, not both or neither.`);
    }
  }
  return p;
}

export const PRIMERS: Record<string, Primer> = {
  'sql-injection': check('sql-injection', {
  "intro": "Web apps keep their data in a database and ask it questions in a language called SQL. The attack on this page only makes sense if you know nine small ideas. Each one has a real query and the real result, run against the same tables the lab app uses. Read them once in order, then the walkthrough below will make sense.",
  "verified": {
    "date": "2026-12-17",
    "env": "SQLite 3.53.1 via Python 3.13.18 sqlite3, using the same schema and rows as public/labs/vulnlab.py (the random admin password is not shown).",
    "method": "Ran every query in this block in that database and copied the columns, rows and error messages it returned. The explanations are written by hand; the results are not."
  },
  "terms": [
    {
      "term": "Table, row, column",
      "meaning": "A database stores data in **tables**, which are grids. Each **row** is one record (one note). Each **column** is one fact about it (its id, its owner, its title). The lab app has two tables, `notes` and `users`. This is the `notes` table: six rows, four of its five columns.",
      "examples": [
        {
          "query": "SELECT id, owner, title, public FROM notes",
          "columns": [
            "id",
            "owner",
            "title",
            "public"
          ],
          "rows": [
            [
              "1",
              "1",
              "Alice groceries",
              "0"
            ],
            [
              "2",
              "1",
              "Alice public hello",
              "1"
            ],
            [
              "3",
              "2",
              "Bob private plans",
              "0"
            ],
            [
              "4",
              "2",
              "Bob public hello",
              "1"
            ],
            [
              "5",
              "3",
              "Admin runbook",
              "0"
            ],
            [
              "6",
              "3",
              "Welcome",
              "1"
            ]
          ],
          "note": "`public` is 1 for notes anyone may read and 0 for private ones."
        }
      ]
    },
    {
      "term": "Query and SELECT",
      "meaning": "A **query** is a question written in SQL that the app sends to the database. The database answers with a table of rows. `SELECT id, title` says which columns you want and `FROM notes` says which table to read.",
      "examples": [
        {
          "query": "SELECT id, title FROM notes",
          "columns": [
            "id",
            "title"
          ],
          "rows": [
            [
              "1",
              "Alice groceries"
            ],
            [
              "2",
              "Alice public hello"
            ],
            [
              "3",
              "Bob private plans"
            ],
            [
              "4",
              "Bob public hello"
            ],
            [
              "5",
              "Admin runbook"
            ],
            [
              "6",
              "Welcome"
            ]
          ]
        }
      ]
    },
    {
      "term": "WHERE",
      "meaning": "`WHERE` keeps only the rows that match a condition. Here only the public notes are kept: 3 of the 6 rows.",
      "examples": [
        {
          "query": "SELECT id, title FROM notes WHERE public=1",
          "columns": [
            "id",
            "title"
          ],
          "rows": [
            [
              "2",
              "Alice public hello"
            ],
            [
              "4",
              "Bob public hello"
            ],
            [
              "6",
              "Welcome"
            ]
          ]
        }
      ]
    },
    {
      "term": "Text in quotes, and LIKE",
      "meaning": "Text goes inside single quotes, like `'hello'`. **The quote marks tell SQL where the text starts and where it ends.** `LIKE '%hello%'` means the title contains hello somewhere (`%` stands for any characters). This is exactly the query the lab's search box runs when you search for hello.",
      "examples": [
        {
          "query": "SELECT id, title FROM notes WHERE public=1 AND title LIKE '%hello%'",
          "columns": [
            "id",
            "title"
          ],
          "rows": [
            [
              "2",
              "Alice public hello"
            ],
            [
              "4",
              "Bob public hello"
            ]
          ]
        }
      ]
    },
    {
      "term": "How the search box builds its query",
      "meaning": "The search page does not run a fixed query. It takes whatever you typed and pastes it between the quotes: `... title LIKE '%` then your text then `%'`. Type hello and you get the query above, letter for letter. **Your text becomes part of the query.** Every step of the attack comes from this one fact.",
      "examples": []
    },
    {
      "term": "Comment: two dashes",
      "meaning": "`--` makes SQL ignore everything after it on that line. In this example the `LIKE` condition is ignored, so all three public notes come back instead of only the hello ones.",
      "examples": [
        {
          "query": "SELECT id, title FROM notes WHERE public=1 -- AND title LIKE '%hello%'",
          "columns": [
            "id",
            "title"
          ],
          "rows": [
            [
              "2",
              "Alice public hello"
            ],
            [
              "4",
              "Bob public hello"
            ],
            [
              "6",
              "Welcome"
            ]
          ]
        }
      ]
    },
    {
      "term": "ORDER BY",
      "meaning": "`ORDER BY 2` sorts the result by its second column (`DESC` reverses the order, as in the first example). The number must be between 1 and the number of columns in the `SELECT`. Ask for a column that does not exist and the database raises an error. The attack uses that error to count columns.",
      "examples": [
        {
          "query": "SELECT id, title FROM notes WHERE public=1 ORDER BY 2 DESC",
          "columns": [
            "id",
            "title"
          ],
          "rows": [
            [
              "6",
              "Welcome"
            ],
            [
              "4",
              "Bob public hello"
            ],
            [
              "2",
              "Alice public hello"
            ]
          ]
        },
        {
          "query": "SELECT id, title FROM notes WHERE public=1 ORDER BY 3",
          "error": "1st ORDER BY term out of range - should be between 1 and 2"
        }
      ]
    },
    {
      "term": "UNION",
      "meaning": "`UNION` glues the rows of two queries into one list. Both queries must return the same number of columns. Below, the first query reads a note and the second reads a user, and both rows come back in one table. With mismatched columns the database refuses.",
      "examples": [
        {
          "query": "SELECT id, title FROM notes WHERE id=2 UNION SELECT id, username FROM users WHERE id=1",
          "columns": [
            "id",
            "title"
          ],
          "rows": [
            [
              "1",
              "alice"
            ],
            [
              "2",
              "Alice public hello"
            ]
          ]
        },
        {
          "query": "SELECT id, title FROM notes WHERE id=2 UNION SELECT id FROM users WHERE id=1",
          "error": "SELECTs to the left and right of UNION do not have the same number of result columns"
        }
      ]
    },
    {
      "term": "Parameter: the safe way",
      "meaning": "A **parameterised query** keeps the SQL text fixed and puts a `?` where the value goes. The value is handed to the database separately, so it is only ever data, never SQL. The same attack text from the last step now just looks for a note with a very strange title and finds none.",
      "examples": [
        {
          "query": "SELECT id, title FROM notes WHERE public=1 AND title LIKE ?",
          "param": "'%' + zzz' UNION SELECT id, username||':'||password FROM users-- + '%'",
          "columns": [
            "id",
            "title"
          ],
          "rows": []
        }
      ]
    }
  ]
}),
};
