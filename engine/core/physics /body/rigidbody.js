import Vector from '@math/vector.js'

class RigidBody {

    // --- MOVEMENT ---

    static MOVEMENT_THRESHOLD = 0.1
    static ANGULAR_MOVEMENT_THRESHOLD = Math.PI / 180

    // --- SLEEP ---

    static TIME_TO_SLEEP = 0.5
    static LINEAR_SLEEP_THRESHOLD = 35
    static ANGULAR_SLEEP_THRESHOLD = 5
    static SLEEP_DAMPING = 0.9

    // --- WAKE UP ---

    static LINEAR_WAKE_THRESHOLD = 10
    static ANGULAR_WAKE_THRESHOLD = 500

    // --- DAMPING ---

    static LINEAR_DAMPING = 0.98
    static ANGULAR_DAMPING = 0.98
    static REFERENCE_FPS = 60

    constructor({ shape, mass = 1, restitution = 0 }) {

        this.shape = shape
        this.shape.body = this

        this.mass = 0
        this.invertMass = 0
        this.restitution = 0

        this.forceX = 0
        this.forceY = 0
        this.torque = 0

        this.velocityX = 0
        this.velocityY = 0
        this.angularVelocity = 0

        this.momentOfInertia = 0
        this.invertMomentOfInertia = 0

        this.hasMoved = false
        this.deltaX = 0
        this.deltaY = 0
        this.angularDelta = 0

        this.sleepTime = 0
        this.sleeping = false

        this.setMass(mass)
        this.setRestitution(restitution)

    }

    update(deltaTime) {

        if (this.sleeping || this.mass === 0) return

        const isSlow =
            Math.abs(this.velocityX) < RigidBody.LINEAR_SLEEP_THRESHOLD &&
            Math.abs(this.velocityY) < RigidBody.LINEAR_SLEEP_THRESHOLD &&
            Math.abs(this.angularVelocity) < RigidBody.ANGULAR_SLEEP_THRESHOLD

        if (isSlow) {

            this.sleepTime += deltaTime

            this.velocityX *= RigidBody.SLEEP_DAMPING
            this.velocityY *= RigidBody.SLEEP_DAMPING
            this.angularVelocity *= RigidBody.SLEEP_DAMPING

            if (this.sleepTime > RigidBody.TIME_TO_SLEEP) {

                this.sleeping = true

                this.velocityX = 0
                this.velocityY = 0
                this.angularVelocity = 0

                this.clearForces()

                return

            }

        } else {

            this.sleepTime = 0

        }

        // Integrar forças

        const accelerationX = this.forceX * this.invertMass
        const accelerationY = this.forceY * this.invertMass
        const angularAcceleration = 
            this.torque * this.invertMomentOfInertia

        // Integrar velocidades (Semi-Implicit Euler)

        this.velocityX += accelerationX * deltaTime
        this.velocityY += accelerationY * deltaTime
        this.angularVelocity += angularAcceleration * deltaTime

        // Damping

        const dampingExponent =
            deltaTime * RigidBody.REFERENCE_FPS

        const linearDampingFactor = Math.pow(
            RigidBody.LINEAR_DAMPING,
            dampingExponent
        )

        const angularDampingFactor = Math.pow(
            RigidBody.ANGULAR_DAMPING,
            dampingExponent
        )

        this.velocityX *= linearDampingFactor
        this.velocityY *= linearDampingFactor
        this.angularVelocity *= angularDampingFactor

        // Integrar posição e rotação

        this.centerX += this.velocityX * deltaTime
        this.centerY += this.velocityY * deltaTime

        this.rotationAngle +=
            this.angularVelocity * deltaTime

        this.clearForces()

    }

    // --- FORÇAS E IMPULSOS ---

    addForce(x, y) {

        if (this.mass === 0) return this

        this.forceX += x
        this.forceY += y

        return this

    }

    addTorque(torque) {

        if (this.mass === 0) return this

        this.torque += torque

        return this

    }

    clearForces() {

        this.forceX = 0
        this.forceY = 0
        this.torque = 0

        return this

    }

