# Bundled reference knowledge

The page includes two independent datasets. Users do not need to download or import them.

## countries-core.json

Derived from [World Countries by mledoze](https://github.com/mledoze/countries), licensed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1.0/). The derived country database (including its embedded copy in index.html) is distributed under the same ODbL. The original upstream Git blob SHA is recorded in the JSON metadata. The changes consist of selecting and renaming fields and converting currency and language maps into lists. The full licence is in LICENSE-countries.txt. The names and values are data as recorded by the upstream project, not legal determinations, real-time updates or statements about sovereignty. Countries and territories are included. The source covers land area, currencies, capital cities, language, regional classification and borders. Multivalued fields remain lists.

## events-core.json

A curated table of historical milestones. Each record contains a title, ISO calendar date, location, relevant participant (when available), recognition aliases, source URL and an optional explanatory note. Date and place distinguish stages of a historical event. The references support the recorded milestones and should be consulted for fuller context.

## Building and testing

Run `python tools/bundle_reference.py` to regenerate the embedded reference records from these two files. Run `node tools/test_reason.cjs` to test the actual reasoning code and verify the embedded records match the source data. The tests mix independent checks and data-integrity checks.
