import Vector from '@math/vector.js'

class CollisionResolver {

    // --- CONFIGURAÇÕES ---

    static FRICTION_COEFFICIENT = 0.5
    static TANGENT_THRESHOLD = 0.5
    static MIN_FRICTION_IMPULSE = 0.01

    static CORRECTION_PERCENT = 0.8
    static PENETRATION_SLOP = 0.3

    constructor() {
        this.collisions = new Map()
    }

    addCollision(shapeA, shapeB, mtv, contact = null) {

        const a = shapeA.body
        const b = shapeB.body

        if (!a || !b || a === b || !mtv) return this

        const pairId = a.id < b.id
            ? `${a.id}:${b.id}`
            : `${b.id}:${a.id}`

        if (!this.collisions.has(pairId)) {
            this.collisions.set(pairId, {
                a,
                b,
                mtv,
                contact
            })
        }

        return this

    }

    clear() {
        this.collisions.clear()
        return this
    }

    run() {

        for (const { a, b, mtv, contact } of this.collisions.values()) {
            this.resolveCollision(a, b, mtv, contact)
        }

        this.clear()

        return this

    }

    resolveCollision(a, b, mtv, contact = null) {

        if (a.sleeping && b.sleeping) return

        const totalInvMass = a.invertMass + b.invertMass

        if (totalInvMass === 0) return

        const penetration = Math.hypot(mtv.x, mtv.y)

        if (penetration === 0 || !Number.isFinite(penetration)) return

        let normal = new Vector(
            mtv.x / penetration,
            mtv.y / penetration
        )

        const centerA = a.getCenter()
        const centerB = b.getCenter()

        const delta = new Vector(
            centerB.x - centerA.x,
            centerB.y - centerA.y
        )

        // Orientar a normal de A para B

        if (normal.dot(delta) < 0) {
            normal = new Vector(-normal.x, -normal.y)
        }

        // Selecionar o tipo de resolução

        if (contact) {
            this.angularResolver(a, b, normal, contact)
        } else {
            this.linearResolver(a, b, normal)
        }

        this.correctPosition(a, b, normal, penetration)

    }

    // --- RESOLUÇÃO LINEAR ---

    linearResolver(a, b, normal) {

        const ra = new Vector(0, 0)
        const rb = new Vector(0, 0)

        this.resolveImpulse(a, b, normal, ra, rb)

    }

    // --- RESOLUÇÃO ANGULAR ---

    angularResolver(a, b, normal, contact) {

        const centerA = a.getCenter()
        const centerB = b.getCenter()

        const ra = new Vector(
            contact.x - centerA.x,
            contact.y - centerA.y
        )

        const rb = new Vector(
            contact.x - centerB.x,
            contact.y - centerB.y
        )

        this.resolveImpulse(a, b, normal, ra, rb)

    }

    // --- VELOCIDADE RELATIVA ---

    getRelativeVelocity(a, b, ra, rb) {

        const velocityAX =
            a.velocityX - a.angularVelocity * ra.y

        const velocityAY =
            a.velocityY + a.angularVelocity * ra.x

        const velocityBX =
            b.velocityX - b.angularVelocity * rb.y

        const velocityBY =
            b.velocityY + b.angularVelocity * rb.x

        return new Vector(
            velocityBX - velocityAX,
            velocityBY - velocityAY
        )

    }

    // --- MASSA EFETIVA INVERSA ---

    getInverseEffectiveMass(a, b, ra, rb, axis) {

        const raCross = ra.cross(axis)
        const rbCross = rb.cross(axis)

        return a.invertMass + b.invertMass +
            (raCross ** 2) * a.invertMomentOfInertia +
            (rbCross ** 2) * b.invertMomentOfInertia

    }

    // --- IMPULSOS ---

    applyImpulse(a, b, impulse, ra, rb) {

        const angularA = ra.cross(impulse)
        const angularB = rb.cross(impulse)

        if (a.invertMass > 0) {

            if (a.sleeping) a.wakeUp()

            a.applyImpulse(
                -impulse.x,
                -impulse.y,
                -angularA
            )

        }

        if (b.invertMass > 0) {

            if (b.sleeping) b.wakeUp()

            b.applyImpulse(
                impulse.x,
                impulse.y,
                angularB
            )

        }

    }

    resolveImpulse(a, b, normal, ra, rb) {

        const rv = this.getRelativeVelocity(a, b, ra, rb)

        const velocityAlongNormal = rv.dot(normal)

        // Objetos já estão se afastando

        if (velocityAlongNormal >= 0) return

        const inverseEffectiveMass =
            this.getInverseEffectiveMass(a, b, ra, rb, normal)

        if (inverseEffectiveMass <= 0) return

        const restitution = Math.min(
            a.restitution,
            b.restitution
        )

        const j =
            -(1 + restitution) *
            velocityAlongNormal /
            inverseEffectiveMass

        const impulse = new Vector(
            normal.x * j,
            normal.y * j
        )

        this.applyImpulse(a, b, impulse, ra, rb)

        this.resolveFriction(a, b, normal, ra, rb, j)

    }

    // --- ATRITO ---

    resolveFriction(a, b, normal, ra, rb, j) {

        const rv = this.getRelativeVelocity(a, b, ra, rb)

        const projection = rv.dot(normal)

        let tangent = new Vector(
            rv.x - normal.x * projection,
            rv.y - normal.y * projection
        )

        const magnitude = Math.hypot(tangent.x, tangent.y)

        if (magnitude <= CollisionResolver.TANGENT_THRESHOLD) {
            return
        }

        tangent = new Vector(
            tangent.x / magnitude,
            tangent.y / magnitude
        )

        const inverseEffectiveMass =
            this.getInverseEffectiveMass(a, b, ra, rb, tangent)

        if (inverseEffectiveMass <= 0) return

        const jt = -rv.dot(tangent) / inverseEffectiveMass

        const maxFriction =
            j * CollisionResolver.FRICTION_COEFFICIENT

        const clampedJt = Math.max(
            -maxFriction,
            Math.min(jt, maxFriction)
        )

        if (Math.abs(clampedJt) <=
            CollisionResolver.MIN_FRICTION_IMPULSE) {
            return
        }

        const frictionImpulse = new Vector(
            tangent.x * clampedJt,
            tangent.y * clampedJt
        )

        this.applyImpulse(a, b, frictionImpulse, ra, rb)

    }

    // --- CORREÇÃO POSICIONAL ---

    correctPosition(a, b, normal, penetration) {

        const totalInvMass = a.invertMass + b.invertMass

        if (totalInvMass === 0) return

        const magnitude = Math.max(
            penetration - CollisionResolver.PENETRATION_SLOP,
            0
        ) / totalInvMass * CollisionResolver.CORRECTION_PERCENT

        if (magnitude === 0) return

        const correctionX = normal.x * magnitude
        const correctionY = normal.y * magnitude

        if (a.invertMass > 0) {

            const center = a.getCenter()

            a.setCenter(new Vector(
                center.x - correctionX * a.invertMass,
                center.y - correctionY * a.invertMass
            ))

        }

        if (b.invertMass > 0) {

            const center = b.getCenter()

            b.setCenter(new Vector(
                center.x + correctionX * b.invertMass,
                center.y + correctionY * b.invertMass
            ))

        }

    }

}

export default CollisionResolver