/**
 * Checks whether the current user is an approved mentor.
 * In the backend, all approved mentors have is_mentor = True on their user profile.
 */
export const isApprovedMentor = (user: any): boolean => {
  if (!user) return false;
  return Boolean(user.is_mentor || user.is_staff || user.is_superuser);
};
