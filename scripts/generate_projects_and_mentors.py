import csv
import json
import os
import re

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

def convert_csv_to_json(csv_path, projects_output_path, mentors_output_path):
    print(f"Reading CSV from: {csv_path}")
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"CSV not found at {csv_path}")

    with open(csv_path, encoding='utf-8') as f:
        reader = csv.DictReader(f)
        rows = list(reader)

    print(f"Total rows in CSV: {len(rows)}")

    projects = []
    mentors_map = {}

    for idx, r in enumerate(rows, start=1):
        project_id = idx
        reg_id = int(r.get("id")) if r.get("id") and r.get("id").isdigit() else idx
        
        project_name = (r.get("project_title") or "").strip()
        
        primary_name = (r.get("name") or "").strip()
        primary_ldap = (r.get("ldap_email") or "").strip()
        primary_roll = (r.get("roll_no") or "").strip()
        
        has_comentor = (r.get("co_mentor") or "").strip().lower() in ("yes", "y", "true", "t", "1")
        comentor_name = (r.get("comentor_name") or "").strip()
        comentor_ldap = (r.get("comentor_ldap_email") or "").strip()
        comentor_roll = (r.get("comentor_roll_no") or "").strip()
        
        if comentor_name and (has_comentor or comentor_name.lower() != primary_name.lower()):
            mentor_name_str = f"{primary_name}, {comentor_name}"
            has_comentor = True
        else:
            mentor_name_str = primary_name

        if comentor_ldap and has_comentor:
            mentor_ldap_str = f"{primary_ldap}, {comentor_ldap}"
        else:
            mentor_ldap_str = primary_ldap

        domains_raw = r.get("domains") or ""
        project_domains = [d.strip() for d in domains_raw.split(",") if d.strip()]

        category_raw = (r.get("project_category") or "Guided Project").strip()
        if "collaborative" in category_raw.lower():
            project_category = "Collaborative Project"
        else:
            project_category = "Guided Project"

        duration_weeks = (r.get("duration_weeks") or "").strip()
        num_mentees = extract_number_of_mentees(r.get("num_mentees"))
        project_description = (r.get("project_description") or "").strip()
        prerequisites = (r.get("prerequisites") or "").strip()
        image_drive_link = (r.get("image_drive_link") or "").strip()

        project_item = {
            "id": project_id,
            "project_name": project_name,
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

        mentor_entry = {
            "project_id": project_id,
            "registration_id": reg_id,
            "project_title": project_name,
            "primary_mentor": {
                "name": primary_name,
                "roll_no": primary_roll,
                "ldap_email": primary_ldap,
                "non_ldap_email": (r.get("non_ldap_email") or "").strip(),
                "contact_number": (r.get("contact_number") or "").strip(),
                "year_of_study": (r.get("year_of_study") or "").strip(),
                "academic_department": (r.get("academic_department") or "").strip(),
                "degree_enrolled": (r.get("degree_enrolled") or "").strip()
            },
            "has_co_mentor": bool(has_comentor and comentor_name),
            "co_mentor": {
                "name": comentor_name,
                "roll_no": comentor_roll,
                "ldap_email": comentor_ldap,
                "non_ldap_email": (r.get("comentor_non_ldap_email") or "").strip(),
                "contact_number": (r.get("comentor_contact_number") or "").strip(),
                "year_of_study": (r.get("comentor_year_of_study") or "").strip(),
                "academic_department": (r.get("comentor_academic_department") or "").strip(),
                "degree_enrolled": (r.get("comentor_degree_enrolled") or "").strip()
            } if (has_comentor and comentor_name) else None,
            "submission_details": {
                "user_id": int(r.get("user_id")) if r.get("user_id") and r.get("user_id").isdigit() else None,
                "weekly_time_commitment": (r.get("weekly_time_commitment") or "").strip(),
                "past_project_work": (r.get("past_project_work") or "").strip(),
                "python_ml_experience": (r.get("python_ml_experience") or "").strip(),
                "project_resources_link": (r.get("project_resources_link") or "").strip(),
                "comments_suggestions": (r.get("comments_suggestions") or "").strip(),
                "submitted_at": (r.get("submitted_at") or "").strip()
            }
        }
        mentors_map[str(project_id)] = mentor_entry

    os.makedirs(os.path.dirname(projects_output_path), exist_ok=True)
    with open(projects_output_path, "w", encoding="utf-8") as f:
        json.dump(projects, f, indent=2, ensure_ascii=False)

    os.makedirs(os.path.dirname(mentors_output_path), exist_ok=True)
    with open(mentors_output_path, "w", encoding="utf-8") as f:
        json.dump(mentors_map, f, indent=2, ensure_ascii=False)

    return projects, mentors_map

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    csv_file = os.path.join(base_dir, "public", "data", "wids_mentor_regs_final.csv")
    projects_json = os.path.join(base_dir, "public", "data", "projects.json")
    mentors_json = os.path.join(base_dir, "public", "data", "mentors.json")

    convert_csv_to_json(csv_file, projects_json, mentors_json)
    print("Done generating projects.json and mentors.json in Frontend.")
