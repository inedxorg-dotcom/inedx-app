"""
Builds the institution directory seed (scripts/directory/seed.json) from:
  - AISHE university master (Government of India), saved as universities.json
  - Hipo university-domains-list (MIT licence), saved as world.json
  - curated.json: institutions added by hand
Usage: python3 scripts/directory/build.py <folder with universities.json and world.json>
"""
import json, re, sys, os

src = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
aishe = json.load(open(os.path.join(src, "universities.json")))
world = json.load(open(os.path.join(src, "world.json")))
curated = json.load(open(os.path.join(here, "curated.json")))

TYPES = {"01": "Central University", "02": "State Public University", "03": "State Private University",
         "04": "Deemed University (Government)", "05": "Deemed University (Government Aided)",
         "06": "Deemed University (Private)", "07": "Institute of National Importance",
         "08": "Institute under State Act", "09": "Central Open University", "10": "State Open University",
         "11": "State Private Open University", "12": "Institution of Eminence"}

CITY_FIX = {"bangalore": "Bengaluru", "banglore": "Bengaluru", "bengaluru": "Bengaluru", "mysore": "Mysuru",
            "bombay": "Mumbai", "madras": "Chennai", "calcutta": "Kolkata", "gurgaon": "Gurugram",
            "pondicherry": "Puducherry", "trivandrum": "Thiruvananthapuram", "cochin": "Kochi",
            "belgaum": "Belagavi", "mangalore": "Mangaluru", "hubli": "Hubballi", "gulbarga": "Kalaburagi",
            "baroda": "Vadodara", "allahabad": "Prayagraj"}
ACRONYMS = {"IIT", "NIT", "IIIT", "IIM", "IISER", "REVA", "BMS", "PES", "GITAM", "SRM", "VIT", "KLE", "JSS", "KIIT",
            "NIMS", "AIIMS", "ICFAI", "LNM", "MIT", "NMIMS", "SASTRA", "DY", "BN", "ITM", "IES", "RNB", "SGT", "GLA",
            "KL", "KR", "OP", "MGM", "LPU", "UPES", "NIIT", "AMET", "SVKM", "CMR", "GD", "JK", "JIS", "IFTM", "SAGE",
            "ISBM", "AKS", "RKDF", "UKA", "CV", "RIMT", "MATS", "ITS", "IIMT", "NIILM", "AISECT", "LNCT", "BIT", "ASBM",
            "SRK", "PP", "IP", "NRI", "TMU", "IFHE", "IIS", "ISI", "IISC", "NSHM", "MVN", "MRIIRS", "DIT", "IMS", "IEC"}
SMALL = {"of", "and", "the", "for", "in", "at", "on", "de", "da", "&"}

def city_norm(c):
    if not c: return None
    if c.isupper(): c = c.title()
    c = re.sub(r"\s+(Urban|Rural|Suburban|City)$", "", c.strip(), flags=re.I)
    if re.match(r"^Bengaluru\s+(South|North|East|West)$", c, re.I): c = "Bengaluru"
    return CITY_FIX.get(c.lower(), c)

def nice_case(name):
    letters = [ch for ch in name if ch.isalpha()]
    if not letters or sum(ch.isupper() for ch in letters) / len(letters) < 0.8:
        # Mixed case already: just capitalise words that start lowercase ("Jain university").
        return " ".join(w if (i > 0 and w.lower() in SMALL) or not w[:1].islower() else w[:1].upper() + w[1:]
                        for i, w in enumerate(name.split()))
    out = []
    for i, w in enumerate(name.split()):
        core = re.sub(r"[^A-Za-z]", "", w)
        if core.upper() in ACRONYMS or (len(core) <= 4 and core and not re.search(r"[AEIOU]", core.upper())):
            out.append(w.upper())
        elif i > 0 and w.lower() in SMALL:
            out.append(w.lower())
        else:
            out.append("-".join(p[:1].upper() + p[1:].lower() for p in w.split("-")))
    return " ".join(out)

def split_tail(name):
    """'Christ University, Bangalore' → ('Christ University', 'Bangalore')."""
    name = re.sub(r"\s+", " ", name.replace("\u00a0", " ")).strip().rstrip(".,")
    name = re.sub(r"(?i)\buniversity\s*[.]\s*", "University, ", name).strip().rstrip(",")
    m = re.match(r"^(.+?)\s*,\s*([A-Za-z .]+)$", name)
    if m and len(m.group(2).split()) <= 3 and not re.search(r"(?i)universit|institut|college|vidya|academy|foundation|campus", m.group(2)):
        return m.group(1).strip(), m.group(2).strip()
    return name, None

def clean(name, district, unique_heads=None):
    head, tail = split_tail(name)
    # Keep the place in the name when several institutions share the same head (IIT Madras, IIT Delhi…).
    if tail and (unique_heads is None or unique_heads.get(head.lower(), 0) <= 1):
        return nice_case(head), city_norm(tail) or city_norm(district)
    full = f"{head} {tail}" if tail else head
    return nice_case(full), city_norm(tail) or city_norm(district)

FAMOUS = [("Indian Institute of Information Technology", "IIIT"), ("Indian Institute of Technology", "IIT"),
          ("Indian Institute of Management", "IIM"), ("National Institute of Technology", "NIT"),
          ("Indian Institute of Science Education and Research", "IISER"), ("All India Institute of Medical Sciences", "AIIMS"),
          ("National Law University", "NLU"), ("National Institute of Fashion Technology", "NIFT")]

