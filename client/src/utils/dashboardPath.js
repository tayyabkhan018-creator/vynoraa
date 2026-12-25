export function dashboardPath(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'business') return '/business/dashboard';
  if (role === 'influencer') return '/influencer/dashboard';
  return '/';
}
