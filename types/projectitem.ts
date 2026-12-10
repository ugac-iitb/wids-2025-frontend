export interface Mentor {
  id: number;
  name: string;
  email: string;
  roll_no: string | null;
  is_mentor: boolean;
}

export interface ProjectItem {
  id: number;
  project_domain_1: string;
  project_domain_2: string;
  project_title: string;
  project_description: string;
  difficulty: string;
  project_type: string;
  duration_weeks: number | string;
  weekly_hours: number | string;
  weekly_time_commitment?: string | number | null;
  number_of_mentees: number | null;
  pre_requisites: string;
  project_image: string;
  project_image_drive_link?: string;
  resources_link: string;
  whatsapp_link?: string | null;
  previously_completed: boolean;
  project_experience: string;
  comments: string;
  mentor: Mentor;
  co_mentor: Mentor | null;
  is_wishlisted?: boolean;
  wish_count?: number;
  preference_count?: number;
  sop: string;
  rank?: number | null;
  updated_at: string; // or Date, depending on how you parse it
  mentor_name?: string | null;
  mentor_ldap_email?: string | null;
  project_duration?: string | null;
  prerequisites?: string | null;
}

export interface ProjectResponse {
  ok: boolean;
  project: ProjectItem;
}
