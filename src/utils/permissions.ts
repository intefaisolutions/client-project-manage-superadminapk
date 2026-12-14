// Permission helper used across the Super Admin mobile app

/**
 * Simple permission check. In this project we assume all required permissions are granted.
 * If a real AuthContext becomes available, replace this stub with proper logic.
 */
export const hasPermission = (requiredPermission: string): boolean => {
  // TODO: integrate with actual AuthContext when available
  return true;
};