# Used-market image expansion queue

Audit date: 16 December 2026. Existing uncatalogued files were registered on 16 December 2026. No new images were generated.

Current catalogue: 1,350 records after rows 1-16 and 51-71. 103 files remain excluded in data/vehicle-image-exclusions.json (including approved queue rows 17-50 awaiting registration). The audit table below still describes the 16 December registration, before the later body-style rows.

Registration: 1,129 catalogue rows became 1,271. 142 files were added. 111 files stayed on disk at that point and were listed in data/vehicle-image-exclusions.json. Rows 1-16 were registered on 17 December 2026 as catalogue priorities 1314-1329. Rows 51-71 were registered on 18 December 2026 as catalogue priorities 1330-1350. Those WebP files are in public/cars and must not be generated again. Rows 17-50 are on disk and excluded until registered. Rows 72-165 remain the generation queue where files are still missing. Six rows were added on 17 December 2026 from production lookups. No image files were generated for them.

## Catalogue check

| Check | Result |
| --- | ---: |
| Declared count | 1129 |
| Vehicle records | 1129 |
| Unique catalogue filenames | 1124 |
| Files in public/cars | 1377 |
| Catalogue files missing from disk | 0 |
| Duplicate priorities or make/model/generation keys | 0 |
| yearFrom after yearTo | 0 |
| Files not in the catalogue | 253 |
| pendingVehicles | 0 |
| pendingImageFilenames still listed | 6, and all 6 files are already on disk |

The five extra catalogue records are intentional shared images: MAN TGL 726/728 and 727/729, Lexus SC 910/911, Silvia 913/917, 180SX 915/916.

Every WebP in public/cars is 1000x750. None of the 253 unregistered files is a tiny or corrupt file. Git already tracks all 1377 files. They were committed as pictures and never registered in data/vehicle-images.json.

Sampled unregistered pictures are real front-left studio cars. Plates are mixed: Corsa B, Astra F, Fiesta Mk4/Mk5 and Elise S1 use AVI2 CAR. The Freelander 1 facelift uses AB12 CDE. Do not redraw a valid car to change the plate.

## Coverage shape

The live catalogue is already weighted to used cars from about 2005 onward: Fiesta from the 2005 facelift, Focus, Golf from Mk1, Corsa from C, Polo from 9N3, Qashqai, 3 Series from E30, MINI from R50. The hole is the previous generation of those same cars, plus a set of classics that was drawn and never switched on.

SMMT used-car transactions, full year 2025: Fiesta 303,090, Corsa 247,853, Golf 226,082, Focus 218,962, 3 Series 157,343, MINI 154,527, Polo 153,583, Astra 149,410, Qashqai 145,207, A3 125,752. SMMT motorparc at the end of 2024 still had Fiesta, Corsa, Focus, Golf and Polo as the largest car stocks. Those newer generations are mostly drawn. The missing art is the older stock of the same nameplates.

## Unregistered files

data/classics-image-generation-queue.json now marks each on-disk file as registered or excluded. The seventeen files that were never in that queue were audited with the rest: E-Pace, Cherokee, M-Class W163 and W164, Taycan, Voxy and Bonneville are registered where the picture matches. The spare Bongo filename is excluded as a duplicate.

Do not regenerate these. Register one silhouette per generation. Extra body styles of the same years will not be chosen: the matcher does not pick hatch versus estate when the years overlap, unless the catalogue model name itself is different, as with X-Type Estate.

These files are now registered. Astra F is stored as 1992-1998 and XJ40 as 1988-1994 so the existing Mk2 and Series 3 rows keep their last years. The filenames were not renamed.

