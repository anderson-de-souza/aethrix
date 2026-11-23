import Polygon from '@geometry/polygon.js'
import ViewRenderer from '@rendering/viewrenderer.js'
import KeyboardInputHandler from '@event/keyboardinputhandler.js'
import MouseInputHandler from '@event/mouseinputhandler.js'

class Aethrix {

    constructor({
        renderer = new ViewRenderer(),
        keyMapping = {},
        eventMapping = {},
        mouseTarget = window
    } = {}) {
        
        this.allShapes = new Set()
        
        this.renderer = renderer
        
        this.keyboardInputHandler = new KeyboardInputHandler({ ...keyMapping })
        this.keyboardInputHandler.register()
        
        this.mouseTarget = mouseTarget
        this.mouseInputHandler = new MouseInputHandler({ ...eventMapping })
        this.mouseInputHandler.register(this.mouseTarget)
        
    }
    
    createShape(radius = 0, edgeCount = 3) {
        
        if (radius < 0 && edgeCount < 3) {
            throw new Error('fell into: (radius < 0 && edgeCount < 3)')
        }
        
        let shape = new Polygon(radius, edgeCount)
        this.allShapes.add(shape)
        return shape
        
    }
    
    createView(shape) {
        let view = new View(shape)
        this.renderer.addView(view)
        return view
    }
    
    mapKey(key, action) {
        this.keyboardInputHandler.keyMapping[key] = action
        return this
    }

    mapKeys(mapping) {
        Object.assign(this.keyboardInputHandler.keyMapping, mapping)
        return this
    }

    unmapKey(key) {
        delete this.keyboardInputHandler.keyMapping[key]
        return this
    }

    mapEvent(event, action) {
        this.mouseInputHandler.eventMapping[event] = action
        return this
    }

    mapEvents(mapping) {
        Object.assign(this.mouseInputHandler.eventMapping, mapping)
        return this
    }

    unmapEvent(event) {
        delete this.mouseInputHandler.eventMapping[event]
        return this
    }

    clearKeyMapping() {
        for (const key of Object.keys(this.keyboardInputHandler.keyMapping)) {
            delete this.keyboardInputHandler.keyMapping[key]
        }

        return this
    }

    clearEventMapping() {
        for (const event of Object.keys(this.mouseInputHandler.eventMapping)) {
            delete this.mouseInputHandler.eventMapping[event]
        }

        return this
    }

    destroy() {
        this.keyboardInputHandler?.unregister()
        this.keyboardInputHandler = null
        this.mouseInputHandler?.unregister(this.mouseTarget)
        this.mouseInputHandler = null
    }
    
}

export default Aethrix