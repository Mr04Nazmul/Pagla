# API
Engine({hz,maxSteps}) owns the simulation clock. register(name,system)
adds a unique ordered system with optional fixedUpdate(dt,tick), render(alpha),
and dispose methods. advance(elapsedSeconds) runs up to maxSteps and tracks time
discarded when frames stall. dispose releases systems in reverse order.
createPhysics(gravity) constructs one Rapier world. Register the result with
the engine. Physics owns the world and its event queue. Bind a rigid body
to a Three.js object with bind(body,object), remove through remove(body),
and listen to collision events on physics.events. Object transforms for
bindings are in world space. Use unparented render objects or identity parents.
