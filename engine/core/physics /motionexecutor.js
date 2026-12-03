class MotionExecutor {
    
    constructor({
        spatialGrid = null,
        allRigidBodies = new Set()
    } = {}) {
        this.spatialGrid = spatialGrid
        this.allRigidBodies = allRigidBodies
    }
    
    addBody(body) {
        this.allRigidBodies.add(body)
        return this
    }
    
    addBodies(bodies) {
        for (const body of bodies) {
            this.addBody(body)
        }
        return this
    }
    
    removeBody(body) {
        this.allRigidBodies.delete(body)
        return this
    }
    
    removeBodies(bodies) {
        for (const body of bodies) {
            this.removeBody(body)
        }
        return this
    }
    
    hasBody(body) {
        return this.allRigidBodies.has(body)
    }
    
    clear() {
        this.allRigidBodies.clear()
        return this
    }
    
    run(deltaTime) {
        
        for (const body of this.allRigidBodies) {
            body.update(deltaTime)
            this.spatialGrid?.updateShape(body.shape)
        }
        
    }
    
}

export default MotionExecutor