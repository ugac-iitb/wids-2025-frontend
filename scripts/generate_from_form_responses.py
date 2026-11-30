import csv
import json
import os
import re
import sys

def extract_number_of_mentees(raw_val):
    if not raw_val:
        return None
    raw_val = str(raw_val).strip()
    digits = re.findall(r'\d+', raw_val)
    if not digits:
        return None
    if len(digits) >= 2:
        return int(digits[1])
    return int(digits[0])

def add_form_responses_to_json(csv_path, projects_output_path, mentors_output_path, sync_backend=True):
    print(f"Reading Google Form responses CSV from: {csv_path}")
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"CSV not found at {csv_path}")

    # Load existing projects and mentors if present
    projects = []
    mentors_map = {}

    if os.path.exists(projects_output_path):
        with open(projects_output_path, "r", encoding="utf-8") as f:
            try:
                projects = json.load(f)
            except Exception as e:
                print(f"Warning: Could not read existing projects.json: {e}")
                projects = []

    if os.path.exists(mentors_output_path):
        with open(mentors_output_path, "r", encoding="utf-8") as f:
            try:
                mentors_map = json.load(f)
            except Exception as e:
                print(f"Warning: Could not read existing mentors.json: {e}")
                mentors_map = {}

    existing_titles = {p.get("project_name", "").strip().lower() for p in projects}
    print(f"Found {len(projects)} existing projects in projects.json (starting index: {len(projects) + 1})")

    with open(csv_path, encoding='utf-8') as f:
        reader = csv.reader(f)
        header = next(reader)
        rows = list(reader)

    print(f"Total rows in Form CSV: {len(rows)}")

    next_id = max([p.get("id", 0) for p in projects], default=0) + 1
    added_count = 0

    for row in rows:
        if not row or not any(cell.strip() for cell in row):
            continue

        project_title = row[19].strip() if len(row) > 19 else ""
        if not project_title:
            continue

        # Avoid re-adding if already present
        if project_title.lower() in existing_titles:
            print(f"Skipping duplicate project: {project_title}")
            continue

        project_id = next_id
        next_id += 1

        primary_name = row[2].strip() if len(row) > 2 else ""
        primary_roll = row[3].strip() if len(row) > 3 else ""
        primary_ldap = row[4].strip() if len(row) > 4 else ""
        if primary_ldap and "@" not in primary_ldap:
            primary_ldap = f"{primary_ldap}@iitb.ac.in"
        primary_non_ldap = row[5].strip() if len(row) > 5 and row[5].strip() else (row[1].strip() if len(row) > 1 else "")
        primary_contact = row[6].strip() if len(row) > 6 else ""
        primary_year = row[7].strip() if len(row) > 7 else ""
        primary_dept = row[8].strip() if len(row) > 8 else ""
        primary_degree = row[9].strip() if len(row) > 9 else ""

        has_comentor_raw = row[10].strip().lower() if len(row) > 10 else ""
        has_comentor = has_comentor_raw in ("yes", "y", "true", "t", "1")
        comentor_name = row[11].strip() if len(row) > 11 else ""
        comentor_roll = row[12].strip() if len(row) > 12 else ""
        comentor_ldap = row[13].strip() if len(row) > 13 else ""
        if comentor_ldap and "@" not in comentor_ldap:
            comentor_ldap = f"{comentor_ldap}@iitb.ac.in"
        comentor_non_ldap = row[14].strip() if len(row) > 14 else ""
        comentor_contact = row[15].strip() if len(row) > 15 else ""
        comentor_year = row[16].strip() if len(row) > 16 else ""
        comentor_dept = row[17].strip() if len(row) > 17 else ""
        comentor_degree = row[18].strip() if len(row) > 18 else ""

        if comentor_name and (has_comentor or comentor_name.lower() != primary_name.lower()):
            mentor_name_str = f"{primary_name}, {comentor_name}"
            has_comentor = True
        else:
            mentor_name_str = primary_name

        if comentor_ldap and has_comentor:
            mentor_ldap_str = f"{primary_ldap}, {comentor_ldap}"
        else:
            mentor_ldap_str = primary_ldap

        project_description = row[20].strip() if len(row) > 20 else ""
        domains_raw = row[21].strip() if len(row) > 21 else ""
        project_domains = [d.strip() for d in domains_raw.split(",") if d.strip()]

        cat_col = row[23].strip() if len(row) > 23 and row[23].strip() else (row[22].strip() if len(row) > 22 else "Guided Project")
        if "collaborative" in cat_col.lower():
            project_category = "Collaborative Project"
        else:
            project_category = "Guided Project"

        duration_raw = row[24].strip() if len(row) > 24 else ""
        if duration_raw and "week" not in duration_raw.lower():
            duration_weeks = f"{duration_raw} weeks"
        else:
            duration_weeks = duration_raw

        num_mentees = extract_number_of_mentees(row[26] if len(row) > 26 else None)
        prerequisites = row[27].strip() if len(row) > 27 else ""
        image_drive_link = row[28].strip() if len(row) > 28 else ""

        project_item = {
            "id": project_id,
            "project_name": project_title,
            "mentor_name": mentor_name_str,
            "mentor_ldap_mail": mentor_ldap_str,
            "project_description": project_description,
            "project_domains": project_domains,
            "project_category": project_category,
            "project_duration_weeks": duration_weeks,
            "number_of_mentees": num_mentees,
            "prerequisites": prerequisites,
            "project_image_drive_link": image_drive_link
        }
        projects.append(project_item)
        existing_titles.add(project_title.lower())

        mentor_entry = {
            "project_id": project_id,
            "registration_id": 1000 + project_id,
            "project_title": project_title,
            "primary_mentor": {
                "name": primary_name,
                "roll_no": primary_roll,
                "ldap_email": primary_ldap,
                "non_ldap_email": primary_non_ldap,
                "contact_number": primary_contact,
                "year_of_study": primary_year,
                "academic_department": primary_dept,
                "degree_enrolled": primary_degree
            },
            "has_co_mentor": bool(has_comentor and comentor_name),
            "co_mentor": {
                "name": comentor_name,
                "roll_no": comentor_roll,
                "ldap_email": comentor_ldap,
                "non_ldap_email": comentor_non_ldap,
                "contact_number": comentor_contact,
                "year_of_study": comentor_year,
                "academic_department": comentor_dept,
                "degree_enrolled": comentor_degree
            } if (has_comentor and comentor_name) else None,
            "submission_details": {
                "user_id": None,
                "weekly_time_commitment": row[25].strip() if len(row) > 25 else "",
                "past_project_work": row[29].strip() if len(row) > 29 else "",
                "python_ml_experience": row[30].strip() if len(row) > 30 else "",
                "project_resources_link": row[31].strip() if len(row) > 31 else "",
                "comments_suggestions": row[32].strip() if len(row) > 32 else "",
                "submitted_at": row[0].strip() if len(row) > 0 else ""
            }
        }
        mentors_map[str(project_id)] = mentor_entry
        added_count += 1

    # Save to Frontend
    p_dir = os.path.dirname(projects_output_path)
    if p_dir:
        os.makedirs(p_dir, exist_ok=True)
    with open(projects_output_path, "w", encoding="utf-8") as f:
        json.dump(projects, f, indent=2, ensure_ascii=False)

    m_dir = os.path.dirname(mentors_output_path)
    if m_dir:
        os.makedirs(m_dir, exist_ok=True)
    with open(mentors_output_path, "w", encoding="utf-8") as f:
        json.dump(mentors_map, f, indent=2, ensure_ascii=False)

    print(f"Added {added_count} projects from Form CSV. Total projects now: {len(projects)}")

    # Optionally sync to Backend
    if sync_backend:
        backend_dir = os.path.abspath(
            os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "Backend", "wids-2025-backend", "data")
        )
        if os.path.exists(backend_dir):
            backend_projects = os.path.join(backend_dir, "projects.json")
            backend_mentors = os.path.join(backend_dir, "mentors.json")
            with open(backend_projects, "w", encoding="utf-8") as f:
                json.dump(projects, f, indent=2, ensure_ascii=False)
            with open(backend_mentors, "w", encoding="utf-8") as f:
                json.dump(mentors_map, f, indent=2, ensure_ascii=False)
            print(f"Synced {len(projects)} total projects to Backend: {backend_projects}")

    return projects, mentors_map

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

    # Check CLI argument or fallback to candidate filenames
    if len(sys.argv) > 1 and os.path.exists(sys.argv[1]):
        csv_file = sys.argv[1]
    else:
        candidates = [
            os.path.join(base_dir, "public", "data", "WiDS 6.0_Mentor_Registration_Form_Responses.csv"),
            os.path.join(base_dir, "public", "data", "Wids_6.0_Mentor_Registeration_Form_Responses.csv"),
            os.path.join(base_dir, "public", "data", "WiDS_6.0_Mentor_Registration_Form_Responses.csv"),
        ]
        csv_file = None
        for c in candidates:
            if os.path.exists(c):
                csv_file = c
                break
        if not csv_file:
            print("Error: Could not find WiDS 6.0_Mentor_Registration_Form_Responses.csv in public/data/")
            sys.exit(1)

    projects_json = os.path.join(base_dir, "public", "data", "projects.json")
    mentors_json = os.path.join(base_dir, "public", "data", "mentors.json")

    add_form_responses_to_json(csv_file, projects_json, mentors_json, sync_backend=True)
    print("Done adding Form responses to projects.json and mentors.json.")
