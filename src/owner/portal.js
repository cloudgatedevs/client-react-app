export function ownerPortal() {
  let root = document.getElementById('cloudgate-owner-surfaces');
  if (!root) {
    root = document.createElement('div');
    root.id = 'cloudgate-owner-surfaces';
    root.className = 'cg-app-surface';
    document.body.append(root);
  }
  return root;
}