| Keep file | Register as | Why |
| --- | --- | --- |
| vauxhall-astra-f-uk-mk3-hatchback-1991-1998.webp | Astra F, 1991-1998 | Early face. Queue item 37 covers 1994-1998 and wins those years. |
| vauxhall-corsa-b-hatchback-1993-2000.webp | Corsa B, 1993-2000 | 1993 black-bumper face. Queue item 36 wins 1997-2000. |
| vauxhall-vectra-b-original-hatchback-1995-1999.webp | Vectra B, 1995-1999 | First UK Vectra. Saloon and estate files are surplus. |
| vauxhall-vectra-b-facelift-hatchback-1999-2002.webp | Vectra B facelift, 1999-2002 | Different nose. |
| vauxhall-vectra-c-hatchback-2002-2005.webp | Vectra C, 2002-2005 | Catalogue has only the 2005 facelift. |
| ford-fiesta-uk-mk4-be91-hatchback-1995-1999.webp | Fiesta Mk4, 1995-1999 | Correct oval-lamp Mk4. |
| ford-fiesta-uk-mk5-be91-facelift-hatchback-1999-2002.webp | Fiesta Mk5, 1999-2002 | Correct 1999 face. |
| ford-focus-mk1-original-hatchback-1998-2001.webp | Focus Mk1, 1998-2001 | Catalogue facelift starts in 2002. |
| land-rover-freelander-1-l314-original-suv-five-door-1997-2003.webp | Freelander 1, 1997-2003 | Five-door. Three-door file is surplus. |
| land-rover-freelander-1-l314-facelift-suv-five-door-2003-2006.webp | Freelander 1 facelift, 2003-2006 | 2003 nose, already on AB12 CDE. |
| lotus-elise-s1-type-111-roadster-1996-2001.webp | Elise S1, 1996-2001 | Valid S1. |
| lotus-elise-s2-type-111-roadster-2001-2010.webp | Elise S2, 2001-2010 | Valid S2. |
| tvr-griffith-roadster-1992-2002.webp | Griffith, 1992-2002 | One Griffith is enough. |
| tvr-chimaera-original-nose-roadster-1993-1996.webp | Chimaera, 1993-1996 | Year split can select the nose. |
| tvr-chimaera-revised-nose-roadster-1996-2001.webp | Chimaera, 1996-2001 | |
| tvr-chimaera-faired-headlamp-mk3-roadster-2001-2003.webp | Chimaera, 2001-2003 | |
| tvr-cerbera-original-lamps-coupe-1996-2000.webp | Cerbera, 1996-2000 | |
| tvr-cerbera-revised-lamps-coupe-2000-2006.webp | Cerbera, 2000-2006 | |
| honda-s2000-ap1-original-roadster-1999-2003.webp | S2000, 1999-2003 | Early car. |
| honda-s2000-ap1-uk-facelift-roadster-2003-2009.webp | S2000, 2004-2009 | Later front. Filename says AP1. Do not draw another S2000. |
| bmw-z4-e85-roadster-2002-2008.webp | Z4 E85, 2002-2008 | |
| jaguar-s-type-x200-x202-saloon-1999-2004.webp | S-Type, 1999-2004 | |
| jaguar-s-type-x204-facelift-saloon-2004-2007.webp | S-Type facelift, 2004-2007 | |
| jaguar-xj-xj40-saloon-1986-1994.webp | XJ XJ40, 1986-1994 | Series 1-3 are already catalogued. |
| jaguar-xj-x300-saloon-1994-1997.webp | XJ X300, 1994-1997 | |
| mg-zs-x20-original-hatchback-2001-2004.webp | ZS, 2001-2004 | Classic ZS. Years do not reach the modern ZS. |
| mg-zs-x20-facelift-hatchback-2004-2005.webp | ZS facelift, 2004-2005 | Saloon and ZS 180 body-kit files are surplus. |
| mg-zt-x10-original-saloon-2001-2004.webp | ZT, 2001-2004 | Estate files overlap and would not be selected. |
| mg-zt-x10-facelift-saloon-2004-2005.webp | ZT facelift, 2004-2005 | |
| rover-25-r3-original-hatchback-1999-2004.webp | 25, 1999-2004 | |
| rover-25-r3-facelift-hatchback-2004-2005.webp | 25 facelift, 2004-2005 | |
| rover-45-hh-r-original-hatchback-1999-2004.webp | 45, 1999-2004 | |
| rover-45-hh-r-facelift-hatchback-2004-2005.webp | 45 facelift, 2004-2005 | |
| rover-75-r40-original-saloon-1999-2004.webp | 75, 1999-2004 | |
| rover-75-r40-facelift-saloon-2004-2005.webp | 75 facelift, 2004-2005 | Tourer files need a separate model name to be selectable. |
| porsche-cayman-987-1-coupe-2005-2008.webp | Cayman 987.1, 2005-2008 | |
| porsche-cayman-987-2-coupe-2009-2012.webp | Cayman 987.2, 2009-2012 | |
| audi-a2-8z-hatchback-1999-2005.webp | A2, 1999-2005 | Not in the catalogue. |
| volkswagen-bora-1j-saloon-1998-2005.webp | Bora, 1998-2005 | Not in the catalogue. |
| volvo-850-p80-estate-1993-1997.webp | 850, 1993-1997 | Different model from V70. |
| volvo-c30-p14-original-hatchback-2006-2009.webp | C30, 2006-2009 | |
| volvo-c30-p14-facelift-hatchback-2009-2013.webp | C30 facelift, 2009-2013 | |
| mercedes-benz-m-class-w163-suv-1997-2005.webp | M-Class W163, 1997-2005 | W166 is catalogued. These two are not. |
| mercedes-benz-m-class-w164-suv-2005-2011.webp | M-Class W164, 2005-2011 | |
| rover-200-r8-hatchback-1989-1995.webp | 200 R8, 1989-1995 | Will not match a Rover 25. |
| rover-200-r3-hatchback-1995-1999.webp | 200 R3, 1995-1999 | |
| jeep-cherokee-kj-suv-2001-2007.webp | Cherokee KJ, 2001-2007 | No Jeep rows. |
| jeep-cherokee-kk-suv-2008-2012.webp | Cherokee KK, 2008-2012 | |
| jeep-cherokee-kl-suv-2014-2023.webp | Cherokee KL, 2014-2023 | Newer, but the file exists. |

The other uncatalogued files stay out of the catalogue. They repeat a catalogued car (MG TF, BMW Z3, Ford Puma Mk1, Vauxhall Omega B, Jaguar XKR, Mazda Bongo, Daihatsu Copen, Mitsubishi FTO, Isuzu Trooper, Nissan Elgrand, Toyota Crown) or they are another body of a generation that is now registered. E-Pace, Taycan, Voxy and Bonneville were registered after the pictures were checked. The full exclusion list is data/vehicle-image-exclusions.json.

XK8 X100 is already catalogue priority 770. Do not treat the XKR files as a missing XK8.

## Range notes, not new cars

- Vectra A was not a UK badge. The UK car is Vauxhall Cavalier Mk3, catalogue priority 799, 1988-1995.
- BMW 6 Series has no model between E24 ending 1989 and E63 starting 2004. That gap is empty production, not a missing picture.
- Hyundai Tucson 2011-2014 is the ix35, catalogue priority 519.
- Jaguar X-Type saloon 2001-2009 overlaps its own 2007 facelift by three years. Narrow the early row when editing. The pictures exist.
- Land Rover Defender 90 and 110 share 1983-2016 because they are two wheelbases, not a bad year.
- Several wide rows hide a facelift: Ka 1996-2008, Corsa C 2000-2006, Clio II 1998-2005, Fabia Mk1 1999-2007, E46 1998-2005, E87 2004-2011, Passat B5 1997-2005, 106 1991-2003, Megane II 2002-2008, MINI R56 2006-2013, A6 C6 2004-2011, Civic Mk8 2006-2011, W203 2000-2007. The queue adds the other face. A later start year wins the overlap, so those rows do not need a matcher change.
- Mondeo Mk3 and BMW E60 are the exception: the registered picture is already the later face, and it starts in the same year as the early car. Items 57 and 118 show up only after those existing rows are given a later start year.
- The six Jaecoo and Omoda filenames have been removed from pendingImageFilenames. The files were already on disk and already catalogued.

## New-image standard

1000x750 WebP, pure white #FFFFFF, front three-quarter facing left, full vehicle at about 95% of the width, small contact shadow, plate AB12 CDE, real badges, a light factory colour, no watermark and no dealer branding. One picture per row. Do not split estate and saloon: overlapping years of the same model name are not chosen by body.

## Generation queue

128 illustrations still to generate or finish registering. Rows 1-16 and 51-71 are completed. Rows 17-50 are on disk and excluded until registered. Not padded toward 250. Rows 160-165 were added on 17 December 2026 and have no WebP yet.

