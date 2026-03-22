#!/usr/bin/env python3
"""
Generate src/data/chicago.js from Chicago Data Portal budget CSVs.

Sources:
  FY2024: https://data.cityofchicago.org/api/views/x394-e874/rows.csv
  FY2023: https://data.cityofchicago.org/api/views/xbjh-7zvh/rows.csv

Hierarchy:
  Level 0 – Visual category (Public Safety, Infrastructure, etc.)
  Level 1 – OMB department (Chicago Police Department, etc.)
  Level 2 – Appropriation authority (bureau / sub-unit within dept)
  Level 3 – Finance General only: Pensions | Debt Service | Benefits | Other
"""

import csv
import re
import json
from collections import defaultdict

# ── helpers ──────────────────────────────────────────────────────────────────

def parse_amount(s):
    return float(s.replace(',', '').replace('$', '').strip() or 0)

def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


# ── category definitions ─────────────────────────────────────────────────────

CATEGORIES = {
    'public-safety': {
        'name': 'Public Safety',
        'color': '#FF4757',
        'icon': '🛡️',
        'description': 'Police, fire, emergency management, and civilian accountability.',
    },
    'infrastructure': {
        'name': 'Infrastructure & Transit',
        'color': '#FFA502',
        'icon': '🏗️',
        'description': 'Aviation, transportation, water, sanitation, and fleet operations.',
    },
    'health-human-services': {
        'name': 'Health & Human Services',
        'color': '#A29BFE',
        'icon': '❤️',
        'description': 'Public health, housing, family support, and disability services.',
    },
    'education-culture': {
        'name': 'Education & Culture',
        'color': '#2196F3',
        'icon': '📚',
        'description': 'Public library, cultural affairs, and animal care.',
    },
    'economic-development': {
        'name': 'Economic Development',
        'color': '#26de81',
        'icon': '📈',
        'description': 'Planning, development, and business affairs.',
    },
    'administration': {
        'name': 'City Administration',
        'color': '#778CA3',
        'icon': '🏛️',
        'description': 'Executive, legislative, finance, law, technology, and oversight.',
    },
    'debt-pension': {
        'name': 'Debt, Pensions & Central',
        'color': '#B2BEC3',
        'icon': '📉',
        'description': 'Pension contributions, bond debt service, employee benefits, and central appropriations — '
                       'the largest single line in the Chicago budget.',
    },
}

# Category sort order (for consistent display)
CATEGORY_ORDER = [
    'public-safety', 'infrastructure', 'health-human-services',
    'education-culture', 'economic-development', 'administration', 'debt-pension',
]

# ── department → category mapping ────────────────────────────────────────────

DEPT_CATEGORY = {
    'Chicago Police Department':                          'public-safety',
    'Chicago Fire Department':                            'public-safety',
    'Office of Emergency Management and Communications':  'public-safety',
    'Office of Public Safety Administration':             'public-safety',
    'Civilian Office of Police Accountability':           'public-safety',
    'Community Commission for Public Safety and Accountability': 'public-safety',
    'Chicago Police Board':                               'public-safety',

    'Chicago Department of Aviation':                     'infrastructure',
    'Chicago Department of Transportation':               'infrastructure',
    'Department of Water Management':                     'infrastructure',
    'Department of Streets and Sanitation':               'infrastructure',
    'Department of Fleet and Facility Management':        'infrastructure',
    'Department of Assets  Information  and Services':    'infrastructure',  # FY2023 name

    'Chicago Department of Public Health':                'health-human-services',
    'Department of Family and Support Services':          'health-human-services',
    'Department of Housing':                              'health-human-services',
    "Mayor's Office for People with Disabilities":        'health-human-services',

    'Chicago Public Library':                             'education-culture',
    'Department of Cultural Affairs and Special Events':  'education-culture',
    'Chicago Animal Care and Control':                    'education-culture',

    'Department of Planning and Development':             'economic-development',
    'Department of Business Affairs and Consumer Protection': 'economic-development',

    'Office of the Mayor':                                'administration',
    'City Council':                                       'administration',
    'Department of Finance':                              'administration',
    'Department of Law':                                  'administration',
    'Department of Human Resources':                      'administration',
    'Department of Technology and Innovation':            'administration',
    'Department of Buildings':                            'administration',
    'Department of Procurement Services':                 'administration',
    'Office of Inspector General':                        'administration',
    'Office of City Clerk':                               'administration',
    "City Treasurer's Office":                            'administration',
    'Office of Budget and Management':                    'administration',
    'Board of Election Commissioners':                    'administration',
    'Department of Administrative Hearings':              'administration',
    'Board of Ethics':                                    'administration',
    'License Appeal Commission':                          'administration',
    'Chicago Commission on Human Relations':              'administration',
    'Department of Environment':                          'administration',
    'Office of Climate and Environmental Equity':         'administration',  # FY2023 name → Dept of Environment

    'Finance General':                                    'debt-pension',
}

