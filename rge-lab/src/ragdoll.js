export function createActiveRagdoll({ bodies = [], stiffness = 45, damping = 8 } = {}) {
  return { bodies, stiffness, damping, enabled: false, enable() { this.enabled = true }, disable() { this.enabled = false }, fixedUpdate(dt) { if (!this.enabled) return; for (const part of bodies) part.motor?.(stiffness, damping, dt) } }
}
