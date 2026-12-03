import AABB from '@collision/aabb'
import ContactManifold from '@collision/contactmanifold'
import SAT from '@collision/sat'

class CollisionDetector {
    
    constructor({
        spatialGrid = null,
        detectionRadius = 0,
        callback = () => {}
    } = {}) {
        this.spatialGrid = spatialGrid
        this.detectionRadius = detectionRadius
        this.callback = callback
        this.collisionMap = new Map()
    }
    
    detect(shape, { allowedShapes = [] } = {}) {
        this.collisionMap.set(shape, new Set(allowedShapes))
        return this
    }
    
    undetect(shape) {
        this.collisionMap.delete(shape)
        return this
    }
    
    clear() {
        this.collisionMap.clear()
        return this
    }
    
    run() {
        
        if (!this.spatialGrid) {
            throw new Error('SpatialGrid is required')
        }
        
        for (const [shape, allowedShapes] of this.collisionMap) {
            
            const candidates = this.spatialGrid.findCollidablesAround(shape, allowedShapes, this.detectionRadius)
            
            for (const candidate of candidates) {
                
                if (shape === candidate) continue
                
                if (!AABB.isCollidingByBoundingBox(shape, candidate)) {
                    continue
                }
                
                const mtv = SAT.getMTV(shape, candidate)

                if (mtv) {
                    
                    const contacts = ContactManifold.getContacts(
                        shape,
                        candidate,
                        mtv
                    )
                    
                    this.callback(
                        shape,
                        candidate,
                        mtv,
                        contacts
                    )
                    
                }
                
            }
        }
        
        return this
    }
}

export default CollisionDetector