DEPT_ICON = {
    'Chicago Police Department':                          '👮',
    'Chicago Fire Department':                            '🚒',
    'Office of Emergency Management and Communications':  '📡',
    'Office of Public Safety Administration':             '🔐',
    'Civilian Office of Police Accountability':           '🔍',
    'Community Commission for Public Safety and Accountability': '🤝',
    'Chicago Police Board':                               '📋',

    'Chicago Department of Aviation':                     '✈️',
    'Chicago Department of Transportation':               '🛣️',
    'Department of Water Management':                     '💧',
    'Department of Streets and Sanitation':               '🗑️',
    'Department of Fleet and Facility Management':        '🔧',
    'Department of Assets  Information  and Services':    '🔧',

    'Chicago Department of Public Health':                '🏥',
    'Department of Family and Support Services':          '👨‍👩‍👧',
    'Department of Housing':                              '🏠',
    "Mayor's Office for People with Disabilities":        '♿',

    'Chicago Public Library':                             '📖',
    'Department of Cultural Affairs and Special Events':  '🎨',
    'Chicago Animal Care and Control':                    '🐾',

    'Department of Planning and Development':             '🏙️',
    'Department of Business Affairs and Consumer Protection': '🏪',

    'Office of the Mayor':                                '🏢',
    'City Council':                                       '🗳️',
    'Department of Finance':                              '💰',
    'Department of Law':                                  '⚖️',
    'Department of Human Resources':                      '👥',
    'Department of Technology and Innovation':            '💻',
    'Department of Buildings':                            '🏗️',
    'Department of Procurement Services':                 '📦',
    'Office of Inspector General':                        '🔎',
    'Office of City Clerk':                               '📝',
    "City Treasurer's Office":                            '🏦',
    'Office of Budget and Management':                    '📊',
    'Board of Election Commissioners':                    '🗳️',
    'Department of Administrative Hearings':              '🔨',
    'Board of Ethics':                                    '⚖️',
    'License Appeal Commission':                          '📜',
    'Chicago Commission on Human Relations':              '🌐',
    'Department of Environment':                          '🌿',
    'Office of Climate and Environmental Equity':         '🌿',

    'Finance General':                                    '📉',
}

# Finance General → sub-bucket classification
def fg_bucket(acct_desc):
    d = acct_desc.lower()
    if any(k in d for k in ['annuity', 'pension', 'retirement']):
        return 'pensions'
    if any(k in d for k in ['bond', 'note', 'interest on', 'payment of bonds', 'payment on loan',
                              'interest on loan', 'certificate', 'bond fee']):
        return 'debt'
    if any(k in d for k in ['hospital', 'medical', 'hmo', 'dental', 'life insurance',
                              'workers\' comp', 'workers compensation', 'annuitant',
                              'medicare', 'social security', 'deferred comp',
                              'tuition', 'physical exam']):
        return 'benefits'
    return 'central'

FG_BUCKETS = {
    'pensions': {
        'id': 'fg-pensions',
        'name': 'Pension Contributions',
        'icon': '👴',
        'description': 'Required contributions to four city employee pension funds: Municipal, Police, Fire, and Laborers.',
    },
    'debt': {
        'id': 'fg-debt',
        'name': 'Bond & Debt Service',
        'icon': '🏦',
        'description': 'Principal and interest payments on outstanding general obligation bonds, term notes, and loans.',
    },
    'benefits': {
        'id': 'fg-benefits',
        'name': 'Employee Benefits & Insurance',
        'icon': '🩺',
        'description': 'Health insurance, HMO premiums, dental, workers\' compensation, Medicare, and deferred compensation.',
    },
    'central': {
        'id': 'fg-central',
        'name': 'Central Appropriations',
        'icon': '🏛️',
        'description': 'New arrivals services, emergency medical transportation, wage adjustments, IT services, legal judgments, and other central city costs.',
    },
}


# ── load one CSV year ─────────────────────────────────────────────────────────