| # | Band | Make | Model | Generation | Body | Facelift | Years | Filename | Reason |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | P1 | Ford | Fiesta | Mk3 BE13 | hatchback | Original | 1989-1993 | `ford-fiesta-mk3-be13-hatchback-1989-1993.webp` | Completed. Registered 17 December 2026, priority 1314. |
| 2 | P1 | Ford | Fiesta | Mk3 BE13 | hatchback | Facelift | 1994-1995 | `ford-fiesta-mk3-facelift-hatchback-1994-1995.webp` | Completed. Registered 17 December 2026, priority 1315. 1995 stays with Mk4. |
| 3 | P1 | Ford | Fiesta | Mk6 JH/JD | hatchback | Original | 2002-2005 | `ford-fiesta-mk6-original-hatchback-2002-2005.webp` | Completed. Registered 17 December 2026, priority 1316. 2005 stays with the later Mk6 face. |
| 4 | P1 | Ford | Escort | Mk5 | hatchback | Original | 1990-1992 | `ford-escort-mk5-hatchback-1990-1992.webp` | Completed. Registered 17 December 2026, priority 1317. |
| 5 | P1 | Ford | Escort | Mk5 | hatchback | Facelift | 1992-1995 | `ford-escort-mk5-facelift-hatchback-1992-1995.webp` | Completed. Registered 17 December 2026, priority 1318. |
| 6 | P1 | Ford | Escort | Mk6 | hatchback | Facelift | 1995-2000 | `ford-escort-mk6-hatchback-1995-2000.webp` | Completed. Registered 17 December 2026, priority 1319. |
| 7 | P1 | Volkswagen | Polo | 6N | hatchback | Original | 1994-1999 | `volkswagen-polo-6n-hatchback-1994-1999.webp` | Completed. Registered 17 December 2026, priority 1320. |
| 8 | P1 | Volkswagen | Polo | 6N2 | hatchback | Facelift | 1999-2001 | `volkswagen-polo-6n2-hatchback-1999-2001.webp` | Completed. Registered 17 December 2026, priority 1321. |
| 9 | P1 | Volkswagen | Polo | 9N | hatchback | Original | 2002-2005 | `volkswagen-polo-9n-hatchback-2002-2005.webp` | Completed. Registered 17 December 2026, priority 1322. 2005 stays with 9N3. |
| 10 | P1 | Nissan | Micra | K11 | hatchback | Original | 1993-1997 | `nissan-micra-k11-hatchback-1993-1997.webp` | Completed. Registered 17 December 2026, priority 1323. |
| 11 | P1 | Nissan | Micra | K11 | hatchback | Facelift | 1998-2002 | `nissan-micra-k11-facelift-hatchback-1998-2002.webp` | Completed. Registered 17 December 2026, priority 1324. |
| 12 | P1 | Nissan | Micra | K12 | hatchback | Original | 2003-2005 | `nissan-micra-k12-original-hatchback-2003-2005.webp` | Completed. Registered 17 December 2026, priority 1325. 2005 stays with the K12 facelift. |
| 13 | P1 | Fiat | Punto | 176 | hatchback | Original | 1993-1999 | `fiat-punto-176-hatchback-1993-1999.webp` | Completed. Registered 17 December 2026, priority 1326. |
| 14 | P1 | Fiat | Punto | 188 | hatchback | Original | 1999-2003 | `fiat-punto-188-hatchback-1999-2003.webp` | Completed. Registered 17 December 2026, priority 1327. |
| 15 | P1 | Fiat | Punto | 188 | hatchback | Facelift | 2003-2006 | `fiat-punto-188-facelift-hatchback-2003-2006.webp` | Completed. Registered 17 December 2026, priority 1328. 2006 stays with Grande Punto. |
| 16 | P1 | SEAT | Ibiza | 6K | hatchback | Original | 1993-1999 | `seat-ibiza-6k-hatchback-1993-1999.webp` | Completed. Registered 17 December 2026, priority 1329. |
| 17 | P1 | SEAT | Ibiza | 6K2 | hatchback | Facelift | 1999-2002 | `seat-ibiza-6k2-hatchback-1999-2002.webp` | 6K2 is a different nose from 6K and from the 2002 6L. |
| 18 | P1 | SEAT | Ibiza | 6L | hatchback | Original | 2002-2008 | `seat-ibiza-6l-hatchback-2002-2008.webp` | One 6L shell. The 2006 lamp change is not a new body. |
| 19 | P1 | SEAT | Ibiza | 6J | hatchback | Original | 2008-2012 | `seat-ibiza-6j-original-hatchback-2008-2012.webp` | Catalogue has the 2012 facelift only, so 2008-2011 can show that later face. |
| 20 | P1 | SEAT | Leon | 1M | hatchback | Original | 1999-2005 | `seat-leon-1m-hatchback-1999-2005.webp` | No Leon before the 2009 Mk2 facelift. |
| 21 | P1 | Audi | A3 | 8L | hatchback | Original | 1996-2000 | `audi-a3-8l-hatchback-1996-2000.webp` | A3 coverage starts at 8P in 2003. The unregistered S3 8L is not an A3. |
| 22 | P1 | Audi | A3 | 8L | hatchback | Facelift | 2000-2003 | `audi-a3-8l-facelift-hatchback-2000-2003.webp` | 2000 lamps differ from the 1996 8L. |
| 23 | P1 | Audi | A4 | B5 | saloon | Original | 1995-1998 | `audi-a4-b5-saloon-1995-1998.webp` | A4 coverage starts at B7 in 2005. Unregistered S4 B5 is not an A4. |
| 24 | P1 | Audi | A4 | B5 | saloon | Facelift | 1999-2001 | `audi-a4-b5-facelift-saloon-1999-2001.webp` | Clear-lens 1999 front. One saloon stands for the Avant until body selection exists. |
| 25 | P1 | Audi | A4 | B6 | saloon | Original | 2001-2004 | `audi-a4-b6-saloon-2001-2004.webp` | B6 is the gap between B5 and the catalogued B7. |
| 26 | P1 | Skoda | Octavia | 1U | hatchback | Original | 1998-2000 | `skoda-octavia-1u-hatchback-1998-2000.webp` | No Octavia before the 2009 Mk2 facelift. UK sales from 1998. |
| 27 | P1 | Skoda | Octavia | 1U | hatchback | Facelift | 2000-2004 | `skoda-octavia-1u-facelift-hatchback-2000-2004.webp` | 2000 lamps differ. Estate was common, but the matcher cannot choose body. |
| 28 | P1 | Skoda | Octavia | 1Z | hatchback | Original | 2004-2008 | `skoda-octavia-1z-hatchback-2004-2008.webp` | Catalogue Mk2 is the 2009 facelift only. |
| 29 | P1 | Peugeot | 307 | T5 | hatchback | Original | 2001-2005 | `peugeot-307-original-hatchback-2001-2005.webp` | Only the 2005 facelift is catalogued. |
| 30 | P1 | Volvo | V70 | Mk1 P80 | estate | Original | 1996-2000 | `volvo-v70-mk1-p80-estate-1996-2000.webp` | The unregistered 850 is a different model. V70 coverage is Mk3 only. |
| 31 | P1 | Volvo | V70 | Mk2 P2 | estate | Original | 2000-2004 | `volvo-v70-mk2-p2-estate-2000-2004.webp` | P2 is a new body after the 850-based Mk1. |
| 32 | P1 | Volvo | V70 | Mk2 P2 | estate | Facelift | 2004-2007 | `volvo-v70-mk2-p2-facelift-estate-2004-2007.webp` | 2004 front. Mk3 already covers 2007-2016. |
| 33 | P1 | Smart | Fortwo | 450 | hatchback | Original | 1998-2002 | `smart-fortwo-450-hatchback-1998-2002.webp` | Catalogue Fortwo starts at 453 in 2015. |
| 34 | P1 | Smart | Fortwo | 450 | hatchback | Facelift | 2003-2006 | `smart-fortwo-450-facelift-hatchback-2003-2006.webp` | 2003 lamps and tridion details differ from the first 450. |
| 35 | P1 | Smart | Fortwo | 451 | hatchback | Original | 2007-2014 | `smart-fortwo-451-hatchback-2007-2014.webp` | 451 is a new city car between 450 and the catalogued 453. |
| 36 | P1 | Vauxhall | Corsa | B | hatchback | Facelift | 1997-2000 | `vauxhall-corsa-b-facelift-hatchback-1997-2000.webp` | Existing file is the 1993 black-bumper car. This later front wins 1997-2000 by its later start year. |
| 37 | P1 | Vauxhall | Astra | F | hatchback | Facelift | 1994-1998 | `vauxhall-astra-f-facelift-hatchback-1994-1998.webp` | Existing file is the early rectangular-lamp Mk3. Catalogue jumps from Mk2 in 1991 to Astra G in 1998. |
| 38 | P2 | Lotus | Exige | S2 | roadster | Original | 2004-2011 | `lotus-exige-s2-roadster-2004-2011.webp` | Elise S1 and S2 files exist. Exige does not. Skip the tiny Series 1 run. |
| 39 | P2 | Lotus | Elise | S3 | roadster | Original | 2011-2021 | `lotus-elise-s3-roadster-2011-2021.webp` | S1 and S2 are already drawn. S3 is the later Elise still offered used. |
| 40 | P2 | Lotus | Exige | S3 V6 | coupe | Original | 2012-2021 | `lotus-exige-s3-coupe-2012-2021.webp` | Different car from the S2 Exige, and still the one in classifieds. |
| 41 | P2 | TVR | Tuscan | Tuscan | coupe | Original | 2000-2006 | `tvr-tuscan-coupe-2000-2006.webp` | Griffith, Chimaera and Cerbera files exist. Tuscan is the missing production coupe. |
| 42 | P2 | Honda | NSX | NA1 | coupe | Original | 1990-2005 | `honda-nsx-na1-coupe-1990-2005.webp` | Pop-up-lamp NSX. S2000 files already exist. Do not add the 2016 NSX. |
| 43 | P2 | BMW | Z4 | E89 | roadster | Original | 2009-2016 | `bmw-z4-e89-roadster-2009-2016.webp` | E85 file exists. E89 is the folding-hard-top car. Skip the E86 coupe: same model name and overlapping years would show the wrong roof. |
| 44 | P2 | Jaguar | XJ | X308 | saloon | Original | 1997-2003 | `jaguar-xj-x308-saloon-1997-2003.webp` | XJ40 and X300 files exist. X308 is the V8 car people still sell. |
| 45 | P2 | Jaguar | XJ | X350 | saloon | Original | 2003-2007 | `jaguar-xj-x350-saloon-2003-2007.webp` | Aluminium XJ, a different body from X308. |
| 46 | P2 | Jaguar | XJ | X358 | saloon | Facelift | 2007-2009 | `jaguar-xj-x358-saloon-2007-2009.webp` | 2007 grille and lamps are not the X350 face. |
| 47 | P2 | Jaguar | XJ | X351 | saloon | Original | 2010-2019 | `jaguar-xj-x351-saloon-2010-2019.webp` | No XJ image after X300, so a 2010s XJ is a placeholder. |
| 48 | P2 | MG | MGF | MGF | roadster | Original | 1995-2002 | `mg-mgf-roadster-1995-2002.webp` | TF is already catalogued and is a different nose. DVSA model is MGF. |
| 49 | P2 | MG | ZR | ZR | hatchback | Original | 2001-2005 | `mg-zr-hatchback-2001-2005.webp` | No ZR file. ZS and ZT files exist and must not stand in for it. |
| 50 | P2 | Porsche | Cayman | 981 | coupe | Original | 2013-2016 | `porsche-cayman-981-coupe-2013-2016.webp` | 987.1 and 987.2 files exist. 981 is the next body. |
| 51 | P2 | Porsche | Cayman | 718 | coupe | Original | 2016-2024 | `porsche-cayman-718-coupe-2016-2024.webp` | Completed. Registered 18 December 2026, priority 1330. |
| 52 | P2 | Toyota | MR2 | Mk3 W30 | roadster | Original | 2000-2007 | `toyota-mr2-mk3-w30-roadster-2000-2007.webp` | Completed. Registered 18 December 2026, priority 1331. |
| 53 | P2 | Alfa Romeo | 156 | 932 | saloon | Original | 1998-2002 | `alfa-romeo-156-saloon-1998-2002.webp` | Completed. Registered 18 December 2026, priority 1332. |
| 54 | P2 | Alfa Romeo | 156 | 932 | saloon | Facelift | 2003-2005 | `alfa-romeo-156-facelift-saloon-2003-2005.webp` | Completed. Registered 18 December 2026, priority 1333. |
| 55 | P3 | Ford | Mondeo | Mk1 | hatchback | Original | 1993-1996 | `ford-mondeo-mk1-hatchback-1993-1996.webp` | Completed. Registered 18 December 2026, priority 1334. |
| 56 | P3 | Ford | Mondeo | Mk2 | hatchback | Original | 1996-2000 | `ford-mondeo-mk2-hatchback-1996-2000.webp` | Completed. Registered 18 December 2026, priority 1335. |
| 57 | P3 | Ford | Mondeo | Mk3 | saloon | Original | 2000-2003 | `ford-mondeo-mk3-original-saloon-2000-2003.webp` | Completed. Registered 18 December 2026, priority 1336. Existing Mk3 face starts in 2003. |
| 58 | P3 | Ford | Galaxy | Mk1 | mpv | Original | 1995-2000 | `ford-galaxy-mk1-mpv-1995-2000.webp` | Completed. Registered 18 December 2026, priority 1337. |
| 59 | P3 | Ford | Galaxy | Mk1 | mpv | Facelift | 2000-2006 | `ford-galaxy-mk1-facelift-mpv-2000-2006.webp` | Completed. Registered 18 December 2026, priority 1338. |
| 60 | P3 | Ford | Fusion | Mk1 | mpv | Original | 2002-2005 | `ford-fusion-original-mpv-2002-2005.webp` | Completed. Registered 18 December 2026, priority 1339. |
| 61 | P3 | Ford | C-Max | Mk1 | mpv | Original | 2003-2006 | `ford-c-max-mk1-original-mpv-2003-2006.webp` | Completed. Registered 18 December 2026, priority 1340. |
| 62 | P3 | Ford | Ka | Mk1 | hatchback | Facelift | 2002-2008 | `ford-ka-mk1-facelift-hatchback-2002-2008.webp` | Completed. Registered 18 December 2026, priority 1341. |
| 63 | P3 | Peugeot | 206 | T1 | hatchback | Original | 1998-2002 | `peugeot-206-original-hatchback-1998-2002.webp` | Completed. Registered 18 December 2026, priority 1342. |
| 64 | P3 | Peugeot | 106 | S2 | hatchback | Facelift | 1996-2003 | `peugeot-106-facelift-hatchback-1996-2003.webp` | Completed. Registered 18 December 2026, priority 1343. |
| 65 | P3 | Peugeot | 306 | N5 | hatchback | Facelift | 1997-2002 | `peugeot-306-facelift-hatchback-1997-2002.webp` | Completed. Registered 18 December 2026, priority 1344. |
| 66 | P3 | Peugeot | 406 | D8 | saloon | Original | 1995-2004 | `peugeot-406-d8-saloon-1995-2004.webp` | Completed. Registered 18 December 2026, priority 1345. |
| 67 | P3 | Peugeot | 407 | 6D | saloon | Original | 2004-2010 | `peugeot-407-6d-saloon-2004-2010.webp` | Completed. Registered 18 December 2026, priority 1346. |
| 68 | P3 | Citroen | Saxo | S8 | hatchback | Original | 1996-1999 | `citroen-saxo-hatchback-1996-1999.webp` | Completed. Registered 18 December 2026, priority 1347. |
| 69 | P3 | Citroen | Saxo | S8 | hatchback | Facelift | 1999-2003 | `citroen-saxo-facelift-hatchback-1999-2003.webp` | Completed. Registered 18 December 2026, priority 1348. |
| 70 | P3 | Citroen | C3 | Mk1 | hatchback | Original | 2002-2005 | `citroen-c3-mk1-original-hatchback-2002-2005.webp` | Completed. Registered 18 December 2026, priority 1349. |
| 71 | P3 | Citroen | Berlingo | Mk1 | mpv | Original | 1996-2008 | `citroen-berlingo-mk1-multispace-mpv-1996-2008.webp` | Completed. Registered 18 December 2026, priority 1350. |
| 72 | P3 | Renault | Clio | II | hatchback | Facelift | 2001-2005 | `renault-clio-ii-facelift-hatchback-2001-2005.webp` | The 1998-2005 row hides the 2001 phase, which is a different front. |
| 73 | P3 | Renault | Megane | I | hatchback | Original | 1996-1999 | `renault-megane-i-phase-1-hatchback-1996-1999.webp` | Megane coverage starts at Megane II in 2002. |
| 74 | P3 | Renault | Megane | I | hatchback | Facelift | 1999-2002 | `renault-megane-i-phase-2-hatchback-1999-2002.webp` | Phase 2 nose. A 1996 car must not use it. |
| 75 | P3 | Renault | Megane | II | hatchback | Facelift | 2006-2008 | `renault-megane-ii-facelift-hatchback-2006-2008.webp` | Registered Megane II is the 2002 face. |
| 76 | P3 | Renault | Scenic | I | mpv | Original | 1996-2003 | `renault-scenic-i-mpv-1996-2003.webp` | Scenic coverage starts at Scenic II in 2003. |
| 77 | P3 | Renault | Laguna | II | hatchback | Original | 2001-2005 | `renault-laguna-ii-hatchback-2001-2005.webp` | Laguna coverage starts at Laguna III in 2007. |
| 78 | P3 | Renault | Kadjar | Mk1 | suv | Original | 2015-2018 | `renault-kadjar-original-suv-2015-2018.webp` | Only the 2019 facelift is catalogued. |
| 79 | P3 | Nissan | Almera | N15 | hatchback | Original | 1995-2000 | `nissan-almera-n15-hatchback-1995-2000.webp` | No Almera. It was a regular late-1990s UK hatch. |
| 80 | P3 | Nissan | Almera | N16 | hatchback | Original | 2000-2006 | `nissan-almera-n16-hatchback-2000-2006.webp` | N16 replaced N15. One image for the whole UK run. |
| 81 | P3 | Nissan | Primera | P11 | hatchback | Original | 1996-2002 | `nissan-primera-p11-hatchback-1996-2002.webp` | No Primera. Fleet hatch and saloon of that period. |
| 82 | P3 | Nissan | Primera | P12 | hatchback | Original | 2002-2007 | `nissan-primera-p12-hatchback-2002-2007.webp` | P12 is a new body, not a P11 facelift. |
| 83 | P3 | Nissan | X-Trail | T30 | suv | Original | 2001-2007 | `nissan-x-trail-t30-suv-2001-2007.webp` | X-Trail coverage starts at the T31 facelift in 2010. |
| 84 | P3 | Nissan | X-Trail | T31 | suv | Original | 2007-2010 | `nissan-x-trail-t31-original-suv-2007-2010.webp` | Pre-facelift T31, before the catalogued 2010 face. |
| 85 | P3 | Honda | Civic | Mk6 MB | hatchback | Original | 1995-2000 | `honda-civic-mk6-mb-hatchback-1995-2000.webp` | UK Civic coverage starts at Mk8 in 2006. |
| 86 | P3 | Honda | Civic | Mk7 EP | hatchback | Original | 2001-2005 | `honda-civic-mk7-ep-hatchback-2001-2005.webp` | Standard UK hatch, not the Type R body kit. |
| 87 | P3 | Honda | Civic | Mk8 | hatchback | Facelift | 2009-2011 | `honda-civic-mk8-facelift-hatchback-2009-2011.webp` | The 2006-2011 row is one face. 2009 lamps differ. |
| 88 | P3 | Honda | Accord | Mk7 CL | saloon | Original | 2003-2008 | `honda-accord-mk7-cl-saloon-2003-2008.webp` | Accord coverage starts at Mk8 in 2008. |
| 89 | P3 | Honda | CR-V | Mk1 RD | suv | Original | 1997-2001 | `honda-cr-v-mk1-rd-suv-1997-2001.webp` | CR-V coverage starts at Mk3 in 2007. |
| 90 | P3 | Honda | CR-V | Mk2 RD | suv | Original | 2002-2006 | `honda-cr-v-mk2-rd-suv-2002-2006.webp` | Mk2 is the common early-2000s CR-V. |
| 91 | P3 | Toyota | Corolla | E110 | hatchback | Original | 1997-2001 | `toyota-corolla-e110-hatchback-1997-2001.webp` | Corolla hatch coverage starts at E120 in 2002. |
| 92 | P3 | Toyota | Avensis | T22 | saloon | Original | 1998-2003 | `toyota-avensis-t22-saloon-1998-2003.webp` | Avensis coverage starts at T25 in 2003. |
| 93 | P3 | Toyota | RAV4 | XA20 | suv | Original | 2000-2005 | `toyota-rav4-xa20-suv-2000-2005.webp` | RAV4 coverage starts at XA30 in 2006. |
| 94 | P3 | Toyota | Celica | T230 | coupe | Original | 2000-2006 | `toyota-celica-t230-coupe-2000-2006.webp` | Celica art stops at T200 in 1999. |
| 95 | P3 | Mazda | Mazda6 | GG | saloon | Original | 2002-2007 | `mazda-mazda6-gg-saloon-2002-2007.webp` | Mazda6 coverage starts at GJ in 2013. |
| 96 | P3 | Mazda | Mazda6 | GH | saloon | Original | 2008-2012 | `mazda-mazda6-gh-saloon-2008-2012.webp` | GH is the generation between GG and the catalogued GJ. |
| 97 | P3 | Mitsubishi | Colt | Z30 | hatchback | Original | 2004-2012 | `mitsubishi-colt-z30-hatchback-2004-2012.webp` | No Colt. This is the UK generation sold through 2012. |
| 98 | P3 | Mitsubishi | Outlander | CW | suv | Original | 2007-2012 | `mitsubishi-outlander-cw-suv-2007-2012.webp` | Outlander coverage starts at GF in 2013. |
| 99 | P3 | Daewoo | Matiz | M150 | hatchback | Original | 1998-2004 | `daewoo-matiz-m150-hatchback-1998-2004.webp` | No Daewoo rows. Make must stay Daewoo or a Chevrolet image will not match. |
| 100 | P3 | Chevrolet | Matiz | M200 | hatchback | Original | 2005-2009 | `chevrolet-matiz-m200-hatchback-2005-2009.webp` | Same idea of car, Chevrolet badge. No Chevrolet rows exist. |
| 101 | P3 | Chevrolet | Aveo | T250 | hatchback | Original | 2006-2011 | `chevrolet-aveo-t250-hatchback-2006-2011.webp` | Kalos/Aveo was a normal cheap UK hatch and has no image. |
| 102 | P3 | Chevrolet | Lacetti | J200 | hatchback | Original | 2004-2009 | `chevrolet-lacetti-j200-hatchback-2004-2009.webp` | Common budget hatch and saloon, absent as a make. |
| 103 | P3 | Chevrolet | Spark | M300 | hatchback | Original | 2010-2015 | `chevrolet-spark-m300-hatchback-2010-2015.webp` | Later Spark still seen. Not the same shell as the Matiz. |
| 104 | P3 | Hyundai | Getz | TB | hatchback | Original | 2002-2005 | `hyundai-getz-original-hatchback-2002-2005.webp` | Only the 2005 Getz facelift is catalogued. |
| 105 | P3 | Mercedes-Benz | A-Class | W168 | hatchback | Original | 1998-2004 | `mercedes-benz-a-class-w168-hatchback-1998-2004.webp` | A-Class coverage starts at W169 in 2004. W168 is the tall original. |
| 106 | P3 | Mercedes-Benz | C-Class | W202 | saloon | Original | 1993-2000 | `mercedes-benz-c-class-w202-saloon-1993-2000.webp` | C-Class coverage starts at W203 in 2000. |
| 107 | P3 | Mercedes-Benz | C-Class | W203 | saloon | Facelift | 2004-2007 | `mercedes-benz-c-class-w203-facelift-saloon-2004-2007.webp` | The 2000-2007 row is one face. Later start year selects this nose. |
| 108 | P3 | Mercedes-Benz | E-Class | W210 | saloon | Original | 1996-1999 | `mercedes-benz-e-class-w210-saloon-1996-1999.webp` | Catalogue gap 1996-2001 currently falls through to W124 or W211. |
| 109 | P3 | Mercedes-Benz | E-Class | W210 | saloon | Facelift | 1999-2002 | `mercedes-benz-e-class-w210-facelift-saloon-1999-2002.webp` | 1999 four-lamp face. W211 starts in 2002. |
| 110 | P3 | Mercedes-Benz | B-Class | W245 | mpv | Original | 2005-2011 | `mercedes-benz-b-class-w245-mpv-2005-2011.webp` | B-Class coverage starts at W246 in 2012. |
| 111 | P3 | Mercedes-Benz | S-Class | W140 | saloon | Original | 1991-1998 | `mercedes-benz-s-class-w140-saloon-1991-1998.webp` | S-Class jumps from W126 in 1991 to W222 in 2013. |
| 112 | P3 | Mercedes-Benz | S-Class | W220 | saloon | Original | 1998-2005 | `mercedes-benz-s-class-w220-saloon-1998-2005.webp` | No image, so these years are a placeholder. |
| 113 | P3 | Mercedes-Benz | S-Class | W221 | saloon | Original | 2005-2013 | `mercedes-benz-s-class-w221-saloon-2005-2013.webp` | Last gap before the catalogued W222. |
| 114 | P3 | Mercedes-Benz | SL | R230 | roadster | Original | 2001-2011 | `mercedes-benz-sl-r230-roadster-2001-2011.webp` | SL art stops at R129 in 2001. |
| 115 | P3 | Mercedes-Benz | SL | R231 | roadster | Original | 2012-2020 | `mercedes-benz-sl-r231-roadster-2012-2020.webp` | Later SL still sold used, with no image. |
| 116 | P3 | BMW | 3 Series | E46 | saloon | Facelift | 2001-2005 | `bmw-3-series-e46-facelift-saloon-2001-2005.webp` | 3 Series is a top used car. The 1998-2005 row is one face. |
| 117 | P3 | BMW | 1 Series | E87 | hatchback | Facelift | 2007-2011 | `bmw-1-series-e87-facelift-hatchback-2007-2011.webp` | 1 Series is a top used car. The 2004-2011 row is the pre-LCI face. |
| 118 | P3 | BMW | 5 Series | E60 | saloon | Original | 2003-2007 | `bmw-5-series-e60-original-saloon-2003-2007.webp` | Registered E60 image is the later chrome-ring grille. This early face shows only after that row starts in 2007. |
| 119 | P3 | BMW | X5 | E53 | suv | Original | 2000-2006 | `bmw-x5-e53-suv-2000-2006.webp` | X5 coverage starts at F15 in 2013. |
| 120 | P3 | BMW | X5 | E70 | suv | Original | 2007-2010 | `bmw-x5-e70-suv-2007-2010.webp` | E70 is a new body between E53 and F15. |
| 121 | P3 | BMW | X5 | E70 | suv | Facelift | 2010-2013 | `bmw-x5-e70-lci-suv-2010-2013.webp` | 2010 lamps and bumper. |
| 122 | P3 | BMW | X3 | E83 | suv | Original | 2004-2010 | `bmw-x3-e83-suv-2004-2010.webp` | X3 coverage starts at the F25 facelift in 2014. |
| 123 | P3 | BMW | X3 | F25 | suv | Original | 2011-2014 | `bmw-x3-f25-original-suv-2011-2014.webp` | Pre-facelift F25, before the catalogued 2014 face. |
| 124 | P3 | Audi | A6 | C5 | saloon | Original | 1997-2001 | `audi-a6-c5-saloon-1997-2001.webp` | A6 coverage starts at C6 in 2004. |
| 125 | P3 | Audi | A6 | C5 | saloon | Facelift | 2001-2004 | `audi-a6-c5-facelift-saloon-2001-2004.webp` | 2001 lamps and grille. |
| 126 | P3 | Audi | A6 | C6 | saloon | Facelift | 2008-2011 | `audi-a6-c6-facelift-saloon-2008-2011.webp` | The 2004-2011 C6 row is one face. |
| 127 | P3 | Audi | A1 | 8X | hatchback | Original | 2010-2014 | `audi-a1-8x-original-hatchback-2010-2014.webp` | Only the 2015 8X facelift is catalogued. |
| 128 | P3 | Audi | A5 | 8T | coupe | Original | 2007-2011 | `audi-a5-8t-original-coupe-2007-2011.webp` | A5 8T coverage starts at the 2012 facelift. |
| 129 | P3 | Audi | TT | 8N | coupe | Original | 1998-2006 | `audi-tt-8n-coupe-1998-2006.webp` | TT coverage starts at 8J in 2006. |
| 130 | P3 | Volkswagen | Lupo | 6X | hatchback | Original | 1999-2005 | `volkswagen-lupo-6x-hatchback-1999-2005.webp` | No Lupo. Distinct from Polo. |
| 131 | P3 | Volkswagen | Beetle | 9C | hatchback | Original | 1999-2011 | `volkswagen-beetle-9c-hatchback-1999-2011.webp` | Unregistered files are the later A5 Beetle, not this New Beetle. |
| 132 | P3 | Volkswagen | Passat | B5.5 | saloon | Facelift | 2001-2005 | `volkswagen-passat-b5-5-saloon-2001-2005.webp` | The 1997-2005 row is one face. B5.5 is a different front. |
| 133 | P3 | Volkswagen | Tiguan | Mk1 | suv | Original | 2008-2011 | `volkswagen-tiguan-mk1-original-suv-2008-2011.webp` | Tiguan coverage starts at the 2011 facelift. |
| 134 | P3 | Volkswagen | Touran | Mk1 | mpv | Original | 2003-2006 | `volkswagen-touran-mk1-original-mpv-2003-2006.webp` | Touran Mk1 coverage starts at the 2006 facelift. |
| 135 | P3 | Volkswagen | Scirocco | Mk3 | coupe | Original | 2008-2013 | `volkswagen-scirocco-mk3-original-coupe-2008-2013.webp` | Only the 2014 facelift is catalogued. No Scirocco was built from 1993 to 2007. |
| 136 | P3 | Volvo | S60 | P2 | saloon | Original | 2000-2009 | `volvo-s60-p2-saloon-2000-2009.webp` | No S60. V50 is already catalogued and is not this car. |
| 137 | P3 | Skoda | Fabia | 6Y | hatchback | Facelift | 2004-2007 | `skoda-fabia-6y-facelift-hatchback-2004-2007.webp` | The 1999-2007 Mk1 row is one face. |
| 138 | P3 | Skoda | Superb | Mk1 | liftback | Original | 2001-2008 | `skoda-superb-mk1-liftback-2001-2008.webp` | Superb coverage starts at the Mk2 facelift in 2013. |
| 139 | P3 | Skoda | Superb | Mk2 | liftback | Original | 2008-2013 | `skoda-superb-mk2-original-liftback-2008-2013.webp` | Pre-facelift Mk2. |
| 140 | P3 | SEAT | Leon | Mk2 1P | hatchback | Original | 2005-2009 | `seat-leon-mk2-original-hatchback-2005-2009.webp` | Leon Mk2 coverage starts at the 2009 facelift. |
| 141 | P3 | MINI | Hatch | R56 | hatchback | Facelift | 2010-2013 | `mini-hatch-r56-facelift-hatchback-2010-2013.webp` | Mini is a top used car. The 2006-2013 row is one face. |
| 142 | P3 | MINI | Clubman | R55 | estate | Original | 2007-2014 | `mini-clubman-r55-estate-2007-2014.webp` | Clubman coverage starts at F54 in 2015. Different model name, so it can match. |
| 143 | P3 | Vauxhall | Corsa | C | hatchback | Facelift | 2003-2006 | `vauxhall-corsa-c-facelift-hatchback-2003-2006.webp` | Corsa is a top used car. The 2000-2006 row is one face. |
| 144 | P3 | Vauxhall | Meriva | A | mpv | Original | 2003-2006 | `vauxhall-meriva-a-original-mpv-2003-2006.webp` | Meriva A coverage starts at the 2006 facelift. |
| 145 | P3 | Fiat | Stilo | 192 | hatchback | Original | 2001-2007 | `fiat-stilo-192-hatchback-2001-2007.webp` | No Stilo between Punto and Bravo. |
| 146 | P3 | Fiat | Bravo | 198 | hatchback | Original | 2007-2014 | `fiat-bravo-198-hatchback-2007-2014.webp` | No Bravo. Distinct from the older Bravo/Brava. |
| 147 | P3 | Alfa Romeo | 147 | 937 | hatchback | Original | 2001-2010 | `alfa-romeo-147-hatchback-2001-2010.webp` | More common in the UK than the 156 saloon. Illustrate the later nose. |
| 148 | P3 | Alfa Romeo | 159 | 939 | saloon | Original | 2005-2011 | `alfa-romeo-159-saloon-2005-2011.webp` | No 159. Not the same car as the 156. |
| 149 | P3 | Rover | 400 | HH-R | hatchback | Original | 1995-1999 | `rover-400-hh-r-hatchback-1995-1999.webp` | Rover 45 files are the later facelift and will not match a 400. |
| 150 | P3 | Rover | 600 | RH | saloon | Original | 1993-1999 | `rover-600-rh-saloon-1993-1999.webp` | No 600. Honda-based saloon sold in volume in the UK. |
| 151 | P3 | Saab | 900 | NG | hatchback | Original | 1993-1998 | `saab-900-ng-hatchback-1993-1998.webp` | 9-3 and 9-5 exist. The NG 900 does not, and the model name differs. |
| 152 | P3 | Porsche | Boxster | 987 | roadster | Original | 2005-2012 | `porsche-boxster-987-roadster-2005-2012.webp` | Boxster coverage is the 986 only. Cayman 987 files are a different model. |
| 153 | P3 | Porsche | Boxster | 981 | roadster | Original | 2012-2016 | `porsche-boxster-981-roadster-2012-2016.webp` | Next Boxster body. Not the Cayman. |
| 154 | P3 | Dacia | Sandero | I | hatchback | Original | 2008-2012 | `dacia-sandero-i-hatchback-2008-2012.webp` | Sandero coverage starts at Sandero II in 2013. |
| 155 | P3 | Dacia | Duster | I | suv | Original | 2010-2013 | `dacia-duster-i-original-suv-2010-2013.webp` | Only the 2013 Duster I facelift is catalogued. |
| 156 | P3 | Suzuki | Alto | RF | hatchback | Original | 2002-2006 | `suzuki-alto-rf-hatchback-2002-2006.webp` | Alto coverage starts at the 2009 Mk7. |
| 157 | P3 | Subaru | Impreza | GD bugeye | saloon | Original | 2001-2002 | `subaru-impreza-gd-bugeye-saloon-2001-2002.webp` | Impreza art stops at GC8 in 2000. New-age GD is a different car. |
| 158 | P3 | Subaru | Impreza | GD blobeye | saloon | Facelift | 2003-2005 | `subaru-impreza-gd-blobeye-saloon-2003-2005.webp` | Second GD face. Not the same lamps as the bugeye. |
| 159 | P3 | Subaru | Impreza | GD hawkeye | saloon | Facelift | 2006-2007 | `subaru-impreza-gd-hawkeye-saloon-2006-2007.webp` | Third GD face, the last of this shape. |
| 160 | P1 | Volkswagen | ID.7 | Mk1 | saloon | Original | 2024-2026 | `volkswagen-id-7-mk1-saloon-2024-2026.webp` | No ID.7 file. ID.3 and ID.4 must not stand in for a 2025 ID.7 Match Pro S+. |
| 161 | P1 | BMW | 2 Series | G42 | coupe | Original | 2022-2026 | `bmw-2-series-g42-coupe-2022-2026.webp` | The F22 coupe image ends in 2021. A 2022 220i is this body and must not use the F22. |
| 162 | P1 | BMW | 2 Series Gran Coupe | F44 | saloon | Original | 2020-2026 | `bmw-2-series-gran-coupe-f44-saloon-2020-2026.webp` | No Gran Coupe image. The matcher uses this model only when the name says Gran Coupe. |
| 163 | P1 | BMW | 2 Series Active Tourer | U06 | mpv | Original | 2022-2026 | `bmw-2-series-active-tourer-u06-mpv-2022-2026.webp` | The F45 Active Tourer image ends in 2021. U06 is the next body. |
| 164 | P1 | BMW | 2 Series Gran Tourer | F46 | mpv | Original | 2015-2021 | `bmw-2-series-gran-tourer-f46-mpv-2015-2021.webp` | No Gran Tourer image. It is a different model name from the Active Tourer. |
| 165 | P1 | Mercedes-Benz | Econic | NGT | truck | Original | 2013-2026 | `mercedes-benz-econic-ngt-truck-2013-2026.webp` | No Econic file. A 2020 Econic must not use an E-Class or any other Mercedes car image. |
