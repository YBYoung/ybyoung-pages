# License for the database files in `db/`

The database files in this folder come from **CS50's Introduction to Databases with SQL**
(Harvard University), https://cs50.harvard.edu/sql/, and are shared under the
**Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License**
(CC BY-NC-SA 4.0): https://creativecommons.org/licenses/by-nc-sa/4.0/

This is a personal, non-commercial study copy. It is not endorsed by, sponsored by or
affiliated with Harvard University or CS50. These files are shared under the same license.

## Changes made

- **Renamed.** Files are renamed for clarity (for example the week 0 `longlist.db` is `longlist0.db`).
  Week 1 and week 4 ship byte-identical copies of `longlist.db`; it is published once.
- **Trimmed.** `movies_trim.db` is a smaller copy of the week 5 lecture `movies.db` (100 MB).
  It keeps the same tables and columns and a consistent subset: every movie with at least
  700 rating votes, plus every Tom Hanks movie and the movie *Cars* (used in the lecture),
  their ratings, their stars rows and only the people those rows name. All indexes were
  dropped and the file was vacuumed. Rows before and after: movies 419,006 to 41,666;
  people 1,291,473 to 71,181; ratings 233,395 to 41,665; stars 1,475,958 to 168,078.
- **Built from the course's own source files.** Weeks 2 and 3 ship schema and csv files,
  not databases. `mbta.db`, `mbta_alter.db`, `mfa_w3_insert.db`, `mfa_w3_delete.db`,
  `mfa_w3_fk.db`, `mfa_w3.db` and `votes.db` were built from those files.
- **Sample rows added where noted.** The week 2 MBTA schema has no rows. In `mbta.db` and
  `mbta_alter.db` the station names come from the course's week 6 `red.csv`; the cards,
  swipes, riders and visits are made-up sample rows written for this study copy.

## Per-dataset credits

Lecture databases (`longlist0`, `longlist`, `sea_lions`, `mfa`, `rideshare`, `network`,
`bank`, `movies_trim`, and the built week 2 and 3 files): CS50's Introduction to
Databases with SQL, lecture source code, https://cdn.cs50.net/sql/2023/x/lectures/

Problem set databases (https://cdn.cs50.net/sql/2024/x/psets/), credits as each problem
page's Acknowledgements section gives them:

- `cyberchase.db`: Data retrieved from en.wikipedia.org/wiki/List_of_Cyberchase_episodes.
- `views.db`: Images and titles of prints retrieved from
  en.wikipedia.org/wiki/Thirty-six_Views_of_Mount_Fuji and
  en.wikipedia.org/wiki/Thirty-six_Views_of_Mount_Fuji_(Hiroshige).
- `players.db`: Data retrieved and modified from
  github.com/chadwickbureau/baseballdatabank/tree/master, licensed under the Creative
  Commons Attribution-ShareAlike 3.0 Unported License.
- `packages.db`: Boston street names were retrieved from
  geographic.org/streetview/usa/ma/suffolk/boston.html. All other addresses, packages,
  names, etc. are randomly generated and intended to be purely fictional.
- `dese.db`: Data assembled from the Massachusetts Department of Elementary and Secondary
  Education's public data sets (https://profiles.doe.mass.edu/).
- `dont-panic.db`: CS50's Introduction to Databases with SQL, problem set 3 (the problem
  page has no Acknowledgements section).
- `census.db`: Data retrieved from Open Data Nepal, opendatanepal.com.
- `private.db`: Text retrieved The Adventures of Sherlock Holmes, part of the public domain.
  (Quoted as the problem page words it.)

## Lahman / Baseball Databank data (CC BY-SA 3.0)

`players.db` is derived from the Chadwick Baseball Databank (Lahman baseball data), which
is licensed under the Creative Commons Attribution-ShareAlike 3.0 Unported License,
https://creativecommons.org/licenses/by-sa/3.0/. That license also applies to this data,
alongside the course's CC BY-NC-SA 4.0.
