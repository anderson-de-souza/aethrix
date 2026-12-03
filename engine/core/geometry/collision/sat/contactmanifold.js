
import Vector from '@math/vector.js'

class ContactManifold {

    static EPSILON = 1e-7

    static getContacts(a, b, mtv) {

        if (!mtv) return []

        const depth = Math.hypot(mtv.x, mtv.y)

        if (!Number.isFinite(depth) || depth === 0) {
            return []
        }

        const normal = new Vector(
            -mtv.x / depth,
            -mtv.y / depth
        )

        const opposite = new Vector(
            -normal.x,
            -normal.y
        )

        const faceA = this.getFace(a.vertices, normal)
        const faceB = this.getFace(b.vertices, opposite)

        if (!faceA || !faceB) return []

        // Selecionar a face de referência

        const referenceIsA =
            faceA.alignment >= faceB.alignment

        const reference = referenceIsA
            ? faceA
            : faceB

        const incidentVertices = referenceIsA
            ? b.vertices
            : a.vertices

        // Tratamento alternativo para casos sem
        // uma face alinhada à normal de colisão

        if (reference.alignment < 1 - this.EPSILON) {
            return this.getSupportContacts(a, b, normal)
        }

        // Selecionar a face incidente

        const incident = this.getFace(
            incidentVertices,
            new Vector(
                -reference.normal.x,
                -reference.normal.y
            )
        )

        const tangent = reference.tangent

        const start = reference.start.dot(tangent)
        const end = reference.end.dot(tangent)

        // Recortar pelo primeiro limite

        let points = this.clip(
            [incident.start, incident.end],
            new Vector(-tangent.x, -tangent.y),
            -start
        )

        // Recortar pelo segundo limite

        points = this.clip(points, tangent, end)

        const plane =
            reference.start.dot(reference.normal)

        const contacts = []

        // Manter os pontos penetrantes

        for (const point of points) {

            const separation =
                point.dot(reference.normal) - plane

            if (separation > this.EPSILON) continue

            const contact = new Vector(
                point.x - reference.normal.x * separation * 0.5,
                point.y - reference.normal.y * separation * 0.5
            )

            const duplicated = contacts.some(p =>
                Math.hypot(
                    p.x - contact.x,
                    p.y - contact.y
                ) <= this.EPSILON
            )

            if (!duplicated) {
                contacts.push(contact)
            }

        }

        return contacts.length
            ? contacts
            : this.getSupportContacts(a, b, normal)

    }

    // --- SELEÇÃO DE FACE ---

    static getFace(vertices, direction) {

        if (vertices.length < 3) return null

        let area = 0

        for (let i = 0; i < vertices.length; i++) {

            const a = vertices[i]
            const b = vertices[(i + 1) % vertices.length]

            area += a.x * b.y - a.y * b.x

        }

        if (area === 0) return null

        const winding = Math.sign(area)

        let best = null

        for (let i = 0; i < vertices.length; i++) {

            const start = vertices[i]
            const end = vertices[(i + 1) % vertices.length]

            const dx = end.x - start.x
            const dy = end.y - start.y

            const length = Math.hypot(dx, dy)

            if (length === 0) continue

            const tangent = new Vector(
                dx / length,
                dy / length
            )

            const normal = new Vector(
                tangent.y * winding,
                -tangent.x * winding
            )

            const alignment = normal.dot(direction)

            if (!best || alignment > best.alignment) {

                best = {
                    start,
                    end,
                    tangent,
                    normal,
                    alignment
                }

            }

        }

        return best

    }

    // --- RECORTE DE SEGMENTO ---

    static clip(points, axis, offset) {

        if (points.length < 2) {

            return points.filter(point =>
                point.dot(axis) <= offset + this.EPSILON
            )

        }

        const [a, b] = points

        const da = a.dot(axis) - offset
        const db = b.dot(axis) - offset

        const result = []

        if (da <= 0) result.push(a)

        if (
            (da < 0 && db > 0) ||
            (da > 0 && db < 0)
        ) {

            const t = da / (da - db)

            result.push(new Vector(
                a.x + (b.x - a.x) * t,
                a.y + (b.y - a.y) * t
            ))

        }

        if (db <= 0) result.push(b)

        return result

    }

    // --- CONTATOS ALTERNATIVOS ---

    static getSupportContacts(a, b, normal) {

        const tangent = new Vector(
            -normal.y,
            normal.x
        )

        const range = (vertices, maximize) => {

            let plane = maximize
                ? -Infinity
                : Infinity

            for (const vertex of vertices) {

                const projection = vertex.dot(normal)

                plane = maximize
                    ? Math.max(plane, projection)
                    : Math.min(plane, projection)

            }

            let min = Infinity
            let max = -Infinity

            for (const vertex of vertices) {

                const projection = vertex.dot(normal)

                if (Math.abs(projection - plane) > this.EPSILON) {
                    continue
                }

                const t = vertex.dot(tangent)

                min = Math.min(min, t)
                max = Math.max(max, t)

            }

            return { plane, min, max }

        }

        const supportA = range(a.vertices, true)
        const supportB = range(b.vertices, false)

        const min = Math.max(supportA.min, supportB.min)
        const max = Math.min(supportA.max, supportB.max)

        if (min > max + this.EPSILON) return []

        const plane =
            (supportA.plane + supportB.plane) / 2

        const point = t => new Vector(
            normal.x * plane + tangent.x * t,
            normal.y * plane + tangent.y * t
        )

        if (max - min <= this.EPSILON) {
            return [point((min + max) / 2)]
        }

        return [ point(min), point(max) ]

    }
    
    static getAverageContact(contacts) {

        if (contacts.length === 0) return null
    
        let x = 0
        let y = 0
    
        for (const contact of contacts) {
            x += contact.x
            y += contact.y
        }
    
        return new Vector(
            x / contacts.length,
            y / contacts.length
        )
    
    }

}

export default ContactManifold
