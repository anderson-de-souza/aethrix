class SpatialGrid {
    
    constructor(cellSize) {
        
        if (!Number.isFinite(cellSize) || cellSize <= 0) {
            throw new RangeError('cellSize must be a finite positive number')
        }
        
        Object.defineProperties(this, {
            cellSize: {
                value: cellSize,
                enumerable: true
            },
            invertCellSize: {
                value: 1 / cellSize,
                enumerable: true
            }
        })
        
        this.shapeKeys = new Map()
        this.grid = new Map()
        
    }
    
    generateKey(x, y) {
        return this.cellToKey(
            Math.floor(x * this.invertCellSize),
            Math.floor(y * this.invertCellSize)
        )
    }
    
    cellToKey(cellX, cellY) {
        return `${cellX},${cellY}`
    }
    
    getCellBounds(shape, range = 0) {
        
        if (!Number.isInteger(range) || range < 0) {
            throw new RangeError('range must be a non-negative integer')
        }
        
        const box = shape.getBoundingBox()
        const invert = this.invertCellSize
        
        return {
            startX: Math.floor(box.x * invert) - range,
            startY: Math.floor(box.y * invert) - range,
            endX: Math.floor((box.x + box.width) * invert) + range,
            endY: Math.floor((box.y + box.height) * invert) + range
        }
        
    }
    
    * iterateKeys(shape, range = 0) {
        
        const {
            startX,
            startY,
            endX,
            endY
        } = this.getCellBounds(shape, range)
        
        for (let cellX = startX; cellX <= endX; cellX++) {
            for (let cellY = startY; cellY <= endY; cellY++) {
                yield this.cellToKey(cellX, cellY)
            }
        }
        
    }
    
    generateKeys(shape, range = 0) {
        return [...this.iterateKeys(shape, range)]
    }
    
    findCell(x, y, autoCreate = false) {
        
        const key = this.generateKey(x, y)
        
        let cell = this.grid.get(key)
        
        if (!cell && autoCreate) {
            cell = new Set()
            this.grid.set(key, cell)
        }
        
        return cell
        
    }
    
    removeEmptyCell(x, y) {
        
        const key = this.generateKey(x, y)
        const cell = this.grid.get(key)
        
        if (cell?.size === 0) {
            this.grid.delete(key)
        }
        
        return this
        
    }
    
    addToCell(key, shape) {
        
        let cell = this.grid.get(key)
        
        if (!cell) {
            cell = new Set()
            this.grid.set(key, cell)
        }
        
        cell.add(shape)
        
        return this
        
    }
    
    removeFromCell(key, shape) {
        
        const cell = this.grid.get(key)
        
        if (!cell) return this
        
        cell.delete(shape)
        
        if (cell.size === 0) {
            this.grid.delete(key)
        }
        
        return this
        
    }
    
    addShape(shape) {
        
        if (this.shapeKeys.has(shape)) {
            return this.updateShape(shape)
        }
        
        const keys = this.generateKeys(shape)
        
        this.shapeKeys.set(shape, keys)
        
        for (const key of keys) {
            this.addToCell(key, shape)
        }
        
        return this
        
    }
    
    removeShape(shape) {
        
        const keys = this.shapeKeys.get(shape)
        
        if (!keys) return this
        
        for (const key of keys) {
            this.removeFromCell(key, shape)
        }
        
        this.shapeKeys.delete(shape)
        
        return this
        
    }
    
    updateShape(shape) {
        
        const keys = this.shapeKeys.get(shape)
        
        if (!keys) {
            return this.addShape(shape)
        }
        
        const newKeys = this.generateKeys(shape)
        
        const oldSet = new Set(keys)
        const newSet = new Set(newKeys)
        
        let changed = false
        
        for (const key of oldSet) {
            
            if (!newSet.has(key)) {
                this.removeFromCell(key, shape)
                changed = true
            }
            
        }
        
        for (const key of newSet) {
            
            if (!oldSet.has(key)) {
                this.addToCell(key, shape)
                changed = true
            }
            
        }
        
        if (changed) {
            this.shapeKeys.set(shape, newKeys)
        }
        
        return this
        
    }
    
    rebuild(shapes) {
        
        this.grid.clear()
        this.shapeKeys.clear()
        
        for (const shape of shapes) {
            this.addShape(shape)
        }
        
        return this
        
    }
    
    queryAround(shape, range = 0, allowedShapes = null) {
        
        const around = new Set()
        
        if (allowedShapes?.size === 0) {
            return around
        }
        
        for (const key of this.iterateKeys(shape, range)) {
            
            const cell = this.grid.get(key)
            
            if (!cell) continue
            
            const candidates =
                allowedShapes && allowedShapes.size < cell.size ?
                allowedShapes :
                cell
            
            const filter =
                candidates === cell ?
                allowedShapes :
                cell
            
            for (const other of candidates) {
                
                if (other === shape) continue
                
                if (!filter || filter.has(other)) {
                    around.add(other)
                }
                
            }
            
        }
        
        return around
        
    }
    
    findAround(shape, range = 0) {
        return this.queryAround(shape, range)
    }
    
    findCollidablesAround(shape, allowedShapes, range = 0) {
        
        if (!allowedShapes) {
            return new Set()
        }
        
        return this.queryAround(shape, range, allowedShapes)
        
    }
    
}

export default SpatialGrid