def load_year(path, amount_col):
    """
    Returns dict: {dept_name: {authority_name: total_amount, ...}, ...}
    Plus Finance General broken into buckets.
    """
    depts = defaultdict(lambda: defaultdict(float))
    fg_buckets = defaultdict(float)  # bucket_key -> amount

    with open(path, newline='', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            dept = row['DEPARTMENT DESCRIPTION'].strip()
            auth = row['APPROPRIATION AUTHORITY DESCRIPTION'].strip()
            acct = row['APPROPRIATION ACCOUNT DESCRIPTION'].strip()
            amt  = parse_amount(row[amount_col])

            if dept == 'Finance General':
                bucket = fg_bucket(acct)
                fg_buckets[bucket] += amt
            else:
                depts[dept][auth] += amt

    return depts, fg_buckets


# ── build the tree for one year ───────────────────────────────────────────────

def build_year(depts_raw, fg_buckets, year, population, source):
    # Group departments by category
    by_cat = defaultdict(list)  # cat_id -> list of (dept_name, authorities_dict)

    for dept_name, auths in depts_raw.items():
        cat = DEPT_CATEGORY.get(dept_name)
        if cat is None:
            # Unknown department — drop with a warning
            total = sum(auths.values())
            print(f"  [WARN] unmapped dept: {dept_name!r} (${total/1e6:.1f}M) — skipped")
            continue
        by_cat[cat].append((dept_name, auths))

    # Finance General as a single "department" under debt-pension
    fg_total = sum(fg_buckets.values())
    by_cat['debt-pension'].append(('Finance General', {'__fg__': fg_total}))

    # Build category nodes
    category_nodes = []
    for cat_id in CATEGORY_ORDER:
        cat_meta = CATEGORIES[cat_id]
        dept_list = by_cat.get(cat_id, [])

        dept_nodes = []
        for dept_name, auths in sorted(dept_list, key=lambda x: -sum(x[1].values())):
            dept_total = sum(auths.values())
            dept_icon  = DEPT_ICON.get(dept_name, '🏢')
            dept_color = cat_meta['color']
            dept_id    = slug(dept_name)

            # Build authority sub-nodes
            if dept_name == 'Finance General':
                # Use pre-computed buckets as sub-departments
                sub_nodes = []
                for bkey in ['pensions', 'debt', 'benefits', 'central']:
                    bamt = fg_buckets.get(bkey, 0)
                    if bamt < 1_000:
                        continue
                    bmeta = FG_BUCKETS[bkey]
                    sub_nodes.append({
                        'id':          bmeta['id'],
                        'name':        bmeta['name'],
                        'amount':      round(bamt),
                        'color':       cat_meta['color'],
                        'icon':        bmeta['icon'],
                        'description': bmeta['description'],
                        'departments': [],
                    })
            else:
                sub_nodes = []
                for auth_name, auth_amt in sorted(auths.items(), key=lambda x: -x[1]):
                    if auth_amt < 1_000:
                        continue
                    sub_nodes.append({
                        'id':          slug(dept_id + '-' + auth_name),
                        'name':        auth_name,
                        'amount':      round(auth_amt),
                        'color':       cat_meta['color'],
                        'icon':        dept_icon,
                        'description': '',
                        'departments': [],
                    })

            dept_nodes.append({
                'id':          dept_id,
                'name':        dept_name if dept_name != 'Department of Assets  Information  and Services'
                               else 'Dept of Assets, Information & Services',
                'amount':      round(dept_total),
                'color':       dept_color,
                'icon':        dept_icon,
                'description': '',
                'departments': sub_nodes,
            })

        # dept_list already includes Finance General (with {'__fg__': fg_total}) for debt-pension
        cat_total = sum(sum(auths.values()) for _, auths in dept_list)

        category_nodes.append({
            'id':          cat_id,
            'name':        cat_meta['name'],
            'amount':      round(cat_total),
            'color':       cat_meta['color'],
            'icon':        cat_meta['icon'],
            'description': cat_meta['description'],
            'departments': dept_nodes,
        })

    grand_total = sum(n['amount'] for n in category_nodes)

    return {
        'year':        year,
        'city':        'Chicago',
        'state':       'IL',
        'population':  population,
        'totalBudget': grand_total,
        'source':      source,
        'departments': category_nodes,
    }


# ── main ──────────────────────────────────────────────────────────────────────

def main():
    print("Loading FY2024...")
    depts_2024, fg_2024 = load_year('/tmp/chicago_2024.csv', '2024 ORDINANCE (AMOUNT $)')

    print("Loading FY2023...")
    depts_2023, fg_2023 = load_year('/tmp/chicago_2023.csv', '2023 ORDINANCE (AMOUNT $)')

    print("\nBuilding FY2024 tree...")
    y2024 = build_year(
        depts_2024, fg_2024,
        year=2024,
        population=2_696_555,
        source='City of Chicago FY2024 Budget Ordinance — data.cityofchicago.org (x394-e874)',
    )

    print("Building FY2023 tree...")
    y2023 = build_year(
        depts_2023, fg_2023,
        year=2023,
        population=2_696_555,
        source='City of Chicago FY2023 Budget Ordinance — data.cityofchicago.org (xbjh-7zvh)',
    )

    datasets = [y2024, y2023]  # newest first

    # Verify totals
    for ds in datasets:
        print(f"\nFY{ds['year']} total: ${ds['totalBudget']/1e9:.3f}B  ({len(ds['departments'])} categories)")
        for cat in ds['departments']:
            print(f"  {cat['icon']} {cat['name']}: ${cat['amount']/1e6:.0f}M  ({len(cat['departments'])} depts)")

    # Serialize to JS
    js_data = json.dumps(datasets, indent=2, ensure_ascii=False)

    out_path = '/Users/pratik/civic-clarity/src/data/chicago.js'
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write('// Auto-generated by scripts/generate_chicago_data.py\n')
        f.write('// Sources: Chicago Data Portal FY2024 (x394-e874) and FY2023 (xbjh-7zvh)\n')
        f.write('export const CHICAGO = ')
        f.write(js_data)
        f.write('\n')

    print(f"\nWrote {out_path}")


if __name__ == '__main__':
    main()
