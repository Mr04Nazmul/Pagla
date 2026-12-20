# Compatibility
The local asset manifest inventories the nine supplied files and extracted
members. The importer parses STANDARD_MALE and DEFAULT_PERCEPTION from
pedbounds.xml and pedperception.meta and records input SHA-256 hashes.
Only selected mass and sight fields have a verified conversion. The remaining
META/XML fields and handling/dispatch files need semantic mapping.
YCD payloads have verified resource headers and a separate clip index.
No animation tracks have been decoded. YMT stays reference-only pending a
validated parser and semantics. YFT, YDR, YDD, YTD, YBN, YMAP, YTYP and RPF
conversion have no tested path in this release. The research directory lists
Rapier, Jolt, MuJoCo, controller, cloth and motion-matching resources.
No compatible original runtime was demonstrated by this audit.