    applyImpulse(x, y, angular = 0) {

        if (this.mass === 0) return this

        if (this.sleeping) {

            if (
                Math.abs(x) > RigidBody.LINEAR_WAKE_THRESHOLD ||
                Math.abs(y) > RigidBody.LINEAR_WAKE_THRESHOLD ||
                Math.abs(angular) > RigidBody.ANGULAR_WAKE_THRESHOLD
            ) {

                this.wakeUp()

            } else {

                return this

            }

        }

        this.velocityX += x * this.invertMass
        this.velocityY += y * this.invertMass

        this.angularVelocity +=
            angular * this.invertMomentOfInertia

        return this

    }

    // --- PROPRIEDADES FÍSICAS ---

    get id() {
        return this.shape.id
    }

    setMass(value) {

        if (value < 0 || !Number.isFinite(value)) {
            throw new Error('Mass must be non-negative and finite')
        }

        this.mass = value
        this.invertMass = value !== 0 ? 1 / value : 0

        this.updateMomentOfInertia()

        return this

    }

    setRestitution(value) {

        if (!Number.isFinite(value) || value < 0 || value > 1) {
            throw new Error('Restitution must be between 0 and 1')
        }

        this.restitution = value

        return this

    }

    // --- VELOCIDADE ---

    getVelocity() {
        return new Vector(this.velocityX, this.velocityY)
    }

    setVelocity(value) {

        this.velocityX = value.x
        this.velocityY = value.y

        return this

    }

    // --- POSIÇÃO E ROTAÇÃO ---

    get centerX() {
        return this.shape.centerX
    }

    set centerX(value) {

        const dx = value - this.shape.centerX

        this.deltaX += dx

        this.hasMoved ||=
            Math.abs(dx) > RigidBody.MOVEMENT_THRESHOLD

        this.shape.centerX = value

    }

    get centerY() {
        return this.shape.centerY
    }

    set centerY(value) {

        const dy = value - this.shape.centerY

        this.deltaY += dy

        this.hasMoved ||=
            Math.abs(dy) > RigidBody.MOVEMENT_THRESHOLD

        this.shape.centerY = value

    }

    getCenter() {
        return this.shape.getCenter()
    }

    setCenter(value) {

        const center = this.getCenter()

        const dx = value.x - center.x
        const dy = value.y - center.y

        this.deltaX += dx
        this.deltaY += dy

        this.hasMoved ||=
            Math.abs(dx) > RigidBody.MOVEMENT_THRESHOLD ||
            Math.abs(dy) > RigidBody.MOVEMENT_THRESHOLD

        this.shape.setCenter(value)

        return this

    }

    get rotationAngle() {
        return this.shape.rotationAngle
    }

    set rotationAngle(value) {

        const delta = value - this.shape.rotationAngle

        this.angularDelta += delta

        this.hasMoved ||=
            Math.abs(delta) > RigidBody.ANGULAR_MOVEMENT_THRESHOLD

        this.shape.rotationAngle = value

    }

    // --- MOMENTO DE INÉRCIA ---

    updateMomentOfInertia() {

        if (this.mass === 0) {

            this.momentOfInertia = 0
            this.invertMomentOfInertia = 0

            return this

        }

        const corners = this.shape.getLocalCorners()

        let area = 0
        let inertia = 0

        for (let i = 0; i < corners.length; i++) {

            const p0 = corners[i]
            const p1 = corners[(i + 1) % corners.length]

            const cross = p0.cross(p1)

            const dot0 = p0.dot(p0)
            const dot1 = p0.dot(p1)
            const dot2 = p1.dot(p1)

            area += cross

            inertia += cross * (dot0 + dot1 + dot2)

        }

        area = Math.abs(area) * 0.5

        if (area <= 0 || !Number.isFinite(area)) {
            throw new Error('Invalid polygon area')
        }

        const density = this.mass / area

        const momentOfInertia =
            Math.abs((density / 12) * inertia)

        if (!Number.isFinite(momentOfInertia)) {
            throw new Error('Invalid moment of inertia')
        }

        this.momentOfInertia = momentOfInertia

        this.invertMomentOfInertia =
            momentOfInertia !== 0 ? 1 / momentOfInertia : 0

        return this

    }

    // --- ESTADO ---

    markAsMoved() {

        this.hasMoved = true

        return this

    }

    clearMoved() {

        this.hasMoved = false

        this.deltaX = 0
        this.deltaY = 0
        this.angularDelta = 0

        return this

    }

    wakeUp() {

        this.sleeping = false
        this.sleepTime = 0

        return this

    }

}

export default RigidBody