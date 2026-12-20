export class Engine {
  #systems = new Map()
  #accumulator = 0
  #disposed = false
  constructor({hz = 60, maxSteps = 5} = {}) {
    if (!Number.isFinite(hz) || hz <= 0 || !Number.isInteger(maxSteps) || maxSteps < 1)
      throw new RangeError('Invalid simulation clock')
    this.stepSeconds = 1 / hz
    this.maxSteps = maxSteps
    this.ticks = 0
    this.droppedSeconds = 0
    this.events = new EventTarget()
  }
  register(name, system) {
    if (this.#disposed || this.#systems.has(name)) throw new Error('System cannot be registered: ' + name)
    this.#systems.set(name, system)
    return system
  }
  advance(elapsedSeconds) {
    if (this.#disposed || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 0)
      throw new RangeError('Invalid frame')
    const budget = this.maxSteps * this.stepSeconds
    const available = this.#accumulator + elapsedSeconds
    this.droppedSeconds += Math.max(0, available - budget)
    this.#accumulator = Math.min(available, budget)
    const systems = [...this.#systems.values()]
    while (this.#accumulator + 1e-12 >= this.stepSeconds) {
      for (const system of systems) system.fixedUpdate?.(this.stepSeconds, this.ticks)
      this.ticks++
      this.#accumulator = Math.max(0, this.#accumulator - this.stepSeconds)
    }
    const alpha = this.#accumulator / this.stepSeconds
    for (const system of systems) system.render?.(alpha)
    return alpha
  }
  dispose() {
    if (this.#disposed) return
    this.#disposed = true
    const errors = []
    for (const system of [...this.#systems.values()].reverse()) {
      try { system.dispose?.() } catch (error) { errors.push(error) }
    }
    this.#systems.clear()
    if (errors.length) throw new AggregateError(errors, 'Engine disposal failed')
  }
}
