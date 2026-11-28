import mentorsData from "@/public/data/mentors.json";

/**
 * Extracts all unique mentor emails and roll numbers from mentors.json.
 */
export const getApprovedMentorIdentifiers = (): Set<string> => {
  const identifiers = new Set<string>();
  const entries = Object.values(mentorsData as Record<string, any>);

  for (const item of entries) {
    const p = item?.primary_mentor;
    if (p) {
      if (p.ldap_email) identifiers.add(p.ldap_email.toLowerCase().trim());
      if (p.non_ldap_email) identifiers.add(p.non_ldap_email.toLowerCase().trim());
      if (p.roll_no) identifiers.add(p.roll_no.toLowerCase().trim());
    }
    const c = item?.co_mentor;
    if (c) {
      if (c.ldap_email) identifiers.add(c.ldap_email.toLowerCase().trim());
      if (c.non_ldap_email) identifiers.add(c.non_ldap_email.toLowerCase().trim());
      if (c.roll_no) identifiers.add(c.roll_no.toLowerCase().trim());
    }
  }

  return identifiers;
};

/**
 * Checks whether the current user is an approved mentor from mentors.json.
 */
export const isApprovedMentor = (user: any): boolean => {
  if (!user) return false;
  const identifiers = getApprovedMentorIdentifiers();

  const email = (user.email || "").toLowerCase().trim();
  const roll = (user.roll_no || "").toLowerCase().trim();
  const ldap = (user.ldap_email || user.username || "").toLowerCase().trim();

  if (email && identifiers.has(email)) return true;
  if (roll && identifiers.has(roll)) return true;
  if (ldap && identifiers.has(ldap)) return true;

  // Also check if email without @iitb.ac.in matches roll_no or vice-versa
  if (email.includes("@")) {
    const localPart = email.split("@")[0].toLowerCase().trim();
    if (identifiers.has(localPart)) return true;
  }

  return false;
};