def famous(name):
    """'Indian Institute of Technology Bombay' → 'IIT Bombay'."""
    for long, short in FAMOUS:
        if name.lower().startswith(long.lower()):
            rest = name[len(long):].strip(" ,")
            return [f"{short} {rest}".strip()[:60]]
    return []

def short_from(name):
    m = re.search(r"\(([A-Z][A-Za-z.&]{1,12})\)", name)
    return m.group(1) if m else None

def initials(name):
    words = [w for w in re.split(r"[\s\-]+", re.sub(r"\(.*?\)", "", name)) if w and w.lower() not in SMALL and w[0].isalpha()]
    ini = "".join(w[0] for w in words).upper()
    return ini if 3 <= len(ini) <= 6 else None

def slugify(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s.lower())).strip("-")[:80].strip("-")

def key(s):
    s = s.lower().replace("&", "and").replace("'", "")
    s = re.sub(r"\(.*?\)|[^a-z ]", " ", s)
    s = re.sub(r"\b(the|of|and|deemed|to|be|university|univ)\b", " ", s)
    return " ".join(s.split())

rows, slugs = [], set()
def add(r):
    base = slugify(r["name"])
    slug = base
    if slug in slugs and r.get("city"): slug = slugify(f'{r["name"]} {r["city"]}')
    n = 2
    while slug in slugs:
        slug = f"{base}-{n}"; n += 1
    slugs.add(slug); r["slug"] = slug
    rows.append(r)

india_world = [w for w in world if w["country"] == "India"]
world_keys = {key(w["name"]): w for w in india_world}
used_world = set()

heads = {}
for u in aishe:
    h = split_tail(u["name"])[0].lower()
    heads[h] = heads.get(h, 0) + 1

for u in sorted(aishe, key=lambda x: x["name"]):
    name, city = clean(u["name"], (u.get("district") or {}).get("name"), heads)
    short = short_from(name)
    if short: name = re.sub(r"\s*\(" + re.escape(short) + r"\)", "", name).strip()
    k = key(name)
    # Exact name match only: a near miss (IIT Mandi vs IIT Madras) must never borrow another's email domain.
    match = world_keys.get(k)
    domains, website = [], None
    if match:
        used_world.add(match["name"])
        domains = [d.lower() for d in match.get("domains", [])][:5]
        website = (match.get("web_pages") or [None])[0]
    aliases = [a for a in {initials(name), *famous(name)} if a and a != short]
    add({"name": name, "short_name": short, "aliases": aliases, "kind": "university",
         "category": TYPES.get(u.get("typeId")), "city": city,
         "district": city_norm((u.get("district") or {}).get("name")),
         "state": (u.get("stateCode") or {}).get("name"), "country": "India",
         "website": website, "domains": domains, "aishe_code": f'U-{u["id"]}', "source": "aishe"})

# Indian colleges from the open domain list that AISHE's university list doesn't cover.
aishe_keys = {key(r["name"]) for r in rows}
for w in india_world:
    if w["name"] in used_world: continue
    k = key(w["name"])
    if k in aishe_keys: continue
    name, _ = clean(w["name"], None)
    kind = "university" if re.search(r"(?i)universit|vidyapeeth|vishwavidyalaya", name) else ("institute" if re.search(r"(?i)institute", name) else "college")
    # Not matched to the government list: keep the name, but don't trust its email domain for auto-verification.
    add({"name": name, "short_name": short_from(name), "aliases": [a for a in {initials(name), *famous(name)} if a], "kind": kind,
         "category": None, "city": None, "district": None, "state": city_norm(w.get("state-province")) if w.get("state-province") else None,
         "country": "India", "website": (w.get("web_pages") or [None])[0], "domains": [],
         "aishe_code": None, "source": "inedx"})

# Hand-picked institutions.
existing = {key(r["name"]): r for r in rows}
for c in curated:
    k = key(c["name"])
    if k in existing:  # enrich instead of duplicating
        e = existing[k]
        for f in ("short_name", "website", "city"):
            if c.get(f) and not e.get(f): e[f] = c[f]
        e["aliases"] = sorted(set(e["aliases"]) | set(c.get("aliases", [])))
        continue
    add({"name": c["name"], "short_name": c.get("short_name"), "aliases": c.get("aliases", []), "kind": c.get("kind", "institute"),
         "category": c.get("category"), "city": c.get("city"), "district": None, "state": c.get("state"),
         "country": c.get("country", "India"), "website": c.get("website"), "domains": c.get("domains", []),
         "aishe_code": None, "source": "inedx"})

existing = {key(r["name"]): r for r in rows}

# Universities abroad (for experts' degrees and international institutions).
for w in sorted((w for w in world if w["country"] != "India"), key=lambda x: (x["country"], x["name"])):
    if key(w["name"]) in existing and existing[key(w["name"])]["country"] != "India": continue
    add({"name": re.sub(r"\s+", " ", w["name"]).strip()[:200], "short_name": None, "aliases": [], "kind": "university",
         "category": None, "city": None, "district": None, "state": (w.get("state-province") or None),
         "country": w["country"][:60], "website": (w.get("web_pages") or [None])[0],
         "domains": [d.lower() for d in w.get("domains", [])][:5], "aishe_code": None, "source": "inedx"})

for r in rows:
    if r.get("website") and len(r["website"]) > 300: r["website"] = None
    if r.get("state") and len(r["state"]) > 80: r["state"] = r["state"][:80]
json.dump(rows, open(os.path.join(here, "seed.json"), "w"), ensure_ascii=False)
ind = [r for r in rows if r["country"] == "India"]
print(f"{len(rows)} rows · India {len(ind)} (with email domain: {sum(1 for r in ind if r['domains'])}) · abroad {len(rows)-len(ind)}")
